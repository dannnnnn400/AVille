import { PlacedBuilding, TerrainType, TileData } from '../types/game';

export const MAP_SIZE = 48;
export const PARCEL_SIZE = 8;
export const PARCEL_GRID = MAP_SIZE / PARCEL_SIZE; // 6x6 = 36 parcels

export const INITIAL_UNLOCKED_PARCELS = ['2,2', '3,2', '2,3', '3,3'];

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function getParcelKey(px: number, py: number): string {
  return `${px},${py}`;
}

export function getParcelCost(px: number, py: number): number {
  // Distance from center (2.5, 2.5)
  const dist = Math.abs(px - 2.5) + Math.abs(py - 2.5);
  return Math.round(950 + dist * 950);
}

export function generateWorldTiles(): TileData[][] {
  const grid: TileData[][] = [];

  for (let y = 0; y < MAP_SIZE; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < MAP_SIZE; x++) {
      const parcelX = Math.floor(x / PARCEL_SIZE);
      const parcelY = Math.floor(y / PARCEL_SIZE);
      const noise = hash2d(x, y);

      let terrain: TerrainType = 'grass';
      let elevation = 0;

      // 1. Sea & Coastline in the South-East / South (clear salida al mar!)
      // Sea boundary curve: around y >= 37 on the right, curving smoothly
      const coastWave = Math.sin(x * 0.14) * 2.1 + Math.cos(x * 0.07) * 1.4;
      const seaLineY = 42.5 - Math.max(0, x - 14) * 0.28 + coastWave;

      if (y >= seaLineY + 1.5) {
        terrain = 'sea';
      } else if (y >= seaLineY - 1.2) {
        terrain = 'sand';
      }

      // 2. Winding River from Northern Snowy Mountains down into the Sea
      // Flows around x = 25..28 through the middle so starting area has direct river access
      const riverCenterX = 24.5 + Math.sin(y * 0.15) * 2.8 + Math.cos(y * 0.07) * 1.2;
      const riverHalfWidth = y > 28 ? 1.65 : 1.25;
      if (terrain !== 'sea' && Math.abs(x - riverCenterX) <= riverHalfWidth && y >= 5) {
        terrain = 'river';
      }

      // 3. Snowy Mountains in the North & North-West (Ski Resort territory!)
      const snowBoundaryY = 10.5 + Math.sin(x * 0.18) * 1.8 - Math.max(0, x - 24) * 0.25;
      if (terrain !== 'river' && terrain !== 'sea' && y <= snowBoundaryY) {
        if (y <= 3.5 - Math.abs(Math.sin(x * 0.3)) * 1.2) {
          terrain = 'mountain';
          elevation = 2;
        } else {
          terrain = 'snow';
          elevation = 1;
        }
      }

      // 4. Fertile Meadows & Forests on remaining grass
      if (terrain === 'grass') {
        if (noise > 0.78 && (x < 16 || x > 31 || y < 16 || y > 31)) {
          terrain = 'forest';
        } else if (Math.abs(x - riverCenterX) < 5.5 && y > 10 && y < 35) {
          terrain = 'fertile';
        } else if (noise > 0.65 && noise <= 0.78) {
          terrain = 'fertile';
        }
      }

      row.push({
        x,
        y,
        terrain,
        parcelX,
        parcelY,
        road: false,
        bridge: false,
        elevatedRail: false,
        overpass: false,
        buildingUid: null,
        elevation,
        decoSeed: noise,
      });
    }
    grid.push(row);
  }

  return grid;
}

export function createStarterCity(tiles: TileData[][]): {
  buildings: PlacedBuilding[];
  tiles: TileData[][];
} {
  const buildings: PlacedBuilding[] = [];

  // Starter road spine in the center unlocked area (x: 16..31, y: 16..31)
  for (let x = 18; x <= 23; x++) {
    if (tiles[22][x].terrain !== 'river') tiles[22][x].road = true;
  }
  for (let y = 19; y <= 25; y++) {
    if (tiles[y][20].terrain !== 'river') tiles[y][20].road = true;
  }

  const placeStarter = (
    uid: string,
    defId: PlacedBuilding['defId'],
    x: number,
    y: number,
    size: number,
    readyToCollect = false
  ) => {
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        tiles[y + dy][x + dx].buildingUid = uid;
        tiles[y + dy][x + dx].road = false;
      }
    }
    buildings.push({
      uid,
      defId,
      x,
      y,
      size,
      level: 1,
      builtAt: Date.now() - 15000,
      progress: readyToCollect ? 14 : 3,
      readyToCollect,
      damaged: false,
      onFire: false,
      hasPower: true,
      hasWater: true,
      hasInternet: false,
      hasCrimeRisk: false,
    });
  };

  // Starter houses (~132 pop to start around "unos cientos")
  placeStarter('st_c1', 'cottage', 18, 21, 1, true);
  placeStarter('st_c2', 'cottage', 19, 21, 1, false);
  placeStarter('st_c3', 'cottage', 21, 21, 1, true);
  placeStarter('st_c4', 'townhouse', 19, 23, 1, false);
  placeStarter('st_c5', 'cottage', 21, 23, 1, false);
  placeStarter('st_c6', 'cottage', 22, 23, 1, false);

  // Starter farm & bakery
  placeStarter('st_farm', 'wheat_farm', 17, 19, 2, true);
  placeStarter('st_shop', 'bakery_shop', 22, 21, 1, true);

  // Starter utilities (enough for start so player sees green first, then needs to expand as they grow)
  placeStarter('st_wind', 'wind_turbine', 17, 24, 1, false);
  placeStarter('st_water', 'water_tower', 18, 24, 1, false);

  return { buildings, tiles };
}
