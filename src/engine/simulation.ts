import { BUILDING_MAP } from '../data/buildings';
import { MAP_SIZE, getParcelKey } from './mapGenerator';
import {
  BuildingId,
  CityMetrics,
  Complaint,
  Disaster,
  MovingUnit,
  PlacedBuilding,
  SpecialEvent,
  TileData,
} from '../types/game';

export function getCityTier(population: number): { name: string; nextPop: number } {
  if (population < 250) return { name: 'Aldea Inicial', nextPop: 250 };
  if (population < 600) return { name: 'Pueblo Próspero', nextPop: 600 };
  if (population < 1200) return { name: 'Ciudad en Crecimiento', nextPop: 1200 };
  if (population < 2400) return { name: 'Gran Ciudad', nextPop: 2400 };
  if (population < 4500) return { name: 'Metrópolis Alba', nextPop: 4500 };
  return { name: 'Megalópolis', nextPop: 10000 };
}

export function getPlacementError(
  tiles: TileData[][],
  unlockedParcels: Set<string>,
  defId: BuildingId,
  tx: number,
  ty: number,
  creativeMode: boolean,
  ignoreBuildingUid?: string
): string | null {
  const def = BUILDING_MAP[defId];
  if (!def) return 'Edificio no encontrado.';
  const size = def.size;

  if (tx < 0 || ty < 0 || tx + size > MAP_SIZE || ty + size > MAP_SIZE) {
    return 'Fuera de los límites del mapa.';
  }

  let touchesRiver = false;
  let touchesCoast = false;
  let snowCount = 0;

  for (let dy = 0; dy < size; dy++) {
    for (let dx = 0; dx < size; dx++) {
      const tile = tiles[ty + dy][tx + dx];
      const pKey = getParcelKey(tile.parcelX, tile.parcelY);
      if (!creativeMode && !unlockedParcels.has(pKey)) {
        return 'Parcela bloqueada. Compra esta parcela para construir aquí.';
      }

      if (def.id === 'overpass') {
        if (tile.overpass) return 'Ya hay una Vía Alta en esta casilla.';
        if (tile.buildingUid && tile.buildingUid !== ignoreBuildingUid) {
          return 'Espacio ocupado por un edificio.';
        }
        if (tile.terrain === 'mountain') return 'No se puede construir sobre montañas.';
        continue;
      }

      if (def.id === 'elevated_rail') {
        if (tile.elevatedRail) return 'Ya hay vía de tren elevado aquí.';
        if (tile.buildingUid && tile.buildingUid !== ignoreBuildingUid) {
          return 'Espacio ocupado por un edificio.';
        }
        if (tile.terrain === 'mountain') return 'No se puede construir sobre montañas.';
        continue;
      }

      if (def.id === 'bridge') {
        if (tile.terrain !== 'river') return 'El Puente Vial solo puede construirse sobre el río.';
        if (tile.bridge || tile.road || tile.buildingUid) return 'Ya hay una vía o edificio en el río.';
        continue;
      }

      if (def.id === 'road') {
        if (tile.road || tile.buildingUid) return 'Casilla ocupada.';
        if (tile.terrain === 'river' || tile.terrain === 'sea' || tile.terrain === 'mountain') {
          return 'Las carreteras requieren tierra firme (usa Puente sobre río).';
        }
        continue;
      }

      // Standard buildings cannot overlap existing buildings, roads, bridges, rails, or overpasses
      if (tile.road || tile.bridge || tile.elevatedRail || tile.overpass) {
        return 'No puedes construir encima de una carretera, vía o puente.';
      }
      if (tile.buildingUid && tile.buildingUid !== ignoreBuildingUid) {
        return 'Espacio ocupado por otro edificio.';
      }

      if (tile.terrain === 'sea' || tile.terrain === 'mountain') {
        return 'No se puede construir sobre el mar o montañas altas.';
      }

      if (tile.terrain === 'river') {
        if (def.terrainRule !== 'near_river') {
          return 'No se puede construir dentro del agua del río.';
        }
        touchesRiver = true;
      }

      if (tile.terrain === 'sand') {
        touchesCoast = true;
      }

      if (tile.terrain === 'snow') {
        snowCount++;
      }

      // Check 4-neighbors for river / sea adjacency
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [ox, oy] of dirs) {
        const nx = tx + dx + ox;
        const ny = ty + dy + oy;
        if (nx >= 0 && ny >= 0 && nx < MAP_SIZE && ny < MAP_SIZE) {
          const nt = tiles[ny][nx].terrain;
          if (nt === 'river') touchesRiver = true;
          if (nt === 'sea') touchesCoast = true;
        }
      }
    }
  }

  if (def.terrainRule === 'land') {
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        if (tiles[ty + dy][tx + dx].terrain === 'snow') {
          return 'Este edificio no se construye en zonas nevadas.';
        }
      }
    }
  }
  if (def.terrainRule === 'near_river' && !touchesRiver) {
    return 'La Mega Hidroeléctrica requiere agua del río (colócala junto o sobre el río).';
  }
  if (def.terrainRule === 'coast' && !touchesCoast) {
    return 'Debe construirse en la costa, sobre arena o junto al mar.';
  }
  if (def.terrainRule === 'snow' && snowCount < size * size) {
    return 'Requiere terreno totalmente nevado en las montañas.';
  }

  // Cities: Skylines road proximity rule
  if (def.roadProximityMax && def.roadProximityMax > 0) {
    const maxDist = def.roadProximityMax;
    let hasRoadNearby = false;
    for (let dy = 0; dy < size && !hasRoadNearby; dy++) {
      for (let dx = 0; dx < size && !hasRoadNearby; dx++) {
        const bx = tx + dx;
        const by = ty + dy;
        for (let oy = -maxDist; oy <= maxDist && !hasRoadNearby; oy++) {
          for (let ox = -maxDist; ox <= maxDist && !hasRoadNearby; ox++) {
            const manhattan = Math.abs(ox) + Math.abs(oy);
            if (manhattan === 0 || manhattan > maxDist) continue;
            const nx = bx + ox;
            const ny = by + oy;
            if (nx >= 0 && ny >= 0 && nx < MAP_SIZE && ny < MAP_SIZE) {
              const nt = tiles[ny][nx];
              if (nt.road || nt.bridge) {
                hasRoadNearby = true;
              }
            }
          }
        }
      }
    }
    if (!hasRoadNearby) {
      return maxDist === 1
        ? 'Debe construirse pegado a una carretera o puente.'
        : `Las fábricas e industria deben estar a máximo ${maxDist} casillas de una carretera.`;
    }
  }

  return null;
}

export function canPlaceBuilding(
  tiles: TileData[][],
  unlockedParcels: Set<string>,
  defId: BuildingId,
  tx: number,
  ty: number,
  creativeMode: boolean,
  ignoreBuildingUid?: string
): boolean {
  return (
    getPlacementError(tiles, unlockedParcels, defId, tx, ty, creativeMode, ignoreBuildingUid) ===
    null
  );
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function evaluateCity(
  buildings: PlacedBuilding[],
  tiles: TileData[][],
  food: number,
  creativeMode: boolean,
  bornPopulation = 0
): {
  metrics: CityMetrics;
  complaints: Complaint[];
} {
  let powerSupply = 0;
  let powerDemand = 0;
  let waterSupply = 0;
  let waterDemand = 0;
  let transitCapacity = 0;
  let population = bornPopulation;
  let happinessDelta = 0;
  let incomeEstimate = 0;

  const policeNodes: { x: number; y: number; rSq: number }[] = [];
  const internetNodes: { x: number; y: number; rSq: number }[] = [];
  const powerNodes: { x: number; y: number; rSq: number }[] = [];
  const waterNodes: { x: number; y: number; rSq: number }[] = [];
  const educationNodes: { x: number; y: number; rSq: number }[] = [];

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const t = tiles[y][x];
      if (t.road) transitCapacity += BUILDING_MAP.road.transitCapacity ?? 1;
      if (t.bridge) transitCapacity += BUILDING_MAP.bridge.transitCapacity ?? 2;
      if (t.elevatedRail) transitCapacity += BUILDING_MAP.elevated_rail.transitCapacity ?? 4;
      if (t.overpass) transitCapacity += BUILDING_MAP.overpass.transitCapacity ?? 6;
    }
  }

  for (const b of buildings) {
    const def = BUILDING_MAP[b.defId];
    if (!def) continue;
    const lvlMult = 1 + (b.level - 1) * 0.35;
    const active = !b.damaged && !b.onFire;

    if (def.powerMW) {
      if (def.powerMW > 0 && active) powerSupply += Math.round(def.powerMW * lvlMult);
      else if (def.powerMW < 0) powerDemand += Math.abs(def.powerMW);
    }
    if (def.waterUnits) {
      if (def.waterUnits > 0 && active) waterSupply += Math.round(def.waterUnits * lvlMult);
      else if (def.waterUnits < 0) waterDemand += Math.abs(def.waterUnits);
    }
    if (active && def.transitCapacity) {
      transitCapacity += Math.round(def.transitCapacity * lvlMult);
    }

    const cx = b.x + b.size / 2;
    const cy = b.y + b.size / 2;
    if (active && def.safetyRadius) {
      const r = def.safetyRadius + (b.level - 1) * 2;
      policeNodes.push({ x: cx, y: cy, rSq: r * r });
    }
    if (active && def.internetRadius) {
      const r = def.internetRadius + (b.level - 1) * 2;
      internetNodes.push({ x: cx, y: cy, rSq: r * r });
    }
    if (active && def.powerRadius && (def.powerMW ?? 0) > 0) {
      const r = def.powerRadius + (b.level - 1) * 1.5;
      powerNodes.push({ x: cx, y: cy, rSq: r * r });
    }
    if (active && def.waterRadius && (def.waterUnits ?? 0) > 0) {
      const r = def.waterRadius + (b.level - 1) * 1.5;
      waterNodes.push({ x: cx, y: cy, rSq: r * r });
    }
    if (active && def.educationRadius) {
      const r = def.educationRadius + (b.level - 1) * 2;
      educationNodes.push({ x: cx, y: cy, rSq: r * r });
    }
  }

  const hasSufficientPower = creativeMode || powerSupply >= powerDemand;
  const hasSufficientWater = creativeMode || waterSupply >= waterDemand;

  let urbanBuildingsCount = 0;
  let residentialCount = 0;
  let educatedResCount = 0;
  let internetCoveredCount = 0;
  let unprotectedBuildings = 0;
  let outOfPowerRangeCount = 0;
  let outOfWaterRangeCount = 0;
  let burningCount = 0;

  for (const b of buildings) {
    const def = BUILDING_MAP[b.defId];
    if (!def) continue;
    const lvlMult = 1 + (b.level - 1) * 0.4;
    const cx = b.x + b.size / 2;
    const cy = b.y + b.size / 2;

    const needsPower = (def.powerMW ?? 0) < 0;
    const needsWater = (def.waterUnits ?? 0) < 0;

    const inPowerRange =
      !needsPower || creativeMode || powerNodes.some((n) => distSq(cx, cy, n.x, n.y) <= n.rSq);
    const inWaterRange =
      !needsWater || creativeMode || waterNodes.some((n) => distSq(cx, cy, n.x, n.y) <= n.rSq);

    b.inPowerRange = inPowerRange;
    b.inWaterRange = inWaterRange;
    b.hasPower = !needsPower || (hasSufficientPower && inPowerRange);
    b.hasWater = !needsWater || (hasSufficientWater && inWaterRange);

    if (needsPower && !inPowerRange) outOfPowerRangeCount++;
    if (needsWater && !inWaterRange) outOfWaterRangeCount++;

    b.hasInternet =
      creativeMode || internetNodes.some((n) => distSq(cx, cy, n.x, n.y) <= n.rSq);

    const hasPolice =
      creativeMode || policeNodes.some((n) => distSq(cx, cy, n.x, n.y) <= n.rSq);
    b.hasCrimeRisk =
      !hasPolice &&
      population > 160 &&
      (def.category === 'residential' || def.category === 'commerce');

    if (b.onFire) burningCount++;

    if (def.category === 'residential') {
      residentialCount++;
      const hasEdu =
        creativeMode || educationNodes.some((n) => distSq(cx, cy, n.x, n.y) <= n.rSq);
      if (hasEdu) educatedResCount++;
    }

    if (def.category === 'residential' || def.category === 'commerce') {
      urbanBuildingsCount++;
      if (b.hasInternet) internetCoveredCount++;
      if (b.hasCrimeRisk) unprotectedBuildings++;
    }

    if (def.population) {
      const penalty = b.hasPower && b.hasWater ? 1 : 0.7;
      population += Math.round(def.population * lvlMult * penalty);
    }

    if (def.happinessBonus && !b.damaged && !b.onFire) {
      happinessDelta += def.happinessBonus;
    }

    if (def.produceCoins && def.cycleSeconds) {
      incomeEstimate += (def.produceCoins * lvlMult * 60) / def.cycleSeconds;
    }
  }

  const internetCoveragePct =
    urbanBuildingsCount === 0
      ? 100
      : Math.round((internetCoveredCount / urbanBuildingsCount) * 100);

  const educationPct =
    residentialCount === 0
      ? 100
      : Math.round((educatedResCount / residentialCount) * 100);

  const crimeRate =
    creativeMode || urbanBuildingsCount === 0
      ? 0
      : Math.min(95, Math.round((unprotectedBuildings / Math.max(1, urbanBuildingsCount)) * 75));

  // Traffic congestion for populated cities lacking buses, metro, rail, roundabouts, or overpasses
  let trafficCongestion = 0;
  if (!creativeMode && population > 320) {
    const transitDemand = (population - 240) / 11;
    const ratio = transitDemand / Math.max(1, transitCapacity);
    trafficCongestion = Math.min(100, Math.max(0, Math.round((ratio - 0.55) * 90)));
  }

  // Happiness calculation
  let happiness = 72 + happinessDelta;
  if (!hasSufficientPower) happiness -= 20;
  else if (outOfPowerRangeCount > 0) happiness -= Math.min(12, outOfPowerRangeCount * 2);
  if (!hasSufficientWater) happiness -= 20;
  else if (outOfWaterRangeCount > 0) happiness -= Math.min(12, outOfWaterRangeCount * 2);
  if (population > 220 && internetCoveragePct < 45) happiness -= 10;
  if (population > 260 && educationPct < 50) happiness -= 8;
  else if (residentialCount > 0 && educationPct >= 80) happiness += 4;
  if (crimeRate > 25) happiness -= Math.round(crimeRate * 0.35);
  if (trafficCongestion >= 35) happiness -= Math.round((trafficCongestion - 25) * 0.25);
  if (food < 20 && population > 150) happiness -= 15;
  if (burningCount > 0) happiness -= burningCount * 8;
  if (creativeMode) happiness = Math.max(96, happiness);
  happiness = Math.max(5, Math.min(100, Math.round(happiness)));

  const tier = getCityTier(population);

  const complaints: Complaint[] = [];
  if (!hasSufficientPower) {
    complaints.push({
      id: 'c_power',
      category: 'power',
      message: `¡Falta energía eléctrica! (${powerSupply}/${powerDemand} MW). Construye molinos, centrales solares, hidroeléctrica o nuclear.`,
      severity: 'critical',
    });
  } else if (outOfPowerRangeCount > 0 && !creativeMode) {
    complaints.push({
      id: 'c_power_range',
      category: 'power',
      message: `${outOfPowerRangeCount} edificio(s) están fuera del radio de tus plantas eléctricas. Coloca energía más cerca.`,
      severity: 'warning',
    });
  }
  if (!hasSufficientWater) {
    complaints.push({
      id: 'c_water',
      category: 'water',
      message: `¡Sin presión de agua potable! (${waterSupply}/${waterDemand}). Construye torres o plantas de agua.`,
      severity: 'critical',
    });
  } else if (outOfWaterRangeCount > 0 && !creativeMode) {
    complaints.push({
      id: 'c_water_range',
      category: 'water',
      message: `${outOfWaterRangeCount} edificio(s) quedan fuera del radio de tus torres/plantas de agua.`,
      severity: 'warning',
    });
  }
  if (burningCount > 0) {
    complaints.push({
      id: 'c_fire',
      category: 'fire',
      message: `¡Incendio activo en ${burningCount} edificio(s)! Toca el fuego o construye Estaciones de Bomberos.`,
      severity: 'critical',
    });
  }
  if (trafficCongestion >= 35) {
    complaints.push({
      id: 'c_traffic',
      category: 'traffic',
      message: `¡Atascos de tráfico al ${trafficCongestion}%! Construye Estaciones de Autobús, Metro, Rotondas, Tren Elevado o Vías Altas.`,
      severity: trafficCongestion >= 70 ? 'critical' : 'warning',
    });
  }
  if (crimeRate >= 25) {
    complaints.push({
      id: 'c_crime',
      category: 'crime',
      message: `Criminalidad al ${crimeRate}%. Construye Comisarías de Policía en los barrios desprotegidos.`,
      severity: 'warning',
    });
  }
  if (!creativeMode && population > 260 && educationPct < 55) {
    complaints.push({
      id: 'c_edu',
      category: 'education',
      message: `Cobertura educativa al ${educationPct}%. Construye Escuelas Primarias, Institutos o Universidad cerca de las casas.`,
      severity: 'warning',
    });
  }
  if (population > 220 && internetCoveragePct < 55) {
    complaints.push({
      id: 'c_net',
      category: 'internet',
      message: `Los vecinos piden mejor Internet (${internetCoveragePct}% cobertura). Coloca Antenas 5G.`,
      severity: 'warning',
    });
  }
  if (food < 20 && population > 150 && !creativeMode) {
    complaints.push({
      id: 'c_food',
      category: 'food',
      message: 'Reservas de comida bajas. Cosecha tus granjas o centros de animales.',
      severity: 'warning',
    });
  }

  return {
    metrics: {
      population,
      cityTierName: tier.name,
      nextTierPop: tier.nextPop,
      happiness,
      crimeRate,
      trafficCongestion,
      powerSupply,
      powerDemand,
      waterSupply,
      waterDemand,
      internetCoveragePct,
      educationPct,
      incomePerMinEstimate: Math.round(incomeEstimate),
    },
    complaints,
  };
}

function pickNextNetworkTile(
  cx: number,
  cy: number,
  angle: number,
  isValid: (x: number, y: number) => boolean,
  fallbackPool: { x: number; y: number }[]
): { x: number; y: number; angle: number } {
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const validNeighbors: { x: number; y: number; dot: number }[] = [];
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);

  for (const [dx, dy] of dirs) {
    const nx = cx + dx;
    const ny = cy + dy;
    if (nx >= 0 && ny >= 0 && nx < MAP_SIZE && ny < MAP_SIZE && isValid(nx, ny)) {
      validNeighbors.push({ x: nx, y: ny, dot: dx * fx + dy * fy });
    }
  }

  if (validNeighbors.length > 0) {
    const forward = validNeighbors.filter((n) => n.dot > -0.5);
    const pool = forward.length > 0 ? forward : validNeighbors;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    return {
      x: chosen.x,
      y: chosen.y,
      angle: Math.atan2(chosen.y - cy, chosen.x - cx),
    };
  }

  if (fallbackPool.length > 0) {
    const pick = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
    return { x: pick.x, y: pick.y, angle: 0 };
  }
  return { x: cx, y: cy, angle };
}

export function stepMovingUnits(
  units: MovingUnit[],
  tiles: TileData[][],
  buildings: PlacedBuilding[],
  disasters: Disaster[],
  dt: number,
  trafficCongestion = 0
): MovingUnit[] {
  const roadTiles: { x: number; y: number }[] = [];
  const railTiles: { x: number; y: number }[] = [];
  const overpassTiles: { x: number; y: number }[] = [];
  const seaTiles: { x: number; y: number }[] = [];

  const roundaboutSet = new Set<string>();
  for (const b of buildings) {
    if (b.defId === 'roundabout') {
      for (let dy = 0; dy < b.size; dy++) {
        for (let dx = 0; dx < b.size; dx++) {
          roundaboutSet.add(`${b.x + dx},${b.y + dy}`);
        }
      }
    }
  }

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const t = tiles[y][x];
      if (t.road || t.bridge || roundaboutSet.has(`${x},${y}`)) roadTiles.push({ x, y });
      if (t.elevatedRail) railTiles.push({ x, y });
      if (t.overpass) overpassTiles.push({ x, y });
      if (t.terrain === 'sea' && x % 2 === 0 && y % 2 === 0) seaTiles.push({ x, y });
    }
  }

  const hasBusStation = buildings.some((b) => b.defId === 'bus_station');
  const hasHeliport = buildings.some((b) => b.defId === 'heliport');
  const hasAirport = buildings.some((b) => b.defId === 'airport');
  const hasPort = buildings.some((b) => b.defId === 'port');
  const hasTrainStation = buildings.some((b) => b.defId === 'train_station');

  const trafficFactor = Math.max(0.45, 1 - trafficCongestion / 160);
  const next = [...units];

  // Spawn slower street cars if roads exist
  const carCount = next.filter((u) => u.kind === 'car').length;
  if (roadTiles.length > 0 && carCount < Math.min(7, Math.ceil(roadTiles.length / 8))) {
    const pick = roadTiles[Math.floor(Math.random() * roadTiles.length)];
    const colors = ['#ef4444', '#3b82f6', '#facc15', '#ffffff', '#10b981'];
    next.push({
      id: `car_${Math.random().toString(36).slice(2)}`,
      kind: 'car',
      x: pick.x,
      y: pick.y,
      tx: pick.x,
      ty: pick.y,
      angle: 0,
      speed: 0.72,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  // Spawn buses if Bus Station exists
  const busCount = next.filter((u) => u.kind === 'bus').length;
  if (hasBusStation && roadTiles.length > 0 && busCount < 3) {
    const pick = roadTiles[Math.floor(Math.random() * roadTiles.length)];
    next.push({
      id: `bus_${Math.random().toString(36).slice(2)}`,
      kind: 'bus',
      x: pick.x,
      y: pick.y,
      tx: pick.x,
      ty: pick.y,
      angle: 0,
      speed: 0.58,
      color: '#f59e0b',
    });
  }

  // Spawn vehicles on elevated highway overpasses
  const overpassCarCount = next.filter((u) => u.kind === 'overpass_car').length;
  if (overpassTiles.length > 1 && overpassCarCount < Math.min(4, Math.ceil(overpassTiles.length / 4))) {
    const pick = overpassTiles[Math.floor(Math.random() * overpassTiles.length)];
    const colors = ['#38bdf8', '#f43f5e', '#f8fafc', '#a855f7'];
    next.push({
      id: `opcar_${Math.random().toString(36).slice(2)}`,
      kind: 'overpass_car',
      x: pick.x,
      y: pick.y,
      tx: pick.x,
      ty: pick.y,
      angle: 0,
      speed: 1.15,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  // Spawn elevated train
  if (
    (hasTrainStation || railTiles.length > 3) &&
    next.filter((u) => u.kind === 'train').length < 2 &&
    railTiles.length > 0
  ) {
    const pick = railTiles[Math.floor(Math.random() * railTiles.length)];
    next.push({
      id: `train_${Math.random().toString(36).slice(2)}`,
      kind: 'train',
      x: pick.x,
      y: pick.y,
      tx: pick.x,
      ty: pick.y,
      angle: 0,
      speed: 1.65,
      color: '#0ea5e9',
    });
  }

  // Spawn helicopter if heliport or active fire/disaster
  if (
    (hasHeliport || disasters.length > 0) &&
    next.filter((u) => u.kind === 'helicopter').length < (hasHeliport ? 2 : 1)
  ) {
    next.push({
      id: `heli_${Math.random().toString(36).slice(2)}`,
      kind: 'helicopter',
      x: 20,
      y: 20,
      tx: 26,
      ty: 24,
      angle: 0,
      speed: 3.2,
      color: disasters.length > 0 ? '#ef4444' : '#f59e0b',
    });
  }

  // Spawn ship if port
  if (hasPort && seaTiles.length > 0 && next.filter((u) => u.kind === 'ship').length < 2) {
    const pick = seaTiles[Math.floor(Math.random() * seaTiles.length)];
    next.push({
      id: `ship_${Math.random().toString(36).slice(2)}`,
      kind: 'ship',
      x: pick.x,
      y: pick.y,
      tx: pick.x,
      ty: pick.y,
      angle: 0,
      speed: 0.65,
      color: '#ef4444',
    });
  }

  // Spawn plane if airport
  if (hasAirport && next.filter((u) => u.kind === 'plane').length < 1) {
    next.push({
      id: `plane_${Math.random().toString(36).slice(2)}`,
      kind: 'plane',
      x: 5,
      y: 35,
      tx: 44,
      ty: 8,
      angle: 0,
      speed: 5.8,
      color: '#ffffff',
    });
  }

  const isRoadValid = (x: number, y: number) => {
    const t = tiles[y]?.[x];
    return !!t && (t.road || t.bridge || roundaboutSet.has(`${x},${y}`));
  };
  const isRailValid = (x: number, y: number) => !!tiles[y]?.[x]?.elevatedRail;
  const isOverpassValid = (x: number, y: number) => !!tiles[y]?.[x]?.overpass;

  // Move units
  return next.map((u) => {
    const dx = u.tx - u.x;
    const dy = u.ty - u.y;
    const d = Math.hypot(dx, dy);

    if (d < 0.08) {
      const cx = Math.round(u.tx);
      const cy = Math.round(u.ty);

      if ((u.kind === 'car' || u.kind === 'bus') && roadTiles.length > 0) {
        const picked = pickNextNetworkTile(cx, cy, u.angle, isRoadValid, roadTiles);
        return { ...u, x: cx, y: cy, tx: picked.x, ty: picked.y, angle: picked.angle };
      }
      if (u.kind === 'overpass_car' && overpassTiles.length > 0) {
        const picked = pickNextNetworkTile(cx, cy, u.angle, isOverpassValid, overpassTiles);
        return { ...u, x: cx, y: cy, tx: picked.x, ty: picked.y, angle: picked.angle };
      }
      if (u.kind === 'train' && railTiles.length > 0) {
        const picked = pickNextNetworkTile(cx, cy, u.angle, isRailValid, railTiles);
        return { ...u, x: cx, y: cy, tx: picked.x, ty: picked.y, angle: picked.angle };
      }
      if (u.kind === 'ship' && seaTiles.length > 0) {
        const pick = seaTiles[Math.floor(Math.random() * seaTiles.length)];
        return { ...u, tx: pick.x, ty: pick.y };
      }
      if (u.kind === 'helicopter') {
        const fireB = buildings.find((b) => b.onFire);
        if (fireB) {
          return { ...u, tx: fireB.x, ty: fireB.y };
        } else if (disasters.length > 0) {
          return { ...u, tx: disasters[0].x, ty: disasters[0].y };
        }
        return { ...u, tx: 14 + Math.random() * 20, ty: 14 + Math.random() * 20 };
      }
      if (u.kind === 'plane') {
        return { ...u, x: 2, y: 40, tx: 46, ty: 4 };
      }
      return u;
    }

    const effectiveSpeed =
      u.kind === 'car' || u.kind === 'bus' ? u.speed * trafficFactor : u.speed;
    const step = Math.min(d, effectiveSpeed * dt);
    return {
      ...u,
      x: u.x + (dx / d) * step,
      y: u.y + (dy / d) * step,
    };
  });
}

export function evaluateSpecialEvents(
  events: SpecialEvent[],
  metrics: CityMetrics,
  stats: { totalCollects: number; totalExports: number },
  buildings: PlacedBuilding[],
  unlockedEventBuildings: BuildingId[]
): { events: SpecialEvent[]; newlyUnlocked: BuildingId[] } {
  const newlyUnlocked: BuildingId[] = [];
  const tourismCount = buildings.filter((b) => BUILDING_MAP[b.defId]?.category === 'tourism').length;
  const powerSurplus = Math.max(0, metrics.powerSupply - metrics.powerDemand);

  const getMetricVal = (metric: SpecialEvent['steps'][number]['metric']) => {
    switch (metric) {
      case 'population':
        return metrics.population;
      case 'exports':
        return stats.totalExports;
      case 'collects':
        return stats.totalCollects;
      case 'power_surplus':
        return powerSurplus;
      case 'tourism_buildings':
        return tourismCount;
    }
  };

  const nextEvents = events.map((ev) => {
    if (ev.completed) return ev;
    let stage = ev.stage;
    while (stage < ev.steps.length && getMetricVal(ev.steps[stage].metric) >= ev.steps[stage].target) {
      stage++;
    }
    const completed = stage >= ev.steps.length;
    if (completed && !unlockedEventBuildings.includes(ev.rewardBuildingId)) {
      newlyUnlocked.push(ev.rewardBuildingId);
    }
    return { ...ev, stage, completed };
  });

  return { events: nextEvents, newlyUnlocked };
}
