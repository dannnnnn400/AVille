import { BUILDING_MAP } from './buildings';
import { MAP_SIZE, generateWorldTiles, getParcelKey } from '../engine/mapGenerator';
import { canPlaceBuilding, evaluateCity } from '../engine/simulation';
import { BuildingId, CityMetrics, PlacedBuilding, TileData } from '../types/game';

export interface NeighborCityPreset {
  id: string;
  name: string;
  mayorBotName: string;
  tagline: string;
  badgeColor: string;
  level: number;
  bornPopulation: number;
  unlockedParcels: string[];
  tiles: TileData[][];
  buildings: PlacedBuilding[];
  metrics: CityMetrics;
  focusTile: { x: number; y: number };
  giftCoins: number;
  giftFood: number;
}

const ALL_PARCELS: string[] = [];
for (let py = 0; py < 6; py++) {
  for (let px = 0; px < 6; px++) {
    ALL_PARCELS.push(getParcelKey(px, py));
  }
}

function createBuilder() {
  const tiles = generateWorldTiles();
  const buildings: PlacedBuilding[] = [];
  const allParcelSet = new Set(ALL_PARCELS);
  let seq = 1;

  const placeOverlay = (id: 'road' | 'bridge' | 'elevated_rail' | 'overpass', x: number, y: number) => {
    if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return;
    const t = tiles[y][x];
    if (id === 'road') {
      if (t.terrain === 'river') {
        if (!t.bridge && !t.buildingUid) t.bridge = true;
      } else if (canPlaceBuilding(tiles, allParcelSet, 'road', x, y, true)) {
        t.road = true;
      }
      return;
    }
    if (id === 'bridge' && canPlaceBuilding(tiles, allParcelSet, 'bridge', x, y, true)) {
      t.bridge = true;
    } else if (id === 'elevated_rail' && canPlaceBuilding(tiles, allParcelSet, 'elevated_rail', x, y, true)) {
      t.elevatedRail = true;
    } else if (id === 'overpass' && canPlaceBuilding(tiles, allParcelSet, 'overpass', x, y, true)) {
      t.overpass = true;
    }
  };

  const placeRoadLine = (x1: number, y1: number, x2: number, y2: number) => {
    if (x1 === x2) {
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      for (let y = minY; y <= maxY; y++) placeOverlay('road', x1, y);
    } else if (y1 === y2) {
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      for (let x = minX; x <= maxX; x++) placeOverlay('road', x, y1);
    }
  };

  const placeBuilding = (defId: BuildingId, x: number, y: number, level = 1): boolean => {
    const def = BUILDING_MAP[defId];
    if (!def || def.isOverlay) return false;
    if (!canPlaceBuilding(tiles, allParcelSet, defId, x, y, true)) return false;
    const uid = `bot_${seq++}_${defId}`;
    for (let dy = 0; dy < def.size; dy++) {
      for (let dx = 0; dx < def.size; dx++) {
        tiles[y + dy][x + dx].buildingUid = uid;
      }
    }
    buildings.push({
      uid,
      defId,
      x,
      y,
      size: def.size,
      level,
      builtAt: Date.now() - 100000,
      progress: def.cycleSeconds ? def.cycleSeconds * 0.6 : 0,
      readyToCollect: false,
      damaged: false,
      onFire: false,
      hasPower: true,
      hasWater: true,
      hasInternet: true,
      hasCrimeRisk: false,
    });
    return true;
  };

  const placeNear = (defId: BuildingId, cx: number, cy: number, radius = 6, level = 1): boolean => {
    for (let r = 0; r <= radius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (placeBuilding(defId, cx + dx, cy + dy, level)) return true;
        }
      }
    }
    return false;
  };

  return { tiles, buildings, placeOverlay, placeRoadLine, placeBuilding, placeNear };
}

function buildPuertoEsmeralda(): NeighborCityPreset {
  const { tiles, buildings, placeRoadLine, placeBuilding, placeNear } = createBuilder();

  // Road grid in central & southern coastal area
  [18, 22, 26, 30, 34, 38].forEach((y) => placeRoadLine(14, y, 36, y));
  [14, 18, 22, 29, 33, 37].forEach((x) => placeRoadLine(x, 16, x, 38));

  // Power & Water covering both riverbanks
  placeNear('solar_plant', 15, 16, 4, 2);
  placeNear('solar_plant', 31, 16, 4, 2);
  placeNear('water_plant', 15, 19, 4, 2);
  placeNear('water_tower', 33, 21, 4, 2);
  placeNear('wind_turbine', 13, 18, 3, 2);

  // Coast & River tourism + Beach Houses
  placeNear('port', 32, 36, 7, 2);
  placeNear('beach_resort', 28, 38, 7, 2);
  placeNear('beach_resort', 16, 40, 7, 2);
  placeNear('ocean_aquarium', 36, 35, 7, 2);
  placeNear('beach_house', 15, 39, 5, 2);
  placeNear('beach_house', 19, 39, 5, 2);
  placeNear('beach_house', 23, 39, 5, 2);

  // Town center, schools, leisure & neighborhoods
  placeNear('chapel', 19, 23, 3, 2);
  placeNear('elementary_school', 19, 27, 4, 2);
  placeNear('police_station', 30, 27, 4, 2);
  placeNear('fire_station', 30, 23, 4, 2);
  placeNear('bus_station', 15, 27, 4, 2);
  placeNear('maternity_hospital', 30, 31, 4, 2);
  placeNear('internet_tower', 21, 19, 4, 2);
  placeNear('cinema', 15, 31, 4, 2);
  placeNear('bowling_arcade', 34, 27, 4, 2);

  // Farming & Commerce
  placeNear('wheat_farm', 15, 35, 4, 2);
  placeNear('animal_ranch', 19, 31, 4, 2);
  placeNear('supermarket', 15, 23, 3, 2);
  placeNear('textile_factory', 34, 31, 4, 2);
  placeNear('botanical_garden', 30, 19, 4, 2);

  // Residential blocks (all directly touching roads)
  const homes: [BuildingId, number, number][] = [
    ['mansion', 15, 19],
    ['mansion', 30, 19],
    ['apartment', 34, 23],
    ['apartment', 34, 19],
    ['townhouse', 19, 19],
    ['townhouse', 21, 19],
    ['townhouse', 19, 23],
    ['townhouse', 21, 23],
    ['cottage', 15, 25],
    ['cottage', 17, 25],
    ['cottage', 28, 25],
    ['cottage', 28, 29],
  ];
  for (const [id, x, y] of homes) placeBuilding(id, x, y, 2);

  const unlockedParcels = [
    '1,2', '2,2', '3,2', '4,2',
    '1,3', '2,3', '3,3', '4,3',
    '2,4', '3,4', '4,4',
  ];
  const { metrics } = evaluateCity(buildings, tiles, 500, false, 180);

  return {
    id: 'bot_puerto_esmeralda',
    name: 'Puerto Esmeralda',
    mayorBotName: 'Alcaldesa Sofía (Bot)',
    tagline: 'Ciudad costera turística con casas de playa, cine, escuela, puerto y barrios junto al río.',
    badgeColor: '#0ea5e9',
    level: 5,
    bornPopulation: 180,
    unlockedParcels,
    tiles,
    buildings,
    metrics,
    focusTile: { x: 25, y: 27 },
    giftCoins: 140,
    giftFood: 35,
  };
}

function buildCumbresBlancas(): NeighborCityPreset {
  const { tiles, buildings, placeOverlay, placeRoadLine, placeBuilding, placeNear } = createBuilder();

  // Road grid spanning north snow to central river valley
  [12, 16, 20, 24, 28, 32].forEach((y) => placeRoadLine(10, y, 38, y));
  [10, 14, 18, 22, 29, 33, 37].forEach((x) => placeRoadLine(x, 10, x, 34));

  // Elevated Rail Loop around central valley
  for (let x = 12; x <= 36; x++) {
    placeOverlay('elevated_rail', x, 15);
    placeOverlay('elevated_rail', x, 29);
  }
  for (let y = 15; y <= 29; y++) {
    placeOverlay('elevated_rail', 12, y);
    placeOverlay('elevated_rail', 36, y);
  }

  // Alpine & Hydro infrastructure + local power/water
  placeNear('ski_resort', 11, 7, 5, 3);
  placeNear('ski_resort', 18, 7, 5, 3);
  placeNear('hydro_dam', 23, 18, 6, 3);
  placeNear('solar_plant', 11, 17, 4, 3);
  placeNear('solar_plant', 34, 13, 4, 3);
  placeNear('water_plant', 11, 21, 4, 3);
  placeNear('water_plant', 34, 25, 4, 3);
  placeNear('observatory', 14, 11, 5, 3);

  // Urban core, schools, culture & services
  placeNear('train_station', 15, 13, 4, 3);
  placeNear('metro_station', 19, 21, 4, 3);
  placeNear('bus_station', 30, 21, 4, 3);
  placeNear('roundabout', 15, 25, 4, 2);
  placeNear('hospital', 30, 17, 4, 3);
  placeNear('elementary_school', 19, 25, 4, 2);
  placeNear('high_school', 30, 29, 4, 2);
  placeNear('police_station', 15, 21, 4, 2);
  placeNear('fire_station', 30, 25, 4, 2);
  placeNear('data_center', 19, 17, 4, 3);
  placeNear('recycling_center', 11, 29, 4, 2);

  // Landmarks, theater, cinema, tech & commerce
  placeNear('cathedral', 33, 13, 5, 2);
  placeNear('theater', 19, 29, 4, 2);
  placeNear('cinema', 15, 29, 4, 2);
  placeNear('amusement_park', 33, 28, 5, 2);
  placeNear('tech_park', 34, 17, 4, 2);
  placeNear('mall', 34, 21, 4, 3);
  placeNear('greenhouse', 11, 25, 4, 3);
  placeNear('botanical_garden', 11, 13, 4, 2);

  // High-density residential blocks (all touching grid roads)
  for (let bx = 15; bx <= 34; bx += 4) {
    for (let by = 17; by <= 30; by += 4) {
      if (bx >= 23 && bx <= 28) continue; // river zone
      const pick: BuildingId = by < 23 ? 'neon_district' : 'apartment';
      placeBuilding(pick, bx, by, 3);
    }
  }
  placeNear('mansion', 19, 13, 4, 3);
  placeNear('mansion', 30, 13, 4, 3);

  const unlockedParcels = [
    '1,1', '2,1', '3,1', '4,1',
    '1,2', '2,2', '3,2', '4,2',
    '1,3', '2,3', '3,3', '4,3',
    '1,4', '2,4', '3,4', '4,4',
  ];
  const { metrics } = evaluateCity(buildings, tiles, 800, false, 420);

  return {
    id: 'bot_cumbres_blancas',
    name: 'Cumbres Blancas',
    mayorBotName: 'Alcalde Mateo (Bot)',
    tagline: 'Metrópoli alpina con estaciones de esquí, instituto, teatro, hidroeléctrica y tren elevado.',
    badgeColor: '#8b5cf6',
    level: 8,
    bornPopulation: 420,
    unlockedParcels,
    tiles,
    buildings,
    metrics,
    focusTile: { x: 22, y: 20 },
    giftCoins: 200,
    giftFood: 45,
  };
}

function buildNeoAlbaMegalopolis(): NeighborCityPreset {
  const { tiles, buildings, placeOverlay, placeRoadLine, placeBuilding, placeNear } = createBuilder();

  // 1. Dense metropolis arterial road grid across almost the entire valley (x: 4..44, y: 9..40)
  for (let y = 10; y <= 38; y += 4) {
    placeRoadLine(4, y, 43, y);
  }
  placeRoadLine(10, 40, 32, 40); // Coastal promenade road
  for (let x = 5; x <= 42; x += 4) {
    placeRoadLine(x, 10, x, 38);
  }

  // 2. Elevated Highway Overpasses (Vías Altas) crossing the mega-city E-W & N-S
  for (let x = 6; x <= 41; x++) {
    placeOverlay('overpass', x, 18);
    placeOverlay('overpass', x, 30);
  }
  for (let y = 12; y <= 36; y++) {
    placeOverlay('overpass', 17, y);
    placeOverlay('overpass', 33, y);
  }

  // 3. Elevated Metro/Train Viaduct outer & mid ring
  for (let x = 7; x <= 40; x++) {
    placeOverlay('elevated_rail', x, 13);
    placeOverlay('elevated_rail', x, 35);
  }
  for (let y = 13; y <= 35; y++) {
    placeOverlay('elevated_rail', 7, y);
    placeOverlay('elevated_rail', 40, y);
  }

  // 4. Mega Infrastructure (distributed so every district is within power/water radius!)
  placeNear('nuclear_plant', 5, 11, 5, 4);
  placeNear('nuclear_plant', 40, 11, 5, 4);
  placeNear('hydro_dam', 23, 16, 6, 4);
  placeNear('hydro_dam', 23, 26, 6, 4);
  placeNear('solar_plant', 34, 35, 4, 4);
  placeNear('water_plant', 6, 15, 4, 4);
  placeNear('water_plant', 38, 15, 4, 4);
  placeNear('water_plant', 6, 27, 4, 4);
  placeNear('water_plant', 38, 31, 4, 4);
  placeNear('water_plant', 18, 35, 4, 4);

  // Landmarks, Stadium, University & City Hall
  placeNear('city_hall', 20, 19, 5, 4);
  placeNear('university', 10, 27, 5, 4);
  placeNear('soccer_stadium', 30, 11, 5, 4);
  placeNear('airport', 38, 19, 6, 4);
  placeNear('space_center', 5, 31, 6, 4);
  placeNear('port', 33, 36, 7, 4);
  placeNear('port', 15, 40, 7, 3);
  placeNear('ocean_aquarium', 29, 37, 7, 4);
  placeNear('beach_resort', 20, 40, 6, 4);
  placeNear('beach_house', 12, 39, 4, 3);
  placeNear('beach_house', 14, 39, 4, 3);
  placeNear('beach_house', 26, 39, 4, 3);
  placeNear('ski_resort', 11, 7, 5, 4);
  placeNear('ski_resort', 18, 7, 5, 4);
  placeNear('observatory', 14, 11, 5, 4);
  placeNear('cathedral', 28, 11, 5, 3);
  placeNear('amusement_park', 37, 27, 6, 4);

  // 5. Transit Hubs, Schools, Leisure, Recycling & Safety
  placeNear('roundabout', 14, 19, 4, 3);
  placeNear('roundabout', 30, 19, 4, 3);
  placeNear('roundabout', 14, 31, 4, 3);
  placeNear('roundabout', 30, 31, 4, 3);

  placeNear('metro_station', 10, 15, 4, 4);
  placeNear('metro_station', 18, 23, 4, 4);
  placeNear('metro_station', 34, 23, 4, 4);
  placeNear('metro_station', 18, 31, 4, 4);
  placeNear('train_station', 10, 11, 4, 4);
  placeNear('train_station', 38, 34, 5, 4);
  placeNear('bus_station', 10, 23, 4, 4);
  placeNear('bus_station', 34, 15, 4, 4);
  placeNear('heliport', 18, 15, 4, 3);

  placeNear('hospital', 14, 15, 4, 4);
  placeNear('hospital', 34, 27, 4, 4);
  placeNear('maternity_hospital', 18, 27, 4, 4);
  placeNear('elementary_school', 10, 31, 4, 3);
  placeNear('high_school', 34, 11, 4, 3);
  placeNear('police_station', 10, 19, 4, 3);
  placeNear('police_station', 30, 23, 4, 3);
  placeNear('fire_station', 10, 27, 4, 3);
  placeNear('fire_station', 30, 15, 4, 3);
  placeNear('data_center', 14, 23, 4, 4);
  placeNear('data_center', 34, 19, 4, 4);
  placeNear('recycling_center', 6, 35, 4, 3);

  // Commerce, Tech, Entertainment & Parks
  placeNear('tech_park', 18, 19, 4, 4);
  placeNear('tech_park', 30, 27, 4, 4);
  placeNear('mall', 14, 27, 4, 4);
  placeNear('mall', 34, 31, 4, 4);
  placeNear('theater', 30, 27, 4, 3);
  placeNear('cinema', 18, 19, 4, 3);
  placeNear('bowling_arcade', 30, 35, 4, 3);
  placeNear('botanical_garden', 14, 35, 4, 3);
  placeNear('greenhouse', 6, 23, 4, 4);
  placeNear('nature_park', 30, 35, 4, 3);

  // 6. Dense Asian-Metropolis Skyline (Neon Towers & Metropolis Skyscrapers in remaining blocks)
  for (let bx = 6; bx <= 40; bx += 4) {
    for (let by = 11; by <= 36; by += 4) {
      if (bx >= 22 && bx <= 28) continue; // keep river scenic
      const isCenter = bx >= 12 && bx <= 35 && by >= 14 && by <= 32;
      const defId: BuildingId = isCenter
        ? (bx + by) % 8 === 0
          ? 'skyscraper_res'
          : 'neon_district'
        : (bx + by) % 8 === 0
        ? 'neon_district'
        : 'apartment';
      placeBuilding(defId, bx, by, isCenter ? 4 : 3);
    }
  }

  const { metrics } = evaluateCity(buildings, tiles, 2500, false, 1450);

  return {
    id: 'bot_neo_alba',
    name: 'Neo Alba Megalópolis',
    mayorBotName: 'Gobernadora Mei (Bot)',
    tagline: '¡Mega metrópolis al máximo! Estadio de fútbol, universidad, ayuntamiento, torres neón y vías altas.',
    badgeColor: '#ec4899',
    level: 16,
    bornPopulation: 1450,
    unlockedParcels: ALL_PARCELS,
    tiles,
    buildings,
    metrics,
    focusTile: { x: 22, y: 22 },
    giftCoins: 320,
    giftFood: 65,
  };
}

let cachedNeighbors: NeighborCityPreset[] | null = null;

export function getNeighborCities(): NeighborCityPreset[] {
  if (!cachedNeighbors) {
    cachedNeighbors = [
      buildPuertoEsmeralda(),
      buildCumbresBlancas(),
      buildNeoAlbaMegalopolis(),
    ];
  }
  return cachedNeighbors;
}
