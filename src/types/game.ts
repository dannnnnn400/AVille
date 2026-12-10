export type GamePhase = 'TITLE' | 'PLAYING';

export type TerrainType = 'grass' | 'fertile' | 'forest' | 'river' | 'sea' | 'sand' | 'snow' | 'mountain';

export type BuildingCategory =
  | 'transport'
  | 'residential'
  | 'farming'
  | 'commerce'
  | 'services'
  | 'utilities'
  | 'tourism'
  | 'special';

export type PlacementTerrainRule =
  | 'land'          // grass, fertile, forest, sand
  | 'land_or_snow'  // land + snow
  | 'river'         // bridge
  | 'near_river'    // hydro dam (at least one tile on or adjacent to river)
  | 'coast'         // sand or adjacent to sea
  | 'snow'          // ski resort
  | 'rail_overlay'; // elevated rail (can go on land, road, or river)

export type BuildingId =
  | 'road'
  | 'bridge'
  | 'roundabout'
  | 'overpass'
  | 'elevated_rail'
  | 'bus_station'
  | 'metro_station'
  | 'train_station'
  | 'heliport'
  | 'port'
  | 'airport'
  | 'cottage'
  | 'townhouse'
  | 'beach_house'
  | 'mansion'
  | 'apartment'
  | 'skyscraper_res'
  | 'neon_district'
  | 'wheat_farm'
  | 'greenhouse'
  | 'animal_ranch'
  | 'wildlife_sanctuary'
  | 'bakery_shop'
  | 'supermarket'
  | 'mall'
  | 'textile_factory'
  | 'tech_park'
  | 'police_station'
  | 'fire_station'
  | 'maternity_hospital'
  | 'hospital'
  | 'elementary_school'
  | 'high_school'
  | 'university'
  | 'recycling_center'
  | 'city_hall'
  | 'internet_tower'
  | 'data_center'
  | 'wind_turbine'
  | 'solar_plant'
  | 'hydro_dam'
  | 'nuclear_plant'
  | 'water_tower'
  | 'water_plant'
  | 'nature_park'
  | 'botanical_garden'
  | 'cinema'
  | 'theater'
  | 'bowling_arcade'
  | 'soccer_stadium'
  | 'amusement_park'
  | 'beach_resort'
  | 'ski_resort'
  | 'chapel'
  | 'cathedral'
  | 'space_center'
  | 'ocean_aquarium'
  | 'observatory';

export interface BuildingDef {
  id: BuildingId;
  name: string;
  category: BuildingCategory;
  description: string;
  size: number; // 1, 2, or 3 (square footprint)
  costCoins: number;
  costFood?: number;
  unlockLevel: number;
  eventUnlockOnly?: boolean;
  baseLimit: number;
  limitPerLevel: number;
  terrainRule: PlacementTerrainRule;
  isOverlay?: boolean; // road, bridge, elevated_rail
  // City impact
  population?: number;
  powerMW?: number;       // positive = produces, negative = consumes
  waterUnits?: number;    // positive = produces, negative = consumes
  happinessBonus?: number;
  safetyRadius?: number;  // police
  fireRadius?: number;    // fire station
  internetRadius?: number;// 5G / telecom
  powerRadius?: number;   // max coverage radius for electricity generators
  waterRadius?: number;   // max coverage radius for water generators
  educationRadius?: number; // schools & universities
  roadProximityMax?: number; // 1 = must touch road, 2 = max 2 tiles from road
  transitCapacity?: number; // reduces traffic congestion
  // Production cycle (seconds)
  cycleSeconds?: number;
  produceCoins?: number;
  produceFood?: number;
  produceGoods?: number;
  produceXp?: number;
  produceBabies?: number; // hospital births that grow population
  upgradeable?: boolean;
  accentColor: string;
}

export interface TileData {
  x: number;
  y: number;
  terrain: TerrainType;
  parcelX: number;
  parcelY: number;
  road: boolean;
  bridge: boolean;
  elevatedRail: boolean;
  overpass: boolean;
  buildingUid: string | null;
  elevation: number; // subtle visual height for snow/mountain
  decoSeed: number;
}

export interface PlacedBuilding {
  uid: string;
  defId: BuildingId;
  x: number;
  y: number;
  size: number;
  level: number;
  builtAt: number;
  progress: number; // 0 to cycleSeconds
  readyToCollect: boolean;
  damaged: boolean;
  onFire: boolean;
  hasPower: boolean;
  hasWater: boolean;
  hasInternet: boolean;
  hasCrimeRisk: boolean;
  inPowerRange?: boolean;
  inWaterRange?: boolean;
}

export interface Disaster {
  id: string;
  type: 'fire' | 'tornado' | 'earthquake' | 'flood';
  title: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  remainingSec: number;
  maxSec: number;
  mitigated: boolean;
}

export interface Complaint {
  id: string;
  category:
    | 'power'
    | 'water'
    | 'internet'
    | 'crime'
    | 'fire'
    | 'food'
    | 'traffic'
    | 'education'
    | 'happiness';
  message: string;
  severity: 'warning' | 'critical';
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  type: 'collect' | 'build_road' | 'build_house' | 'population' | 'export' | 'upgrade' | 'build_service';
  target: number;
  progress: number;
  rewardCoins: number;
  rewardFood: number;
  rewardXp: number;
  claimed: boolean;
}

export interface SpecialEvent {
  id: string;
  title: string;
  subtitle: string;
  rewardBuildingId: BuildingId;
  rewardBuildingName: string;
  stage: number;
  steps: {
    label: string;
    metric: 'population' | 'exports' | 'collects' | 'power_surplus' | 'tourism_buildings';
    target: number;
  }[];
  completed: boolean;
}

export interface MovingUnit {
  id: string;
  kind: 'car' | 'bus' | 'overpass_car' | 'train' | 'helicopter' | 'plane' | 'ship';
  x: number;
  y: number;
  tx: number;
  ty: number;
  angle: number;
  speed: number;
  color: string;
  targetUid?: string;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
}

export interface CityMetrics {
  population: number;
  cityTierName: string;
  nextTierPop: number;
  happiness: number; // 0..100
  crimeRate: number; // 0..100
  trafficCongestion: number; // 0..100
  powerSupply: number;
  powerDemand: number;
  waterSupply: number;
  waterDemand: number;
  internetCoveragePct: number;
  educationPct: number;
  incomePerMinEstimate: number;
}

export interface GameSettings {
  creativeMode: boolean;
  soundEnabled: boolean;
  disastersEnabled: boolean;
}

export type ActiveTool =
  | { mode: 'select' }
  | { mode: 'build'; defId: BuildingId }
  | { mode: 'expand' }
  | { mode: 'move'; buildingUid: string }
  | { mode: 'demolish' };

export interface ExportContract {
  id: string;
  channel: 'port' | 'airport';
  title: string;
  costFood: number;
  costGoods: number;
  rewardCoins: number;
  rewardXp: number;
}

export interface GameState {
  phase: GamePhase;
  coins: number;
  food: number;
  goods: number;
  xp: number;
  level: number;
  unlockedParcels: string[]; // "px,py"
  buildings: PlacedBuilding[];
  unlockedEventBuildings: BuildingId[];
  missions: Mission[];
  events: SpecialEvent[];
  disasters: Disaster[];
  stats: {
    totalCollects: number;
    totalExports: number;
    totalUpgrades: number;
  };
  settings: GameSettings;
}
