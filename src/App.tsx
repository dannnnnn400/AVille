import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gift, Globe } from 'lucide-react';
import { BuildDrawer } from './components/BuildDrawer';
import { BuildingInspector } from './components/BuildingInspector';
import { BottomBar } from './components/BottomBar';
import { CityStatusModal } from './components/CityStatusModal';
import { ExportModal } from './components/ExportModal';
import { GameCanvas } from './components/GameCanvas';
import { LuckyWheelModal, WheelReward } from './components/LuckyWheelModal';
import { MissionsModal } from './components/MissionsModal';
import { NeighborCitiesModal } from './components/NeighborCitiesModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { TutorialModal } from './components/TutorialModal';
import {
  BUILDING_MAP,
  getLevelXpThreshold,
  getMaxAllowedForLevel,
  getUpgradeCost,
} from './data/buildings';
import {
  DAILY_MISSION_POOL,
  INITIAL_EVENTS,
  INITIAL_MISSIONS,
} from './data/missions';
import { NeighborCityPreset, getNeighborCities } from './data/neighborCities';
import { soundFX } from './engine/audio';
import { CameraState, tileToWorld } from './engine/isoRenderer';
import {
  INITIAL_UNLOCKED_PARCELS,
  MAP_SIZE,
  createStarterCity,
  generateWorldTiles,
  getParcelCost,
  getParcelKey,
} from './engine/mapGenerator';
import {
  evaluateCity,
  evaluateSpecialEvents,
  getPlacementError,
  stepMovingUnits,
} from './engine/simulation';
import {
  ActiveTool,
  BuildingId,
  Disaster,
  ExportContract,
  FloatingText,
  GamePhase,
  GameSettings,
  Mission,
  MovingUnit,
  PlacedBuilding,
  SpecialEvent,
  TileData,
} from './types/game';

const SAVE_KEY = 'alba_ville_save_v1';

interface SavedOverlay {
  x: number;
  y: number;
  road?: boolean;
  bridge?: boolean;
  elevatedRail?: boolean;
  overpass?: boolean;
}

interface PersistedData {
  coins: number;
  food: number;
  goods: number;
  xp: number;
  level: number;
  bornPopulation?: number;
  unlockedParcels: string[];
  buildings: PlacedBuilding[];
  overlays: SavedOverlay[];
  unlockedEventBuildings: BuildingId[];
  missions: Mission[];
  events: SpecialEvent[];
  stats: {
    totalCollects: number;
    totalExports: number;
    totalUpgrades: number;
  };
  settings: GameSettings;
  townName?: string;
  nextWheelAt?: number;
  tutorialSeen?: boolean;
  neighborGifts?: Record<string, number>;
}

function createFreshWorld() {
  const baseTiles = generateWorldTiles();
  const { buildings, tiles } = createStarterCity(baseTiles);
  return {
    tiles,
    buildings,
    coins: 750,
    food: 90,
    goods: 15,
    xp: 0,
    level: 1,
    bornPopulation: 0,
    unlockedParcels: [...INITIAL_UNLOCKED_PARCELS],
    unlockedEventBuildings: [] as BuildingId[],
    missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
    events: INITIAL_EVENTS.map((e) => ({ ...e })),
    stats: { totalCollects: 0, totalExports: 0, totalUpgrades: 0 },
    settings: {
      creativeMode: false,
      soundEnabled: true,
      disastersEnabled: true,
    },
    townName: 'ALBA VILLE',
    nextWheelAt: 0,
    tutorialSeen: false,
    neighborGifts: {} as Record<string, number>,
  };
}

function loadInitialWorld() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { fresh: true, data: createFreshWorld() };
    const parsed = JSON.parse(raw) as PersistedData;
    const tiles = generateWorldTiles();

    for (const ov of parsed.overlays || []) {
      if (tiles[ov.y]?.[ov.x]) {
        tiles[ov.y][ov.x].road = !!ov.road;
        tiles[ov.y][ov.x].bridge = !!ov.bridge;
        tiles[ov.y][ov.x].elevatedRail = !!ov.elevatedRail;
        tiles[ov.y][ov.x].overpass = !!ov.overpass;
      }
    }

    const validBuildings = (parsed.buildings || []).filter((b) => Boolean(BUILDING_MAP[b.defId]));
    for (const b of validBuildings) {
      for (let dy = 0; dy < b.size; dy++) {
        for (let dx = 0; dx < b.size; dx++) {
          if (tiles[b.y + dy]?.[b.x + dx]) {
            tiles[b.y + dy][b.x + dx].buildingUid = b.uid;
          }
        }
      }
    }

    return {
      fresh: false,
      data: {
        tiles,
        buildings: validBuildings,
        coins: parsed.coins ?? 750,
        food: parsed.food ?? 90,
        goods: parsed.goods ?? 15,
        xp: parsed.xp ?? 0,
        level: parsed.level ?? 1,
        bornPopulation: parsed.bornPopulation ?? 0,
        unlockedParcels: parsed.unlockedParcels || [...INITIAL_UNLOCKED_PARCELS],
        unlockedEventBuildings: parsed.unlockedEventBuildings || [],
        missions: parsed.missions || INITIAL_MISSIONS,
        events: parsed.events || INITIAL_EVENTS,
        stats: parsed.stats || { totalCollects: 0, totalExports: 0, totalUpgrades: 0 },
        settings: parsed.settings || {
          creativeMode: false,
          soundEnabled: true,
          disastersEnabled: true,
        },
        townName: parsed.townName || 'ALBA VILLE',
        nextWheelAt: parsed.nextWheelAt ?? 0,
        tutorialSeen: parsed.tutorialSeen ?? false,
        neighborGifts: parsed.neighborGifts ?? {},
      },
    };
  } catch {
    return { fresh: true, data: createFreshWorld() };
  }
}

export default function App() {
  const initial = useMemo(() => loadInitialWorld(), []);
  const neighborCities = useMemo(() => getNeighborCities(), []);

  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [tiles, setTiles] = useState<TileData[][]>(initial.data.tiles);
  const [buildings, setBuildings] = useState<PlacedBuilding[]>(initial.data.buildings);
  const [coins, setCoins] = useState(initial.data.coins);
  const [food, setFood] = useState(initial.data.food);
  const [goods, setGoods] = useState(initial.data.goods);
  const [xp, setXp] = useState(initial.data.xp);
  const [level, setLevel] = useState(initial.data.level);
  const [bornPopulation, setBornPopulation] = useState(initial.data.bornPopulation);
  const [unlockedParcels, setUnlockedParcels] = useState<string[]>(initial.data.unlockedParcels);
  const [unlockedEventBuildings, setUnlockedEventBuildings] = useState<BuildingId[]>(
    initial.data.unlockedEventBuildings
  );
  const [missions, setMissions] = useState<Mission[]>(initial.data.missions);
  const [events, setEvents] = useState<SpecialEvent[]>(initial.data.events);
  const [stats, setStats] = useState(initial.data.stats);
  const [settings, setSettings] = useState<GameSettings>(initial.data.settings);
  const [townName, setTownName] = useState<string>(initial.data.townName);
  const [nextWheelAt, setNextWheelAt] = useState<number>(initial.data.nextWheelAt);
  const [tutorialSeen, setTutorialSeen] = useState<boolean>(initial.data.tutorialSeen);
  const [neighborGifts, setNeighborGifts] = useState<Record<string, number>>(
    initial.data.neighborGifts
  );
  const [wheelNow, setWheelNow] = useState<number>(() => Date.now());

  const [disasters, setDisasters] = useState<Disaster[]>([]);
  const [units, setUnits] = useState<MovingUnit[]>([]);
  const [visitUnits, setVisitUnits] = useState<MovingUnit[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);

  const [activeTool, setActiveTool] = useState<ActiveTool>({ mode: 'select' });
  const [selectedBuildingUid, setSelectedBuildingUid] = useState<string | null>(null);
  const [visitingCity, setVisitingCity] = useState<NeighborCityPreset | null>(null);

  const [buildDrawerOpen, setBuildDrawerOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [exportsOpen, setExportsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [neighborsOpen, setNeighborsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const cameraRef = useRef<CameraState>({ x: 0, y: 0, zoom: 1.05 });
  const savedCameraRef = useRef<CameraState | null>(null);

  useEffect(() => {
    const id = setInterval(() => setWheelNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    soundFX.enabled = settings.soundEnabled;
  }, [settings.soundEnabled]);

  const addFloatingText = useCallback((x: number, y: number, text: string, color = '#fde047') => {
    setFloatingTexts((prev) => [
      ...prev.slice(-18),
      {
        id: `ft_${Date.now()}_${Math.random()}`,
        x,
        y,
        text,
        color,
        age: 0,
        maxAge: 1.5,
      },
    ]);
  }, []);

  const grantXp = useCallback((amount: number) => {
    setXp((prevXp) => {
      let total = prevXp + amount;
      setLevel((prevLvl) => {
        let curLvl = prevLvl;
        while (total >= getLevelXpThreshold(curLvl)) {
          total -= getLevelXpThreshold(curLvl);
          curLvl += 1;
          soundFX.playLevelUp();
          setToastMsg(`¡Subiste a Nivel ${curLvl}! Nuevos edificios y límites disponibles.`);
        }
        return curLvl;
      });
      return total;
    });
  }, []);

  // Derived city evaluation (metrics + citizen complaints)
  const { metrics, complaints } = useMemo(
    () => evaluateCity(buildings, tiles, food, settings.creativeMode, bornPopulation),
    [buildings, tiles, food, settings.creativeMode, bornPopulation]
  );

  // Save to localStorage whenever core progress updates
  useEffect(() => {
    const overlays: SavedOverlay[] = [];
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const t = tiles[y][x];
        if (t.road || t.bridge || t.elevatedRail || t.overpass) {
          overlays.push({
            x,
            y,
            road: t.road || undefined,
            bridge: t.bridge || undefined,
            elevatedRail: t.elevatedRail || undefined,
            overpass: t.overpass || undefined,
          });
        }
      }
    }

    const payload: PersistedData = {
      coins,
      food,
      goods,
      xp,
      level,
      bornPopulation,
      unlockedParcels,
      buildings,
      overlays,
      unlockedEventBuildings,
      missions,
      events,
      stats,
      settings,
      townName,
      nextWheelAt,
      tutorialSeen,
      neighborGifts,
    };

    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota
    }
  }, [
    coins,
    food,
    goods,
    xp,
    level,
    bornPopulation,
    unlockedParcels,
    buildings,
    tiles,
    unlockedEventBuildings,
    missions,
    events,
    stats,
    settings,
    townName,
    nextWheelAt,
    tutorialSeen,
    neighborGifts,
  ]);

  // Update Population-based Missions & Special Events
  useEffect(() => {
    setMissions((prev) =>
      prev.map((m) =>
        m.type === 'population' ? { ...m, progress: Math.max(m.progress, metrics.population) } : m
      )
    );

    const evalEv = evaluateSpecialEvents(
      events,
      metrics,
      stats,
      buildings,
      unlockedEventBuildings
    );
    if (evalEv.newlyUnlocked.length > 0) {
      setUnlockedEventBuildings((prev) => [...prev, ...evalEv.newlyUnlocked]);
      const bName = BUILDING_MAP[evalEv.newlyUnlocked[0]]?.name;
      soundFX.playLevelUp();
      showToast(`¡Evento completado! Desbloqueaste: ${bName}`);
    }
    const changed = evalEv.events.some(
      (ev, i) => ev.stage !== events[i]?.stage || ev.completed !== events[i]?.completed
    );
    if (changed) {
      setEvents(evalEv.events);
    }
  }, [metrics, stats, buildings, events, unlockedEventBuildings, showToast]);

  const advanceMissionProgress = useCallback(
    (type: Mission['type'], delta = 1) => {
      setMissions((prev) =>
        prev.map((m) =>
          m.type === type ? { ...m, progress: Math.min(m.target, m.progress + delta) } : m
        )
      );
    },
    []
  );

  // Trigger Disaster helper
  const spawnDisaster = useCallback(
    (forcedType?: Disaster['type']) => {
      if (buildings.length < 4) return;
      const types: Disaster['type'][] = ['fire', 'tornado', 'earthquake', 'flood'];
      const type = forcedType ?? types[Math.floor(Math.random() * types.length)];

      const targetB = buildings[Math.floor(Math.random() * buildings.length)];
      soundFX.playDisaster();

      if (type === 'fire') {
        setBuildings((prev) =>
          prev.map((b) => (b.uid === targetB.uid ? { ...b, onFire: true } : b))
        );
        setDisasters((prev) => [
          ...prev,
          {
            id: `dis_${Date.now()}`,
            type: 'fire',
            title: 'Incendio Urbano',
            x: targetB.x,
            y: targetB.y,
            vx: 0,
            vy: 0,
            remainingSec: 18,
            maxSec: 18,
            mitigated: false,
          },
        ]);
        showToast('¡Alerta de incendio! Bomberos y helicópteros en camino.');
      } else if (type === 'tornado') {
        setDisasters((prev) => [
          ...prev,
          {
            id: `dis_${Date.now()}`,
            type: 'tornado',
            title: 'Tornado en Alba Ville',
            x: Math.max(8, targetB.x - 4),
            y: Math.max(8, targetB.y - 3),
            vx: 0.9,
            vy: 0.65,
            remainingSec: 12,
            maxSec: 12,
            mitigated: false,
          },
        ]);
        showToast('¡Tornado detectado atravesando el valle!');
      } else if (type === 'earthquake') {
        setBuildings((prev) =>
          prev.map((b, idx) => (idx % 5 === 0 ? { ...b, damaged: true } : b))
        );
        setDisasters((prev) => [
          ...prev,
          {
            id: `dis_${Date.now()}`,
            type: 'earthquake',
            title: 'Sismo Moderado',
            x: targetB.x,
            y: targetB.y,
            vx: 0,
            vy: 0,
            remainingSec: 6,
            maxSec: 6,
            mitigated: false,
          },
        ]);
        showToast('¡Temblor en Alba Ville! Revisa si algún edificio necesita reparación.');
      } else if (type === 'flood') {
        setDisasters((prev) => [
          ...prev,
          {
            id: `dis_${Date.now()}`,
            type: 'flood',
            title: 'Crecida del Río',
            x: 24,
            y: 25,
            vx: 0,
            vy: 0.35,
            remainingSec: 10,
            maxSec: 10,
            mitigated: false,
          },
        ]);
        showToast('¡Inundación temporal en la ribera del río!');
      }
    },
    [buildings, showToast]
  );

  // Simulation Ticker (production, vehicles, disasters, floating texts)
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let disasterCooldown = 75;
    const interval = setInterval(() => {
      const dt = 0.25;

      // 1. Building production progress & automatic fire station mitigation
      setBuildings((prev) => {
        const fireStations = prev.filter((b) => {
          const d = BUILDING_MAP[b.defId];
          return d?.fireRadius && !b.damaged && !b.onFire;
        });

        let changed = false;
        const next = prev.map((b) => {
          const def = BUILDING_MAP[b.defId];
          if (!def) return b;

          // Auto extinguish fire if fire station or heliport covers it
          if (b.onFire) {
            const covered = fireStations.some((fs) => {
              const r = BUILDING_MAP[fs.defId]?.fireRadius ?? 10;
              return Math.hypot(fs.x - b.x, fs.y - b.y) <= r;
            });
            if (covered && Math.random() < 0.22) {
              changed = true;
              return { ...b, onFire: false };
            }
            return b;
          }

          if (!def.cycleSeconds || b.readyToCollect || b.damaged) return b;

          const speedFactor = b.hasPower && b.hasWater ? 1 : 0.45;
          const nextProg = b.progress + dt * speedFactor;
          changed = true;
          if (nextProg >= def.cycleSeconds) {
            return { ...b, progress: def.cycleSeconds, readyToCollect: true };
          }
          return { ...b, progress: nextProg };
        });

        return changed ? next : prev;
      });

      // 2. Step animated vehicles, buses, overpass cars, trains, ships, planes, helicopters
      if (visitingCity) {
        setVisitUnits((prevUnits) =>
          stepMovingUnits(prevUnits, visitingCity.tiles, visitingCity.buildings, [], dt, 0)
        );
      } else {
        setUnits((prevUnits) =>
          stepMovingUnits(prevUnits, tiles, buildings, disasters, dt, metrics.trafficCongestion)
        );
      }

      // 3. Step Floating Texts
      setFloatingTexts((prev) =>
        prev
          .map((ft) => ({ ...ft, age: ft.age + dt }))
          .filter((ft) => ft.age < ft.maxAge)
      );

      // 4. Step Disasters (only in player's own city)
      if (!visitingCity) {
        setDisasters((prev) => {
          if (prev.length === 0) return prev;
          return prev
            .map((d) => ({
              ...d,
              x: d.x + d.vx * dt,
              y: d.y + d.vy * dt,
              remainingSec: d.remainingSec - dt,
            }))
            .filter((d) => d.remainingSec > 0);
        });

        // Occasional random disaster if enabled
        if (settings.disastersEnabled && metrics.population > 180 && disasters.length === 0) {
          disasterCooldown -= dt;
          if (disasterCooldown <= 0) {
            disasterCooldown = 95 + Math.random() * 45;
            spawnDisaster();
          }
        }
      }
    }, 250);

    return () => clearInterval(interval);
  }, [
    phase,
    tiles,
    buildings,
    disasters,
    visitingCity,
    settings.disastersEnabled,
    metrics.population,
    metrics.trafficCongestion,
    spawnDisaster,
  ]);

  // Collect single building
  const collectBuilding = useCallback(
    (uid: string) => {
      const target = buildings.find((b) => b.uid === uid);
      if (!target || !target.readyToCollect || target.onFire || target.damaged) return false;
      const def = BUILDING_MAP[target.defId];
      if (!def) return false;

      const mult = 1 + (target.level - 1) * 0.45;
      const gainCoins = Math.round((def.produceCoins ?? 0) * mult);
      const gainFood = Math.round((def.produceFood ?? 0) * mult);
      const gainGoods = Math.round((def.produceGoods ?? 0) * mult);
      const gainXp = Math.round((def.produceXp ?? 10) * mult);
      const gainBabies = def.produceBabies
        ? Math.round(def.produceBabies * (1 + (target.level - 1) * 0.3))
        : 0;

      if (def.id === 'space_center') {
        soundFX.playRocket();
        showToast('¡Cohete lanzado al espacio con éxito!');
      } else if (gainBabies > 0) {
        soundFX.playLevelUp();
        showToast(`¡Nacieron ${gainBabies} bebés en ${def.name}! +${gainBabies} población.`);
      } else {
        soundFX.playCollect();
      }

      if (!settings.creativeMode) {
        setCoins((c) => c + gainCoins);
        setFood((f) => f + gainFood);
        setGoods((g) => g + gainGoods);
      }
      if (gainBabies > 0) {
        setBornPopulation((p) => p + gainBabies);
      }
      grantXp(gainXp);

      setBuildings((prev) =>
        prev.map((b) => (b.uid === uid ? { ...b, progress: 0, readyToCollect: false } : b))
      );
      setStats((s) => ({ ...s, totalCollects: s.totalCollects + 1 }));
      advanceMissionProgress('collect', 1);

      const parts = [];
      if (gainBabies) parts.push(`+${gainBabies}👶`);
      if (gainCoins) parts.push(`+$${gainCoins}`);
      if (gainFood) parts.push(`+${gainFood}🌾`);
      if (gainGoods) parts.push(`+${gainGoods}📦`);
      parts.push(`+${gainXp}XP`);
      addFloatingText(target.x, target.y, parts.join(' '), gainBabies ? '#fda4af' : '#fde047');
      return true;
    },
    [
      buildings,
      settings.creativeMode,
      grantXp,
      advanceMissionProgress,
      addFloatingText,
      showToast,
    ]
  );

  // Collect all ready buildings at once
  const collectAllReady = useCallback(() => {
    const ready = buildings.filter((b) => b.readyToCollect && !b.onFire && !b.damaged);
    if (ready.length === 0) {
      showToast('Aún no hay producciones listas para recoger.');
      return;
    }

    let totalC = 0;
    let totalF = 0;
    let totalG = 0;
    let totalXp = 0;
    let totalBabies = 0;

    ready.forEach((b) => {
      const def = BUILDING_MAP[b.defId];
      if (!def) return;
      const mult = 1 + (b.level - 1) * 0.45;
      totalC += Math.round((def.produceCoins ?? 0) * mult);
      totalF += Math.round((def.produceFood ?? 0) * mult);
      totalG += Math.round((def.produceGoods ?? 0) * mult);
      totalXp += Math.round((def.produceXp ?? 10) * mult);
      const babies = def.produceBabies
        ? Math.round(def.produceBabies * (1 + (b.level - 1) * 0.3))
        : 0;
      totalBabies += babies;
      if (babies > 0) {
        addFloatingText(b.x, b.y, `+${babies}👶`, '#fda4af');
      } else {
        addFloatingText(b.x, b.y, `+$${Math.round((def.produceCoins ?? 0) * mult)}`, '#86efac');
      }
    });

    soundFX.playCollect();
    if (!settings.creativeMode) {
      setCoins((c) => c + totalC);
      setFood((f) => f + totalF);
      setGoods((g) => g + totalG);
    }
    if (totalBabies > 0) {
      setBornPopulation((p) => p + totalBabies);
      showToast(`¡Recogida masiva! +$${totalC} y +${totalBabies} bebés nuevos.`);
    }
    grantXp(totalXp);
    setBuildings((prev) =>
      prev.map((b) =>
        b.readyToCollect && !b.onFire && !b.damaged
          ? { ...b, progress: 0, readyToCollect: false }
          : b
      )
    );
    setStats((s) => ({ ...s, totalCollects: s.totalCollects + ready.length }));
    advanceMissionProgress('collect', ready.length);
  }, [
    buildings,
    settings.creativeMode,
    grantXp,
    advanceMissionProgress,
    addFloatingText,
    showToast,
  ]);

  // Handle Tap on isometric world tile
  const handleTileTap = useCallback(
    (tx: number, ty: number) => {
      if (visitingCity) {
        showToast(`Visitando ${visitingCity.name} (solo lectura). Pulsa «Mi Ciudad» para volver.`);
        return;
      }
      const tile = tiles[ty]?.[tx];
      if (!tile) return;

      const parcelKey = getParcelKey(tile.parcelX, tile.parcelY);
      const isUnlocked = settings.creativeMode || unlockedParcels.includes(parcelKey);

      // 1. Expand Parcels Mode
      if (activeTool.mode === 'expand') {
        if (isUnlocked) {
          showToast('Esta parcela ya pertenece a Alba Ville.');
          return;
        }
        const cost = getParcelCost(tile.parcelX, tile.parcelY);
        if (!settings.creativeMode && coins < cost) {
          soundFX.playError();
          showToast(`Necesitas $${cost} para comprar esta parcela.`);
          return;
        }
        if (!settings.creativeMode) setCoins((c) => c - cost);
        setUnlockedParcels((prev) => [...prev, parcelKey]);
        soundFX.playUpgrade();
        grantXp(35);
        addFloatingText(tx, ty, '¡Parcela comprada!', '#38bdf8');
        return;
      }

      // 2. Build Mode
      if (activeTool.mode === 'build') {
        const def = BUILDING_MAP[activeTool.defId];
        if (!def) return;

        const builtCount = buildings.filter((b) => b.defId === def.id).length;
        const maxAllowed = getMaxAllowedForLevel(def, level, settings.creativeMode);
        if (!settings.creativeMode && builtCount >= maxAllowed) {
          soundFX.playError();
          showToast(`Límite alcanzado para ${def.name} en Nivel ${level} (${builtCount}/${maxAllowed}).`);
          setActiveTool({ mode: 'select' });
          return;
        }

        if (!settings.creativeMode && (coins < def.costCoins || (def.costFood ?? 0) > food)) {
          soundFX.playError();
          showToast('Recursos insuficientes.');
          return;
        }

        const parcelSet = new Set(unlockedParcels);
        const placeError = getPlacementError(tiles, parcelSet, def.id, tx, ty, settings.creativeMode);
        if (placeError) {
          soundFX.playError();
          showToast(placeError);
          return;
        }

        if (!settings.creativeMode) {
          setCoins((c) => c - def.costCoins);
          if (def.costFood) setFood((f) => f - (def.costFood ?? 0));
        }

        soundFX.playBuild();
        grantXp(def.isOverlay ? 4 : 18);

        if (def.isOverlay) {
          setTiles((prev) => {
            const copy = prev.map((r) => [...r]);
            if (def.id === 'road') copy[ty][tx] = { ...copy[ty][tx], road: true };
            if (def.id === 'bridge') copy[ty][tx] = { ...copy[ty][tx], bridge: true };
            if (def.id === 'elevated_rail') copy[ty][tx] = { ...copy[ty][tx], elevatedRail: true };
            if (def.id === 'overpass') copy[ty][tx] = { ...copy[ty][tx], overpass: true };
            return copy;
          });
          advanceMissionProgress('build_road', 1);
          addFloatingText(tx, ty, '+4 XP', '#bae6fd');
          return;
        }

        const uid = `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setTiles((prev) => {
          const copy = prev.map((r) => [...r]);
          for (let dy = 0; dy < def.size; dy++) {
            for (let dx = 0; dx < def.size; dx++) {
              copy[ty + dy][tx + dx] = { ...copy[ty + dy][tx + dx], buildingUid: uid };
            }
          }
          return copy;
        });

        setBuildings((prev) => [
          ...prev,
          {
            uid,
            defId: def.id,
            x: tx,
            y: ty,
            size: def.size,
            level: 1,
            builtAt: Date.now(),
            progress: 0,
            readyToCollect: false,
            damaged: false,
            onFire: false,
            hasPower: true,
            hasWater: true,
            hasInternet: false,
            hasCrimeRisk: false,
          },
        ]);

        if (def.category === 'residential') advanceMissionProgress('build_house', 1);
        if (def.category === 'services') advanceMissionProgress('build_service', 1);
        addFloatingText(tx, ty, def.name, '#fde047');
        setActiveTool({ mode: 'select' });
        return;
      }

      // 3. Move Mode
      if (activeTool.mode === 'move') {
        const target = buildings.find((b) => b.uid === activeTool.buildingUid);
        if (!target) {
          setActiveTool({ mode: 'select' });
          return;
        }
        const parcelSet = new Set(unlockedParcels);
        const moveError = getPlacementError(
          tiles,
          parcelSet,
          target.defId,
          tx,
          ty,
          settings.creativeMode,
          target.uid
        );
        if (moveError) {
          soundFX.playError();
          showToast(moveError);
          return;
        }

        setTiles((prev) => {
          const copy = prev.map((r) => [...r]);
          for (let dy = 0; dy < target.size; dy++) {
            for (let dx = 0; dx < target.size; dx++) {
              copy[target.y + dy][target.x + dx] = {
                ...copy[target.y + dy][target.x + dx],
                buildingUid: null,
              };
            }
          }
          for (let dy = 0; dy < target.size; dy++) {
            for (let dx = 0; dx < target.size; dx++) {
              copy[ty + dy][tx + dx] = {
                ...copy[ty + dy][tx + dx],
                buildingUid: target.uid,
              };
            }
          }
          return copy;
        });

        setBuildings((prev) =>
          prev.map((b) => (b.uid === target.uid ? { ...b, x: tx, y: ty } : b))
        );
        soundFX.playBuild();
        setActiveTool({ mode: 'select' });
        setSelectedBuildingUid(target.uid);
        return;
      }

      // 4. Select Mode
      if (!isUnlocked) {
        const cost = getParcelCost(tile.parcelX, tile.parcelY);
        showToast(`Parcela bloqueada ($${cost}). Pulsa "Parcelas" abajo para expandir.`);
        return;
      }

      if (tile.buildingUid) {
        const b = buildings.find((x) => x.uid === tile.buildingUid);
        if (b) {
          if (b.readyToCollect && !b.onFire && !b.damaged) {
            collectBuilding(b.uid);
            return;
          }
          setSelectedBuildingUid(b.uid);
          return;
        }
      }

      // Clicking empty tile clears inspector
      setSelectedBuildingUid(null);
    },
    [
      visitingCity,
      tiles,
      settings.creativeMode,
      unlockedParcels,
      activeTool,
      coins,
      food,
      level,
      buildings,
      showToast,
      grantXp,
      addFloatingText,
      advanceMissionProgress,
      collectBuilding,
    ]
  );

  // Building Inspector Actions
  const handleUpgradeBuilding = (uid: string) => {
    const b = buildings.find((x) => x.uid === uid);
    if (!b) return;
    const def = BUILDING_MAP[b.defId];
    if (!def || !def.upgradeable || b.level >= 5) return;

    const cost = getUpgradeCost(def, b.level);
    if (!settings.creativeMode && coins < cost) {
      soundFX.playError();
      return;
    }
    if (!settings.creativeMode) setCoins((c) => c - cost);

    setBuildings((prev) =>
      prev.map((x) => (x.uid === uid ? { ...x, level: x.level + 1 } : x))
    );
    soundFX.playUpgrade();
    grantXp(25 * b.level);
    advanceMissionProgress('upgrade', 1);
    setStats((s) => ({ ...s, totalUpgrades: s.totalUpgrades + 1 }));
    addFloatingText(b.x, b.y, `¡Nivel ${b.level + 1}!`, '#fde047');
  };

  const handleDemolishBuilding = (uid: string) => {
    const b = buildings.find((x) => x.uid === uid);
    if (!b) return;
    setTiles((prev) => {
      const copy = prev.map((r) => [...r]);
      for (let dy = 0; dy < b.size; dy++) {
        for (let dx = 0; dx < b.size; dx++) {
          copy[b.y + dy][b.x + dx] = {
            ...copy[b.y + dy][b.x + dx],
            buildingUid: null,
          };
        }
      }
      return copy;
    });
    setBuildings((prev) => prev.filter((x) => x.uid !== uid));
    setSelectedBuildingUid(null);
    soundFX.playBuild();
  };

  const handleRepairOrExtinguish = (uid: string) => {
    setBuildings((prev) =>
      prev.map((b) => (b.uid === uid ? { ...b, onFire: false, damaged: false } : b))
    );
    soundFX.playUpgrade();
    showToast('¡Emergencia controlada y edificio restaurado!');
  };

  // Claim Daily Mission & generate fresh replacement
  const handleClaimMission = (id: string) => {
    const m = missions.find((x) => x.id === id);
    if (!m || m.progress < m.target) return;

    soundFX.playLevelUp();
    if (!settings.creativeMode) {
      setCoins((c) => c + m.rewardCoins);
      setFood((f) => f + m.rewardFood);
    }
    grantXp(m.rewardXp);
    showToast(`Misión completada: +$${m.rewardCoins} y +${m.rewardXp} XP`);

    const pick = DAILY_MISSION_POOL[Math.floor(Math.random() * DAILY_MISSION_POOL.length)];
    const replacement: Mission = {
      ...pick,
      id: `${pick.id}_${Date.now()}`,
      progress: pick.type === 'population' ? metrics.population : 0,
      claimed: false,
    };
    setMissions((prev) => prev.map((x) => (x.id === id ? replacement : x)));
  };

  // Execute Export Contract
  const handleExecuteExport = (c: ExportContract) => {
    if (!settings.creativeMode && (food < c.costFood || goods < c.costGoods)) {
      soundFX.playError();
      return;
    }
    if (!settings.creativeMode) {
      setFood((f) => f - c.costFood);
      setGoods((g) => g - c.costGoods);
      setCoins((m) => m + c.rewardCoins);
    }
    grantXp(c.rewardXp);
    soundFX.playLevelUp();
    advanceMissionProgress('export', 1);
    setStats((s) => ({ ...s, totalExports: s.totalExports + 1 }));
    showToast(`Exportación enviada: +$${c.rewardCoins} · +${c.rewardXp} XP`);
    setExportsOpen(false);
  };

  const handleResetCity = () => {
    localStorage.removeItem(SAVE_KEY);
    const fresh = createFreshWorld();
    setTiles(fresh.tiles);
    setBuildings(fresh.buildings);
    setCoins(fresh.coins);
    setFood(fresh.food);
    setGoods(fresh.goods);
    setXp(fresh.xp);
    setLevel(fresh.level);
    setBornPopulation(fresh.bornPopulation);
    setUnlockedParcels(fresh.unlockedParcels);
    setUnlockedEventBuildings(fresh.unlockedEventBuildings);
    setMissions(fresh.missions);
    setEvents(fresh.events);
    setStats(fresh.stats);
    setTownName(fresh.townName);
    setNextWheelAt(fresh.nextWheelAt);
    setTutorialSeen(false);
    setNeighborGifts({});
    setVisitingCity(null);
    setDisasters([]);
    setSelectedBuildingUid(null);
    setActiveTool({ mode: 'select' });
    setSettingsOpen(false);
    const center = tileToWorld(21, 22);
    cameraRef.current.x = center.wx;
    cameraRef.current.y = center.wy;
    setTutorialOpen(true);
    showToast('Alba Ville reiniciada desde cero.');
  };

  const handleRenameTown = (name: string) => {
    const clean = name.trim().toUpperCase().slice(0, 14) || 'ALBA VILLE';
    setTownName(clean);
    soundFX.playUpgrade();
    showToast(`¡Nombre de tu ciudad actualizado a ${clean}!`);
  };

  const handleVisitNeighbor = (city: NeighborCityPreset) => {
    if (!visitingCity) {
      savedCameraRef.current = { ...cameraRef.current };
    }
    setSelectedBuildingUid(null);
    setActiveTool({ mode: 'select' });
    setNeighborsOpen(false);
    setVisitingCity(city);
    setVisitUnits([]);
    const focus = tileToWorld(city.focusTile.x, city.focusTile.y);
    cameraRef.current.x = focus.wx;
    cameraRef.current.y = focus.wy;
    cameraRef.current.zoom = city.id === 'bot_neo_alba' ? 0.65 : 0.82;
    soundFX.playCollect();
    showToast(`Visitando ${city.name} (${city.mayorBotName})`);
  };

  const handleExitVisit = () => {
    setVisitingCity(null);
    setVisitUnits([]);
    if (savedCameraRef.current) {
      cameraRef.current.x = savedCameraRef.current.x;
      cameraRef.current.y = savedCameraRef.current.y;
      cameraRef.current.zoom = savedCameraRef.current.zoom;
      savedCameraRef.current = null;
    }
    soundFX.playBuild();
  };

  const handleClaimNeighborGift = (city: NeighborCityPreset) => {
    const nextAt = neighborGifts[city.id] ?? 0;
    if (Date.now() < nextAt) return;
    if (!settings.creativeMode) {
      setCoins((c) => c + city.giftCoins);
      setFood((f) => f + city.giftFood);
    }
    grantXp(25);
    setNeighborGifts((prev) => ({ ...prev, [city.id]: Date.now() + 10 * 60 * 1000 }));
    soundFX.playLevelUp();
    showToast(`¡Regalo de ${city.name}! +$${city.giftCoins}, +${city.giftFood}🌾 y +25 XP`);
  };

  const handleSpinWin = (reward: WheelReward) => {
    if (!settings.creativeMode) {
      setNextWheelAt(Date.now() + 30 * 60 * 1000);
      setWheelNow(Date.now());
      if (reward.coins) setCoins((c) => c + reward.coins!);
      if (reward.food) setFood((f) => f + reward.food!);
      if (reward.goods) setGoods((g) => g + reward.goods!);
    }
    if (reward.xp) grantXp(reward.xp);

    if (reward.isSpecial) {
      soundFX.playLevelUp();
      const rareIds: BuildingId[] = ['ocean_aquarium', 'observatory', 'space_center'];
      const lockedRare = rareIds.find((id) => !unlockedEventBuildings.includes(id));
      if (lockedRare) {
        setUnlockedEventBuildings((prev) => [...prev, lockedRare]);
        showToast(
          `¡Premio Especial! +$${reward.coins} y desbloqueaste: ${BUILDING_MAP[lockedRare].name}`
        );
      } else {
        showToast(`¡Premio Especial! +$${reward.coins}, +${reward.food}🌾 y +${reward.xp} XP`);
      }
    } else {
      soundFX.playCollect();
      showToast(`¡Ruleta: ganaste ${reward.label}!`);
    }
  };

  const readyCount = buildings.filter((b) => b.readyToCollect && !b.onFire && !b.damaged).length;
  const missionBadgeCount = missions.filter((m) => m.progress >= m.target).length;
  const wheelReady = settings.creativeMode || wheelNow >= nextWheelAt;
  const neighborGiftReady = neighborCities.some((c) => wheelNow >= (neighborGifts[c.id] ?? 0));
  const selectedBuilding = buildings.find((b) => b.uid === selectedBuildingUid) || null;
  const visitGiftReady = visitingCity
    ? wheelNow >= (neighborGifts[visitingCity.id] ?? 0)
    : false;

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-950 select-none">
      {/* Full-Viewport Isometric World Canvas */}
      <GameCanvas
        phase={phase}
        tiles={visitingCity ? visitingCity.tiles : tiles}
        buildings={visitingCity ? visitingCity.buildings : buildings}
        unlockedParcels={visitingCity ? visitingCity.unlockedParcels : unlockedParcels}
        activeTool={visitingCity ? { mode: 'select' } : activeTool}
        selectedBuildingUid={visitingCity ? null : selectedBuildingUid}
        units={visitingCity ? visitUnits : units}
        disasters={visitingCity ? [] : disasters}
        floatingTexts={visitingCity ? [] : floatingTexts}
        creativeMode={visitingCity ? false : settings.creativeMode}
        cameraRef={cameraRef}
        onTileTap={handleTileTap}
      />

      {phase === 'TITLE' && (
        <TitleScreen
          hasSavedCity={!initial.fresh}
          savedPopulation={metrics.population}
          savedLevel={level}
          onStart={() => {
            soundFX.playCollect();
            const center = tileToWorld(21, 22);
            cameraRef.current.x = center.wx;
            cameraRef.current.y = center.wy;
            setPhase('PLAYING');
            if (!tutorialSeen) {
              setTutorialOpen(true);
              setTutorialSeen(true);
            }
          }}
          onStartTutorial={() => {
            soundFX.playCollect();
            const center = tileToWorld(21, 22);
            cameraRef.current.x = center.wx;
            cameraRef.current.y = center.wy;
            setPhase('PLAYING');
            setTutorialOpen(true);
            setTutorialSeen(true);
          }}
        />
      )}

      {phase === 'PLAYING' && (
        <>
          {visitingCity ? (
            <div className="fixed top-0 left-0 right-0 z-30 px-2 pt-2 sm:px-4 sm:pt-3 flex justify-center pointer-events-none">
              <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2.5 bg-slate-950/92 text-white rounded-2xl px-3.5 py-2 border border-sky-400/40 shadow-xl w-full max-w-2xl">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm leading-tight">
                      Visitando: {visitingCity.name}
                    </div>
                    <div className="text-[11px] text-slate-300 font-mono-num">
                      {visitingCity.mayorBotName} · {visitingCity.metrics.population.toLocaleString('es-ES')} hab. · Nv.{visitingCity.level}
                    </div>
                  </div>
                </div>

                {visitGiftReady && (
                  <button
                    onClick={() => handleClaimNeighborGift(visitingCity)}
                    className="min-h-[40px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Gift className="w-4 h-4" />
                    <span>Regalo (+${visitingCity.giftCoins})</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <TopHud
              level={level}
              xp={xp}
              coins={coins}
              food={food}
              goods={goods}
              metrics={metrics}
              complaints={complaints}
              disasters={disasters}
              creativeMode={settings.creativeMode}
              onOpenStatus={() => setStatusOpen(true)}
              onFocusDisaster={(d) => {
                const p = tileToWorld(d.x, d.y);
                cameraRef.current.x = p.wx;
                cameraRef.current.y = p.wy;
              }}
            />
          )}

          {/* Non-intrusive Toast feedback */}
          {toastMsg && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 bg-slate-950/92 text-white text-xs sm:text-sm font-medium px-4 py-2 rounded-2xl border border-white/15 shadow-xl max-w-[90vw] text-center pointer-events-none">
              {toastMsg}
            </div>
          )}

          {!visitingCity && (
            <BuildingInspector
              building={selectedBuilding}
              coins={coins}
              creativeMode={settings.creativeMode}
              onCollect={collectBuilding}
              onUpgrade={handleUpgradeBuilding}
              onMove={(uid) => {
                setSelectedBuildingUid(null);
                setActiveTool({ mode: 'move', buildingUid: uid });
              }}
              onDemolish={handleDemolishBuilding}
              onRepairOrExtinguish={handleRepairOrExtinguish}
              onClose={() => setSelectedBuildingUid(null)}
            />
          )}

          <BottomBar
            activeTool={activeTool}
            readyCount={readyCount}
            missionBadgeCount={missionBadgeCount}
            wheelReady={wheelReady}
            neighborGiftReady={neighborGiftReady}
            visitingCityName={visitingCity ? visitingCity.name : null}
            onExitVisit={handleExitVisit}
            onOpenNeighbors={() => setNeighborsOpen(true)}
            onOpenTutorial={() => setTutorialOpen(true)}
            onOpenBuild={() => {
              setSelectedBuildingUid(null);
              setBuildDrawerOpen(true);
            }}
            onToggleExpand={() => {
              setSelectedBuildingUid(null);
              setActiveTool((prev) =>
                prev.mode === 'expand' ? { mode: 'select' } : { mode: 'expand' }
              );
            }}
            onOpenMissions={() => setMissionsOpen(true)}
            onOpenWheel={() => setWheelOpen(true)}
            onOpenExports={() => setExportsOpen(true)}
            onCollectAll={collectAllReady}
            onOpenSettings={() => setSettingsOpen(true)}
            onCancelTool={() => setActiveTool({ mode: 'select' })}
            onZoomIn={() => {
              cameraRef.current.zoom = Math.min(2.1, cameraRef.current.zoom * 1.18);
            }}
            onZoomOut={() => {
              cameraRef.current.zoom = Math.max(0.45, cameraRef.current.zoom * 0.85);
            }}
          />

          <BuildDrawer
            open={buildDrawerOpen}
            playerLevel={level}
            coins={coins}
            food={food}
            buildings={buildings}
            unlockedEventBuildings={unlockedEventBuildings}
            creativeMode={settings.creativeMode}
            onSelectBuilding={(defId) => {
              setBuildDrawerOpen(false);
              setActiveTool({ mode: 'build', defId });
            }}
            onClose={() => setBuildDrawerOpen(false)}
          />

          <MissionsModal
            open={missionsOpen}
            missions={missions}
            events={events}
            onClaimMission={handleClaimMission}
            onClose={() => setMissionsOpen(false)}
          />

          <LuckyWheelModal
            open={wheelOpen}
            nextWheelAt={nextWheelAt}
            creativeMode={settings.creativeMode}
            onSpinWin={handleSpinWin}
            onClose={() => setWheelOpen(false)}
          />

          <CityStatusModal
            open={statusOpen}
            townName={townName}
            metrics={metrics}
            complaints={complaints}
            creativeMode={settings.creativeMode}
            onClose={() => setStatusOpen(false)}
          />

          <ExportModal
            open={exportsOpen}
            buildings={buildings}
            food={food}
            goods={goods}
            creativeMode={settings.creativeMode}
            onExecuteExport={handleExecuteExport}
            onClose={() => setExportsOpen(false)}
          />

          <NeighborCitiesModal
            open={neighborsOpen}
            neighbors={neighborCities}
            claimedGifts={neighborGifts}
            onVisitCity={handleVisitNeighbor}
            onClose={() => setNeighborsOpen(false)}
          />

          <TutorialModal
            open={tutorialOpen}
            onClose={() => {
              setTutorialOpen(false);
              setTutorialSeen(true);
            }}
            onOpenNeighbors={() => setNeighborsOpen(true)}
          />

          <SettingsModal
            open={settingsOpen}
            settings={settings}
            townName={townName}
            onRenameTown={handleRenameTown}
            onUpdateSettings={(patch) => {
              setSettings((s) => ({ ...s, ...patch }));
              if (patch.creativeMode !== undefined) {
                showToast(
                  patch.creativeMode
                    ? 'Modo Prueba / Creativo activado: ¡todo infinito y desbloqueado!'
                    : 'Modo Normal restaurado.'
                );
              }
            }}
            onTriggerDisaster={(t) => spawnDisaster(t)}
            onOpenTutorial={() => setTutorialOpen(true)}
            onResetCity={handleResetCity}
            onClose={() => setSettingsOpen(false)}
          />
        </>
      )}
    </div>
  );
}
