import {
  AvatarStyleId,
  AwakeningDef,
  BaseStats,
  BossDropTable,
  ClassDef,
  ClassId,
  DerivedStats,
  DevilFruitId,
  DiscipleClass,
  DiscipleEquipSlot,
  DiscipleSkillDef,
  DiscipleState,
  DiscipleStats,
  DiscipleTier,
  EnemyDef,
  EquipSlot,
  FruitDef,
  ItemInstance,
  MythicRecipeDef,
  NpcDef,
  PetDef,
  PetId,
  PlayerData,
  QuestDef,
  QuestState,
  RaceId,
  Rarity,
  ShipTier,
  SkillProgress,
  ZoneDef,
  ZoneId,
} from './types';

export const MAX_PLAYER_LEVEL = 120;
export const MAX_SKILL_LEVEL = 10;

export interface RaceMeta {
  id: RaceId;
  label: string;
  color: string;
  skin: string;
  skinSh: string;
  scaleMult: number;
  swimMult: number;
  hpMult: number;
}

export const RACE_META: Record<RaceId, RaceMeta> = {
  humano: {
    id: 'humano',
    label: 'Humano',
    color: '#cbd5e1',
    skin: '#eac19b',
    skinSh: '#c08e68',
    scaleMult: 1,
    swimMult: 0.72,
    hpMult: 1,
  },
  gyojin: {
    id: 'gyojin',
    label: 'Gyojin',
    color: '#38bdf8',
    skin: '#56b4d3',
    skinSh: '#1d7396',
    scaleMult: 1.06,
    swimMult: 1.35,
    hpMult: 1.15,
  },
  mink: {
    id: 'mink',
    label: 'Mink',
    color: '#fde047',
    skin: '#f1e5d1',
    skinSh: '#cbb594',
    scaleMult: 1,
    swimMult: 0.85,
    hpMult: 1.06,
  },
  skypiean: {
    id: 'skypiean',
    label: 'Skypiean',
    color: '#e0f2fe',
    skin: '#f3cfb3',
    skinSh: '#cf9e7c',
    scaleMult: 1,
    swimMult: 0.78,
    hpMult: 1.04,
  },
  gigante: {
    id: 'gigante',
    label: 'Gigante',
    color: '#fb923c',
    skin: '#e7be98',
    skinSh: '#b8855c',
    scaleMult: 1.4,
    swimMult: 0.92,
    hpMult: 1.35,
  },
  lunarian: {
    id: 'lunarian',
    label: 'Lunarian',
    color: '#f43f5e',
    skin: '#5b5350',
    skinSh: '#3a3432',
    scaleMult: 1.1,
    swimMult: 0.82,
    hpMult: 1.25,
  },
  cyborg: {
    id: 'cyborg',
    label: 'Cyborg',
    color: '#22d3ee',
    skin: '#cbd5e1',
    skinSh: '#64748b',
    scaleMult: 1.08,
    swimMult: 0.76,
    hpMult: 1.2,
  },
};

export function pickRaceForZone(zoneId: ZoneId, mode: 'island' | 'boat' | 'swimmer' = 'island'): RaceId {
  if (mode === 'swimmer') {
    const roll = Math.random();
    if (roll < 0.52) return 'gyojin';
    if (roll < 0.72) return 'mink';
    if (roll < 0.86) return 'humano';
    if (roll < 0.94) return 'skypiean';
    return 'lunarian';
  }
  const pools: Record<string, RaceId[]> = {
    isla_inicio: ['humano', 'humano', 'gyojin', 'mink', 'gigante'],
    orange_town: ['humano', 'humano', 'mink', 'cyborg', 'gyojin'],
    baratie: ['humano', 'gyojin', 'mink', 'cyborg', 'gigante'],
    alabasta: ['humano', 'mink', 'mink', 'gigante', 'cyborg', 'lunarian'],
    skypiea: ['skypiean', 'skypiean', 'skypiean', 'lunarian', 'mink'],
    marineford: ['humano', 'gigante', 'cyborg', 'lunarian', 'gyojin', 'skypiean'],
    mar_1: ['humano', 'gyojin', 'mink', 'skypiean'],
    mar_2: ['humano', 'gyojin', 'mink', 'cyborg', 'skypiean'],
    mar_3: ['gyojin', 'mink', 'cyborg', 'gigante', 'skypiean'],
    mar_4: ['gyojin', 'mink', 'skypiean', 'lunarian', 'cyborg'],
    mar_5: ['gyojin', 'gigante', 'lunarian', 'cyborg', 'mink'],
    mar_6: ['lunarian', 'gigante', 'cyborg', 'gyojin', 'skypiean', 'mink'],
  };
  const pool = pools[zoneId] || ['humano', 'gyojin', 'mink', 'skypiean', 'cyborg', 'gigante', 'lunarian'];
  return pool[Math.floor(Math.random() * pool.length)];
}

export const SKILL_REQ_LEVELS: Record<number, number> = {
  2: 5,
  3: 10,
  4: 17,
  5: 25,
  6: 34,
  7: 43,
  8: 52,
  9: 61,
  10: 70,
};

export function skillMasteryReq(level: number): number {
  return level * 100;
}

export function skillUpgradeCost(nextLevel: number): number {
  return nextLevel * 1500;
}

export function getSkillProgress(p: PlayerData, skillId: string): SkillProgress {
  return p.skills?.[skillId] || { level: 1, xp: 0 };
}

export function getSkillMultipliers(skillLevel: number): { dmgMult: number; sizeMult: number; cdMult: number; isMax: boolean } {
  const lvl = Math.max(1, Math.min(MAX_SKILL_LEVEL, skillLevel));
  return {
    dmgMult: 1 + (lvl - 1) * 0.15,
    sizeMult: 1 + (lvl - 1) * 0.05,
    cdMult: lvl >= MAX_SKILL_LEVEL ? 0.7 : Number((1 - (lvl - 1) * 0.03).toFixed(2)),
    isMax: lvl >= MAX_SKILL_LEVEL,
  };
}

export const WORLD_WIDTH = 35800;
export const SEA_Y = 540;
export const KNOCK_UP_STREAM_MIN_X = 24640;
export const KNOCK_UP_STREAM_MAX_X = 24960;
export const INV_MAX = 30;
export const SAVE_KEY_2D = 'gran_linea_2d_save_v1';

export const HAIR_COLORS = [
  '#1f2937',
  '#b91c1c',
  '#d97706',
  '#1d4ed8',
  '#15803d',
  '#7c3aed',
  '#f8fafc',
  '#ec4899',
];

export interface AvatarStyleDef {
  id: AvatarStyleId;
  name: string;
  desc: string;
  defaultHair: string;
  defaultClass: ClassId;
}

export const AVATAR_STYLES: AvatarStyleDef[] = [
  {
    id: 'sombrero_paja',
    name: 'Estilo Sombrero de Paja',
    desc: 'Pelo negro revuelto, cicatriz bajo el ojo, chaleco rojo y sombrero de paja.',
    defaultHair: '#1f2937',
    defaultClass: 'pugilista',
  },
  {
    id: 'cazador_espadas',
    name: 'Estilo Cazador de Piratas',
    desc: 'Pelo verde, bandana, abrigo largo y 3 katanas (1 en la boca al atacar).',
    defaultHair: '#15803d',
    defaultClass: 'espadachin',
  },
  {
    id: 'pierna_negra',
    name: 'Estilo Pierna Negra',
    desc: 'Flequillo rubio, ceja en espiral, traje negro y cigarrillo con humo.',
    defaultHair: '#eab308',
    defaultClass: 'cocinero',
  },
  {
    id: 'navegante_ladrona',
    name: 'Estilo Navegante',
    desc: 'Pelo naranja, tatuaje azul en el hombro y bastón Clima-Tact.',
    defaultHair: '#ea580c',
    defaultClass: 'navegante',
  },
  {
    id: 'tirador_valiente',
    name: 'Estilo Tirador Valiente',
    desc: 'Nariz larga icónica, gafas en la frente, tirachinas gigante y mochila.',
    defaultHair: '#1f2937',
    defaultClass: 'tirador',
  },
  {
    id: 'cirujano_muerte',
    name: 'Estilo Cirujano de la Muerte',
    desc: 'Gorro blanco con manchas, ojeras, perilla y nodachi al hombro.',
    defaultHair: '#111827',
    defaultClass: 'espadachin',
  },
];

export const RARITY_COLORS: Record<Rarity, string> = {
  comun: '#f8fafc',
  poco_comun: '#4ade80',
  raro: '#38bdf8',
  epico: '#c084fc',
  legendario: '#fbbf24',
  mitico: '#fb7185',
  tesoro_sagrado: '#fef08a',
};

export const RARITY_NAMES: Record<Rarity, string> = {
  comun: 'Común',
  poco_comun: 'Poco común',
  raro: 'Raro',
  epico: 'Épico',
  legendario: 'Legendario',
  mitico: 'Mítico',
  tesoro_sagrado: 'Tesoro Sagrado',
};

/** Tesoro Sagrado ahora se obtiene exclusivamente mediante la Forja Sagrada con los 8 materiales del Kraken Abisal. */
export const ARCHIVED_RARITIES: Rarity[] = [];
export const SACRED_TREASURE_OBTAINABLE = true;

export const SLOT_NAMES: Record<EquipSlot, string> = {
  arma: 'Arma',
  sombrero: 'Sombrero',
  abrigo: 'Abrigo',
  pantalon: 'Pantalón',
  botas: 'Botas',
  amuleto: 'Amuleto',
};

export const BOUNTY_RANKS = [
  { min: 0, title: 'Novato', bonusPct: 0, color: '#cbd5e1' },
  { min: 1500, title: 'Pirata Reconocido', bonusPct: 0.08, color: '#38bdf8' },
  { min: 6000, title: 'Supernova', bonusPct: 0.16, color: '#4ade80' },
  { min: 18000, title: 'Comandante', bonusPct: 0.28, color: '#c084fc' },
  { min: 45000, title: 'Emperador del Mar', bonusPct: 0.45, color: '#fbbf24' },
  { min: 15000000, title: 'Shichibukai', bonusPct: 0.65, color: '#f97316' },
  { min: 40000000, title: 'Yonko', bonusPct: 0.85, color: '#ef4444' },
  { min: 100000000, title: 'Rey de los Piratas', bonusPct: 1.15, color: '#fde047' },
];

export function getBountyRank(bounty: number) {
  let rank = BOUNTY_RANKS[0];
  for (const r of BOUNTY_RANKS) {
    if (bounty >= r.min) rank = r;
  }
  return rank;
}

export const SHIP_TIERS: Record<ShipTier, { name: string; speed: number; maxHp: number; cost: number; color: string; requiresPlan?: boolean }> = {
  1: { name: 'Bote de Madera', speed: 290, maxHp: 220, cost: 0, color: '#8b5a2b' },
  2: { name: 'Carabela', speed: 410, maxHp: 480, cost: 4500, color: '#b45309' },
  3: { name: 'Bergantín Pirata', speed: 540, maxHp: 850, cost: 14000, color: '#1e293b' },
  4: { name: 'Arca Maxim', speed: 740, maxHp: 1800, cost: 0, color: '#eab308', requiresPlan: true },
};

export const CLASSES: Record<ClassId, ClassDef> = {
  espadachin: {
    id: 'espadachin',
    name: 'Espadachín',
    desc: 'Espada · Daño equilibrado y gran velocidad.',
    color: '#1d4ed8',
    accent: '#93c5fd',
    weaponShape: 'espada',
    attackRange: 86,
    isRanged: false,
    baseStats: { fuerza: 11, agilidad: 11, vitalidad: 9, espiritu: 7 },
    skills: [
      { id: 'esp_u', key: 'U', name: 'Corte de Aire', desc: 'Onda cortante que viaja al frente.', mpCost: 12, cooldown: 3.5, damageMult: 1.9, range: 340, color: '#60a5fa', isProjectile: true, kind: 'fisico' },
      { id: 'esp_i', key: 'I', name: 'Tajo Relámpago', desc: 'Avanza rápido atravesando enemigos.', mpCost: 16, cooldown: 5, damageMult: 2.2, range: 170, color: '#38bdf8', dashX: 210, kind: 'fisico' },
      { id: 'esp_o', key: 'O', name: 'Tres Espadas', desc: 'Triple corte en área alrededor.', mpCost: 22, cooldown: 7, damageMult: 2.6, range: 145, color: '#93c5fd', isAoe: true, multiHit: 2, kind: 'fisico' },
      { id: 'esp_p', key: 'P', name: 'Cañón del Fénix', desc: 'Gran corte dorado devastador.', mpCost: 30, cooldown: 10, damageMult: 3.4, range: 430, color: '#fbbf24', isProjectile: true, isAoe: true, kind: 'magico' },
    ],
  },
  pugilista: {
    id: 'pugilista',
    name: 'Pugilista',
    desc: 'Puños · Alta vida, resistencia y golpes pesados.',
    color: '#b91c1c',
    accent: '#fca5a5',
    weaponShape: 'punos',
    attackRange: 68,
    isRanged: false,
    baseStats: { fuerza: 13, agilidad: 7, vitalidad: 13, espiritu: 5 },
    skills: [
      { id: 'pug_u', key: 'U', name: 'Gancho Férreo', desc: 'Puño brutal con gran retroceso.', mpCost: 10, cooldown: 3.2, damageMult: 2.0, range: 105, color: '#f87171', kind: 'fisico' },
      { id: 'pug_i', key: 'I', name: 'Embestida', desc: 'Carga frontal que derriba enemigos.', mpCost: 14, cooldown: 5.5, damageMult: 2.3, range: 160, color: '#ef4444', dashX: 190, kind: 'fisico' },
      { id: 'pug_o', key: 'O', name: 'Impacto Sísmico', desc: 'Golpea el suelo dañando en área.', mpCost: 22, cooldown: 7.5, damageMult: 2.7, range: 160, color: '#f97316', isAoe: true, kind: 'fisico' },
      { id: 'pug_p', key: 'P', name: 'Puño Titán', desc: 'Explosión física masiva.', mpCost: 30, cooldown: 10.5, damageMult: 3.6, range: 185, color: '#fbbf24', isAoe: true, kind: 'fisico' },
    ],
  },
  tirador: {
    id: 'tirador',
    name: 'Tirador',
    desc: 'Pistola/Rifle · Ataques certeros a distancia.',
    color: '#15803d',
    accent: '#86efac',
    weaponShape: 'pistola',
    attackRange: 410,
    isRanged: true,
    baseStats: { fuerza: 9, agilidad: 13, vitalidad: 8, espiritu: 8 },
    skills: [
      { id: 'tir_u', key: 'U', name: 'Bala Certera', desc: 'Proyectil veloz de gran daño.', mpCost: 10, cooldown: 2.8, damageMult: 1.95, range: 480, color: '#fde047', isProjectile: true, kind: 'fisico' },
      { id: 'tir_i', key: 'I', name: 'Lluvia de Balas', desc: 'Dispara ráfaga múltiple al frente.', mpCost: 18, cooldown: 5.5, damageMult: 1.45, range: 450, color: '#4ade80', isProjectile: true, multiHit: 3, kind: 'fisico' },
      { id: 'tir_o', key: 'O', name: 'Bala Explosiva', desc: 'Explota al impactar en área.', mpCost: 24, cooldown: 7.5, damageMult: 2.8, range: 430, color: '#f97316', isProjectile: true, isAoe: true, kind: 'magico' },
      { id: 'tir_p', key: 'P', name: 'Cañón Estrella', desc: 'Proyectil gigante de largo alcance.', mpCost: 32, cooldown: 11, damageMult: 3.7, range: 520, color: '#facc15', isProjectile: true, isAoe: true, kind: 'magico' },
    ],
  },
  cocinero: {
    id: 'cocinero',
    name: 'Cocinero',
    desc: 'Patadas con fuego · Crítico alto y agilidad.',
    color: '#d97706',
    accent: '#fde68a',
    weaponShape: 'pierna',
    attackRange: 78,
    isRanged: false,
    baseStats: { fuerza: 10, agilidad: 13, vitalidad: 8, espiritu: 7 },
    skills: [
      { id: 'coc_u', key: 'U', name: 'Patada Giratoria', desc: 'Golpe flameante en área corta.', mpCost: 11, cooldown: 3.2, damageMult: 1.9, range: 120, color: '#fb923c', isAoe: true, kind: 'fisico' },
      { id: 'coc_i', key: 'I', name: 'Receta Vital', desc: 'Cura 32% de tu vida máxima.', mpCost: 20, cooldown: 10, damageMult: 0, range: 0, color: '#4ade80', isHeal: true, kind: 'magico' },
      { id: 'coc_o', key: 'O', name: 'Salto Ígneo', desc: 'Atraviesa enemigos envuelto en fuego.', mpCost: 18, cooldown: 6, damageMult: 2.5, range: 170, color: '#f97316', dashX: 200, isAoe: true, kind: 'magico' },
      { id: 'coc_p', key: 'P', name: 'Pierna del Diablo', desc: 'Ráfaga ardiente de gran crítico.', mpCost: 28, cooldown: 10, damageMult: 3.5, range: 170, color: '#ef4444', isAoe: true, kind: 'magico' },
    ],
  },
  navegante: {
    id: 'navegante',
    name: 'Navegante',
    desc: 'Bastón climático · Daño mágico en área.',
    color: '#0e7490',
    accent: '#67e8f9',
    weaponShape: 'baston',
    attackRange: 340,
    isRanged: true,
    baseStats: { fuerza: 6, agilidad: 9, vitalidad: 8, espiritu: 15 },
    skills: [
      { id: 'nav_u', key: 'U', name: 'Rayo de Nube', desc: 'Descarga eléctrica mágica.', mpCost: 12, cooldown: 3.2, damageMult: 2.1, range: 430, color: '#38bdf8', isProjectile: true, kind: 'magico' },
      { id: 'nav_i', key: 'I', name: 'Espejismo', desc: 'Pulso de viento que empuja en área.', mpCost: 16, cooldown: 5.5, damageMult: 2.1, range: 185, color: '#a5f3fc', isAoe: true, kind: 'magico' },
      { id: 'nav_o', key: 'O', name: 'Lluvia Calma', desc: 'Recupera HP y golpea con vapor.', mpCost: 22, cooldown: 9.5, damageMult: 1.5, range: 160, color: '#2dd4bf', isHeal: true, isAoe: true, kind: 'magico' },
      { id: 'nav_p', key: 'P', name: 'Tempo Tormenta', desc: 'Huracán de relámpagos devastador.', mpCost: 34, cooldown: 11, damageMult: 3.8, range: 260, color: '#818cf8', isAoe: true, kind: 'magico' },
    ],
  },
};

export const FRUIT_ORDER: DevilFruitId[] = [
  'gomu',
  'bara',
  'ope',
  'gura',
  'mera',
  'hie',
  'goro',
  'magu',
  'ushi',
  'tori',
  'suna',
];

export const DEVIL_FRUITS: Record<DevilFruitId, FruitDef> = {
  gomu: {
    id: 'gomu',
    name: 'Gomu Gomu (Goma)',
    type: 'Paramecia',
    rarity: 'raro',
    passive: 'Inmunidad a ataques físicos a distancia (balas/flechas).',
    desc: 'Cuerpo elástico con brazos que se alargan y ráfagas de golpes.',
    color: '#9333ea',
    swirlColor: '#e9d5ff',
    auraColor: '#f472b6',
    stemShape: 'curl',
    awakeningName: 'Gear Second',
    bonusStats: { hpPct: 0.1, atkPct: 0.1, speedPct: 0.12, evasionPct: 0.08 },
    debuff: { kind: 'vulnerable', name: 'Aturdido', shortLabel: 'ATUR', color: '#f472b6', duration: 3.5, desc: '+15% daño recibido y retroceso al golpear.' },
    skills: [
      { id: 'df_gomu_k', key: 'K', name: 'Pistola de Goma', desc: 'Puñetazo estirable de largo alcance.', mpCost: 14, cooldown: 3.6, damageMult: 2.5, range: 360, color: '#f43f5e', isStretch: true, kind: 'fisico' },
      { id: 'df_gomu_l', key: 'L', name: 'Ametralladora Gomu', desc: 'Ráfaga brutal de golpes elásticos.', mpCost: 24, cooldown: 7.2, damageMult: 1.55, range: 260, color: '#ec4899', multiHit: 4, isAoe: true, kind: 'fisico' },
    ],
  },
  bara: {
    id: 'bara',
    name: 'Bara Bara (Separación)',
    type: 'Paramecia',
    rarity: 'comun',
    passive: 'Inmunidad a cortes y ataques de espada.',
    desc: 'Separa partes del cuerpo flotando con estela azul.',
    color: '#2563eb',
    swirlColor: '#93c5fd',
    auraColor: '#60a5fa',
    stemShape: 'leaf',
    awakeningName: 'Festival Infinito',
    bonusStats: { atkPct: 0.08, speedPct: 0.12, evasionPct: 0.1 },
    debuff: { kind: 'desgarre', name: 'Desgarre', shortLabel: 'SANG', color: '#60a5fa', duration: 4.0, desc: 'Sangrado continuo durante 4s.' },
    skills: [
      { id: 'df_bara_k', key: 'K', name: 'Festival Bara', desc: 'Torbellino de partes separadas en área.', mpCost: 13, cooldown: 3.8, damageMult: 2.25, range: 185, color: '#38bdf8', isAoe: true, isSeparate: true, kind: 'fisico' },
      { id: 'df_bara_l', key: 'L', name: 'Cañón Bara', desc: 'Lanza tu puño flotante con estela azul.', mpCost: 20, cooldown: 6.5, damageMult: 2.75, range: 430, color: '#60a5fa', isProjectile: true, isSeparate: true, kind: 'fisico' },
    ],
  },
  ope: {
    id: 'ope',
    name: 'Ope Ope (Operación)',
    type: 'Paramecia',
    rarity: 'legendario',
    passive: '+20% de probabilidad de crítico.',
    desc: 'Cúpula quirúrgica ROOM y cortes de energía verde.',
    color: '#e11d48',
    swirlColor: '#fda4af',
    auraColor: '#22d3ee',
    stemShape: 'curl',
    awakeningName: 'K-ROOM',
    bonusStats: { critPct: 0.2, critDmgPct: 0.22, mpPct: 0.15, magAtkPct: 0.12 },
    debuff: { kind: 'vulnerable', name: 'Cirugía Expuesta', shortLabel: 'CIRU', color: '#22d3ee', duration: 4.5, desc: '+25% daño recibido por cortes internos.' },
    skills: [
      { id: 'df_ope_k', key: 'K', name: 'ROOM', desc: 'Crea una cúpula cian que daña y frena enemigos.', mpCost: 20, cooldown: 5.5, damageMult: 2.7, range: 260, color: '#22d3ee', isAoe: true, isRoom: true, isFreeze: true, kind: 'magico' },
      { id: 'df_ope_l', key: 'L', name: 'Gamma Knife', desc: 'Estocada de energía verde devastadora.', mpCost: 30, cooldown: 8.5, damageMult: 4.1, range: 220, color: '#4ade80', dashX: 210, isAoe: true, kind: 'magico' },
    ],
  },
  gura: {
    id: 'gura',
    name: 'Gura Gura (Terremoto)',
    type: 'Paramecia',
    rarity: 'legendario',
    passive: 'Todos los ataques generan ondas de impacto en área.',
    desc: 'Esferas agrietadas que sacuden la pantalla entera.',
    color: '#e2e8f0',
    swirlColor: '#64748b',
    auraColor: '#f8fafc',
    stemShape: 'crown',
    awakeningName: 'Cataclismo',
    bonusStats: { atkPct: 0.18, hpPct: 0.15, critDmgPct: 0.15 },
    debuff: { kind: 'fractura', name: 'Fractura Sísmica', shortLabel: 'FRAC', color: '#e2e8f0', duration: 4.5, desc: 'Rompe 45% de la defensa enemiga.' },
    skills: [
      { id: 'df_gura_k', key: 'K', name: 'Puño Sísmico', desc: 'Grieta sísmica frontal con sacudida de cámara.', mpCost: 22, cooldown: 5.2, damageMult: 3.1, range: 250, color: '#f8fafc', isAoe: true, isQuake: true, kind: 'fisico' },
      { id: 'df_gura_l', key: 'L', name: 'Maremoto', desc: 'Invoca una gigantesca ola sísmica.', mpCost: 34, cooldown: 9.0, damageMult: 4.2, range: 520, color: '#7dd3fc', isProjectile: true, isAoe: true, isQuake: true, kind: 'magico' },
    ],
  },
  mera: {
    id: 'mera',
    name: 'Mera Mera (Fuego)',
    type: 'Logia',
    rarity: 'epico',
    passive: 'Intangibilidad Logia (esquiva golpes físicos sin Haki).',
    desc: 'Llamas vivientes naranja y amarillo ascendentes.',
    color: '#ea580c',
    swirlColor: '#fed7aa',
    auraColor: '#fb923c',
    stemShape: 'flame',
    awakeningName: 'Modo Elemental Completo',
    bonusStats: { magAtkPct: 0.18, critPct: 0.1, speedPct: 0.08 },
    debuff: { kind: 'quemadura', name: 'Quemadura', shortLabel: 'QUEM', color: '#fb923c', duration: 4.5, desc: 'Inflige daño ígneo continuo durante 4.5s.' },
    skills: [
      { id: 'df_mera_k', key: 'K', name: 'Puño de Fuego', desc: 'Enorme bola de fuego explosiva.', mpCost: 18, cooldown: 4.4, damageMult: 2.85, range: 470, color: '#f97316', isProjectile: true, isAoe: true, kind: 'magico' },
      { id: 'df_mera_l', key: 'L', name: 'Entei (Emperador Solar)', desc: 'Sol ígneo gigante en área.', mpCost: 30, cooldown: 8.2, damageMult: 3.9, range: 240, color: '#facc15', isAoe: true, kind: 'magico' },
    ],
  },
  hie: {
    id: 'hie',
    name: 'Hie Hie (Hielo)',
    type: 'Logia',
    rarity: 'epico',
    passive: 'Intangibilidad Logia (esquiva golpes físicos sin Haki).',
    desc: 'Aura celeste cristalina, copos de nieve y congelación.',
    color: '#0284c7',
    swirlColor: '#bae6fd',
    auraColor: '#67e8f9',
    stemShape: 'leaf',
    awakeningName: 'Era de Hielo',
    bonusStats: { defPct: 0.16, mpPct: 0.15, magAtkPct: 0.12 },
    debuff: { kind: 'congelado', name: 'Congelación', shortLabel: 'HIEL', color: '#67e8f9', duration: 2.2, desc: 'Congela al enemigo y ralentiza su ataque.' },
    skills: [
      { id: 'df_hie_k', key: 'K', name: 'Ice Time', desc: 'Congela enemigos cercanos por 2 segundos.', mpCost: 17, cooldown: 4.6, damageMult: 2.6, range: 240, color: '#38bdf8', isAoe: true, isFreeze: true, kind: 'magico' },
      { id: 'df_hie_l', key: 'L', name: 'Faisán Azul', desc: 'Proyectil glaciar gigante que congela.', mpCost: 28, cooldown: 8.0, damageMult: 3.6, range: 520, color: '#a5f3fc', isProjectile: true, isAoe: true, isFreeze: true, kind: 'magico' },
    ],
  },
  goro: {
    id: 'goro',
    name: 'Goro Goro (Rayo)',
    type: 'Logia',
    rarity: 'legendario',
    passive: 'Intangibilidad Logia (esquiva golpes físicos sin Haki).',
    desc: 'Rayos amarillos y azules zigzagueantes rodeando el cuerpo.',
    color: '#facc15',
    swirlColor: '#0284c7',
    auraColor: '#fde047',
    stemShape: 'crown',
    awakeningName: 'Amaru 200M Voltios',
    bonusStats: { magAtkPct: 0.22, speedPct: 0.18, critPct: 0.12 },
    debuff: { kind: 'electrocutado', name: 'Electrocutado', shortLabel: 'RAYO', color: '#fde047', duration: 1.2, desc: 'Parálisis eléctrica breve con chispas.' },
    skills: [
      { id: 'df_goro_k', key: 'K', name: 'El Thor', desc: 'Descarga eléctrica fulminante de largo alcance.', mpCost: 20, cooldown: 4.5, damageMult: 3.15, range: 500, color: '#fde047', isProjectile: true, isAoe: true, kind: 'magico' },
      { id: 'df_goro_l', key: 'L', name: 'Raigo', desc: 'Esfera eléctrica apocalíptica en área.', mpCost: 34, cooldown: 9.0, damageMult: 4.35, range: 270, color: '#38bdf8', isAoe: true, isQuake: true, kind: 'magico' },
    ],
  },
  magu: {
    id: 'magu',
    name: 'Magu Magu (Magma)',
    type: 'Logia',
    rarity: 'legendario',
    passive: 'Intangibilidad Logia (esquiva golpes físicos sin Haki).',
    desc: 'Gotas de lava roja oscura y humo negro volcánico.',
    color: '#7f1d1d',
    swirlColor: '#f97316',
    auraColor: '#dc2626',
    stemShape: 'flame',
    awakeningName: 'Infierno Volcánico',
    bonusStats: { magAtkPct: 0.24, defPct: 0.15, critDmgPct: 0.15 },
    debuff: { kind: 'quemadura', name: 'Incineración', shortLabel: 'LAVA', color: '#ef4444', duration: 5.0, desc: 'Fuerte quemadura de magma continuo.' },
    skills: [
      { id: 'df_magu_k', key: 'K', name: 'Perro de Magma', desc: 'Onda de magma ardiente destructiva.', mpCost: 22, cooldown: 4.8, damageMult: 3.35, range: 470, color: '#ef4444', isProjectile: true, isAoe: true, kind: 'magico' },
      { id: 'df_magu_l', key: 'L', name: 'Lluvia de Meteoros', desc: 'Meteoritos de lava caen sobre los enemigos.', mpCost: 36, cooldown: 9.2, damageMult: 4.45, range: 300, color: '#f97316', isAoe: true, isMeteors: true, isQuake: true, kind: 'magico' },
    ],
  },
  ushi: {
    id: 'ushi',
    name: 'Ushi Ushi: Jirafa',
    type: 'Zoan',
    rarity: 'raro',
    passive: '+25% de Vitalidad (HP Máximo).',
    desc: 'Orejas, garras y aura roja salvaje de bestia.',
    color: '#ca8a04',
    swirlColor: '#fef08a',
    auraColor: '#ef4444',
    stemShape: 'leaf',
    awakeningName: 'Bestia Despertada',
    bonusStats: { hpPct: 0.25, defPct: 0.16, atkPct: 0.12 },
    debuff: { kind: 'desgarre', name: 'Hemorragia', shortLabel: 'SANG', color: '#ef4444', duration: 4.0, desc: 'Desgarro salvaje con daño continuo.' },
    skills: [
      { id: 'df_ushi_k', key: 'K', name: 'Forma Híbrida', desc: 'Impacto bestial que sacude y golpea fuerte.', mpCost: 15, cooldown: 4.2, damageMult: 2.65, range: 170, color: '#f59e0b', isAoe: true, kind: 'fisico' },
      { id: 'df_ushi_l', key: 'L', name: 'Garra Feroz', desc: 'Salto salvaje atravesando enemigos.', mpCost: 24, cooldown: 7.0, damageMult: 3.25, range: 210, color: '#ef4444', dashX: 240, isAoe: true, kind: 'fisico' },
    ],
  },
  tori: {
    id: 'tori',
    name: 'Tori Tori: Fénix',
    type: 'Zoan Mítica',
    rarity: 'legendario',
    passive: 'Transformación en Fénix al usar K/L, vuelo libre y regeneración azul.',
    desc: 'Transfórmate en un Fénix azul-dorado alado en pleno vuelo como Marco.',
    color: '#06b6d4',
    swirlColor: '#fde047',
    auraColor: '#22d3ee',
    stemShape: 'crown',
    awakeningName: 'Renacimiento Fénix',
    bonusStats: { hpPct: 0.18, magAtkPct: 0.14, speedPct: 0.15, evasionPct: 0.12, hpRegenFlat: 8 },
    debuff: { kind: 'quemadura', name: 'Llama Azul', shortLabel: 'FÉNIX', color: '#22d3ee', duration: 4.5, desc: 'Quema enemigos con fuego cian y cura al usuario.' },
    skills: [
      { id: 'df_tori_k', key: 'K', name: 'Llamas Azules', desc: 'Cura 32% HP, extiende Forma Fénix y quema en área.', mpCost: 22, cooldown: 6.5, damageMult: 2.6, range: 210, color: '#22d3ee', isHeal: true, isAoe: true, kind: 'magico' },
      { id: 'df_tori_l', key: 'L', name: 'Vuelo del Fénix', desc: 'Transforma tu cuerpo en Fénix durante 10s con vuelo y aura ígnea.', mpCost: 30, cooldown: 8.2, damageMult: 3.9, range: 260, color: '#38bdf8', dashX: 280, isAoe: true, kind: 'magico' },
    ],
  },
  suna: {
    id: 'suna',
    name: 'Suna Suna (Arena)',
    type: 'Logia',
    rarity: 'epico',
    passive: 'Intangibilidad Logia (esquiva golpes físicos sin Haki).',
    desc: 'Remolinos dorados y cuchillas cortantes de arena.',
    color: '#d97706',
    swirlColor: '#fef3c7',
    auraColor: '#f59e0b',
    stemShape: 'curl',
    awakeningName: 'Sequía Total',
    bonusStats: { magAtkPct: 0.16, evasionPct: 0.14, mpPct: 0.1 },
    debuff: { kind: 'ceguera', name: 'Tormenta de Arena', shortLabel: 'AREN', color: '#f59e0b', duration: 4.5, desc: 'Reduce 30% el daño enemigo y frena su paso.' },
    skills: [
      { id: 'df_suna_k', key: 'K', name: 'Desert Spada', desc: 'Onda cortante de arena a ras de suelo.', mpCost: 19, cooldown: 4.2, damageMult: 3.0, range: 520, color: '#f59e0b', isProjectile: true, isAoe: true, kind: 'magico' },
      { id: 'df_suna_l', key: 'L', name: 'Sables', desc: 'Tornado masivo de arena que arrasa en área.', mpCost: 30, cooldown: 7.8, damageMult: 3.85, range: 250, color: '#fde68a', isAoe: true, isQuake: true, kind: 'magico' },
    ],
  },
};

export function formatFruitBonusStats(fruitId: DevilFruitId): string[] {
  const b = DEVIL_FRUITS[fruitId]?.bonusStats;
  if (!b) return [];
  const tags: string[] = [];
  if (b.hpPct) tags.push(`+${Math.round(b.hpPct * 100)}% HP`);
  if (b.mpPct) tags.push(`+${Math.round(b.mpPct * 100)}% MP`);
  if (b.atkPct) tags.push(`+${Math.round(b.atkPct * 100)}% ATK Fís.`);
  if (b.magAtkPct) tags.push(`+${Math.round(b.magAtkPct * 100)}% ATK Mág.`);
  if (b.defPct) tags.push(`+${Math.round(b.defPct * 100)}% DEF`);
  if (b.critPct) tags.push(`+${Math.round(b.critPct * 100)}% Crít.`);
  if (b.critDmgPct) tags.push(`+${Math.round(b.critDmgPct * 100)}% Daño Crít.`);
  if (b.speedPct) tags.push(`+${Math.round(b.speedPct * 100)}% Vel.`);
  if (b.evasionPct) tags.push(`+${Math.round(b.evasionPct * 100)}% Evasión`);
  if (b.hpRegenFlat) tags.push(`+${b.hpRegenFlat} HP/s`);
  return tags;
}

export const AWAKENING_REQ_LEVEL = 80;
export const AWAKENING_REQ_BERRIES = 500000;

export const AWAKENINGS: Record<DevilFruitId, AwakeningDef> = {
  gomu: {
    fruitId: 'gomu',
    tag: 'Gear 5',
    skillUpgradeDesc: 'Puños gigantes (x3 tamaño) con rayos negros de Haki del Rey y +45% daño.',
    zName: 'Dios del Sol Nika (20s)',
    zDesc: 'Cabello y ropa blancos brillantes, vuelo libre y suelo convertido en goma rebotante.',
    zDuration: 20,
    zCooldown: 35,
    visualDesc: 'Cabello blanco ondulado, nube blanca en el cuello y rayos morados/negros.',
    accentColor: '#f8fafc',
  },
  ope: {
    fruitId: 'ope',
    tag: 'K-Room',
    skillUpgradeDesc: 'El domo ROOM cubre toda la pantalla sin drenar MP y +45% daño.',
    zName: 'Puncture Wille',
    zDesc: 'Espada gigante que atraviesa todo el mapa causando daño masivo inbloqueable.',
    zDuration: 0,
    zCooldown: 28,
    visualDesc: 'Aura azul eléctrica intensa y espada alargada hasta el borde de la pantalla.',
    accentColor: '#38bdf8',
  },
  gura: {
    fruitId: 'gura',
    tag: 'Cataclismo',
    skillUpgradeDesc: 'Grietas sísmicas en toda la pantalla que atraen enemigos y +45% daño.',
    zName: 'Inclinación del Mundo',
    zDesc: 'Inclina la pantalla 15° y golpea con un terremoto masivo a todos los enemigos visibles.',
    zDuration: 2.6,
    zCooldown: 30,
    visualDesc: 'Dos esferas sísmicas brillantes permanentes en ambas manos.',
    accentColor: '#f8fafc',
  },
  mera: {
    fruitId: 'mera',
    tag: 'Sol Azul',
    skillUpgradeDesc: 'Fuego azul/blanco con el doble de velocidad, quemadura intensa y +45% daño.',
    zName: 'Enkai: Prominencia',
    zDesc: 'Invoca una estrella de fuego azul que incinera a los enemigos cercanos durante 8s.',
    zDuration: 8,
    zCooldown: 30,
    visualDesc: 'Sprite envuelto en fuego azul intenso con chispas blancas.',
    accentColor: '#60a5fa',
  },
  hie: {
    fruitId: 'hie',
    tag: 'Edad de Hielo',
    skillUpgradeDesc: 'Congela durante 4 segundos completos, reduce defensa enemiga a 0 y +45% daño.',
    zName: 'Ice Age',
    zDesc: 'Congela el suelo y el mar visible por 10s, permitiendo caminar sobre el océano.',
    zDuration: 10,
    zCooldown: 32,
    visualDesc: 'Cuerpo cristalizado en hielo brillante y ventisca constante.',
    accentColor: '#67e8f9',
  },
  goro: {
    fruitId: 'goro',
    tag: 'Amaru',
    skillUpgradeDesc: 'Rayos el doble de rápidos que paralizan 1.5s con cada impacto y +45% daño.',
    zName: '200M Voltios: Amaru (20s)',
    zDesc: 'El sprite crece x1.5 como un gigante de rayo dorado/azul con tambores eléctricos.',
    zDuration: 20,
    zCooldown: 36,
    visualDesc: 'Gigante luminoso deidad del trueno con tambores eléctricos.',
    accentColor: '#fde047',
  },
  magu: {
    fruitId: 'magu',
    tag: 'Infierno',
    skillUpgradeDesc: 'Los charcos de magma duran 10s, explotan al desaparecer y +45% daño.',
    zName: 'Juicio Volcánico',
    zDesc: 'Hace erupcionar volcanes de lava debajo de cada enemigo visible en pantalla.',
    zDuration: 0,
    zCooldown: 28,
    visualDesc: 'Brazos de magma incandescente y humo volcánico denso.',
    accentColor: '#ef4444',
  },
  tori: {
    fruitId: 'tori',
    tag: 'Llama Eterna',
    skillUpgradeDesc: 'Curación duplicada que también cura a los aliados IA cercanos y +45% daño.',
    zName: 'Renacimiento',
    zDesc: 'Al morir con energía de despertar, revives automáticamente con 60% HP en fuego azul.',
    zDuration: 0,
    zCooldown: 45,
    visualDesc: 'Alas gigantes de fénix con estela de plumas azules y doradas.',
    accentColor: '#22d3ee',
  },
  bara: {
    fruitId: 'bara',
    tag: 'Sobrecarga',
    skillUpgradeDesc: '+60% área de impacto, cooldowns a la mitad y +45% daño.',
    zName: 'Sobrecarga de Fruta (20s)',
    zDesc: 'Duplica la velocidad de ataque y otorga superarmadura (inmunidad a retroceso).',
    zDuration: 20,
    zCooldown: 32,
    visualDesc: 'Aura dorada pulsante con partículas elementales.',
    accentColor: '#fbbf24',
  },
  ushi: {
    fruitId: 'ushi',
    tag: 'Sobrecarga',
    skillUpgradeDesc: '+60% área de impacto, cooldowns a la mitad y +45% daño.',
    zName: 'Sobrecarga de Fruta (20s)',
    zDesc: 'Duplica la velocidad de ataque y otorga superarmadura (inmunidad a retroceso).',
    zDuration: 20,
    zCooldown: 32,
    visualDesc: 'Aura dorada pulsante con partículas elementales.',
    accentColor: '#fbbf24',
  },
  suna: {
    fruitId: 'suna',
    tag: 'Sobrecarga',
    skillUpgradeDesc: '+60% área de impacto, cooldowns a la mitad y +45% daño.',
    zName: 'Sobrecarga de Fruta (20s)',
    zDesc: 'Duplica la velocidad de ataque y otorga superarmadura (inmunidad a retroceso).',
    zDuration: 20,
    zCooldown: 32,
    visualDesc: 'Aura dorada pulsante con partículas elementales.',
    accentColor: '#fbbf24',
  },
};

export function pickRandomDevilFruitTemplate(highTierBias = false): string {
  const pool: DevilFruitId[] = highTierBias
    ? ['ope', 'gura', 'goro', 'magu', 'tori', 'mera', 'hie', 'ushi', 'gomu']
    : ['bara', 'gomu', 'ushi', 'mera', 'hie', 'ope', 'gura', 'goro', 'magu', 'tori'];
  return `fruta_${pool[Math.floor(Math.random() * pool.length)]}`;
}

const SAFE_W = 1480;
const COMBAT_W = 2800;
export const SEA_W = 4800;
export const SEA_MUELLE_LEFT_END = 245;
export const SEA_MUELLE_RIGHT_START = SEA_W - 245;

export const ZONES: ZoneDef[] = [
  // === 1. VILLA MOLINO (Segura ↔ Combate) ===
  {
    id: 'puerto_molino',
    name: 'Villa Molino · Puerto',
    levelRange: 'Zona Segura',
    isSafeZone: true,
    minLevel: 1,
    minPower: 0,
    lore: 'Puerto pacífico protegido por el viejo molino de viento. Aquí encontrarás misiones, tienda naval, herrería y el tablón de cazarrecompensas antes de adentrarte en el Bosque Pirata.',
    theme: 'villa',
    startX: 0,
    endX: SAFE_W,
    groundY: 500,
    dockX: 120,
    skyTop: '#38bdf8',
    skyBottom: '#bae6fd',
    groundColor: '#4d9b44',
    npcs: ['npc_alcalde', 'npc_tablon_1', 'npc_herrero_1', 'npc_tienda_1', 'npc_vegapunk_test', 'npc_astillero_1'],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [
      { x: 420, y: 390, w: 220, h: 20, style: 'madera' },
      { x: 820, y: 390, w: 220, h: 20, style: 'madera' },
    ],
    portals: [
      {
        id: 'p_molino_to_bosque',
        x: SAFE_W - 95,
        y: 500,
        radius: 56,
        targetZoneId: 'isla_inicio',
        targetSpawnX: 250,
        label: 'Bosque Pirata',
        minLevel: 1,
        color: '#4ade80',
        side: 'right',
      },
    ],
  },
  {
    id: 'isla_inicio',
    name: 'Bosque Pirata',
    levelRange: 'Nv. 1-10',
    isSafeZone: false,
    minLevel: 1,
    minPower: 0,
    lore: 'Sendero boscoso a las afueras de Villa Molino tomado por los Bandidos de la Montaña. Al fondo del claro aguarda el arrogante Jefe Higuma.',
    theme: 'villa',
    startX: 0,
    endX: COMBAT_W,
    groundY: 500,
    dockX: COMBAT_W - 145,
    skyTop: '#2ea5e3',
    skyBottom: '#a5e1fa',
    groundColor: '#3f8a39',
    npcs: [],
    enemies: ['bandido_montana', 'boss_higuma'],
    enemyIds: ['bandido_montana'],
    bossId: 'boss_higuma',
    chestXs: [340, 720, 1100, 1480, 1860, 2220, 2500],
    platforms: [
      { x: 380, y: 405, w: 200, h: 20, style: 'madera' },
      { x: 760, y: 335, w: 190, h: 20, style: 'tierra' },
      { x: 1140, y: 405, w: 220, h: 20, style: 'madera' },
      { x: 1560, y: 335, w: 200, h: 20, style: 'tierra' },
      { x: 1980, y: 400, w: 210, h: 20, style: 'madera' },
      { x: 2340, y: 340, w: 180, h: 20, style: 'tierra' },
    ],
    portals: [
      {
        id: 'p_bosque_to_molino',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'puerto_molino',
        targetSpawnX: SAFE_W - 250,
        label: 'Villa Molino · Puerto',
        minLevel: 1,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_bosque_to_shell',
        x: COMBAT_W - 95,
        y: 500,
        radius: 58,
        targetZoneId: 'mar_1',
        targetSpawnX: 150,
        label: 'Muelle · Mar del Este',
        minLevel: 1,
        color: '#38bdf8',
        side: 'right',
      },
    ],
  },

  // === MAR 1: VILLA MOLINO → CIUDAD SHELL ===
  {
    id: 'mar_1',
    name: 'Mar del Este · Molino → Shell',
    levelRange: 'Alta Mar',
    isSafeZone: false,
    isSeaZone: true,
    minLevel: 1,
    minPower: 0,
    lore: 'Travesía marítima desde el muelle de Bosque Pirata hasta Base Shell. Controla tu barco con [E] o combate desde la cubierta.',
    theme: 'mar',
    startX: 0,
    endX: SEA_W,
    groundY: SEA_Y,
    dockX: 140,
    skyTop: '#0284c7',
    skyBottom: '#bae6fd',
    groundColor: '#0369a1',
    npcs: [],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [],
    portals: [
      { id: 'p_mar1_back', x: 88, y: SEA_Y - 14, radius: 54, targetZoneId: 'isla_inicio', targetSpawnX: COMBAT_W - 240, label: 'Bosque Pirata', minLevel: 1, color: '#4ade80', side: 'left' },
      { id: 'p_mar1_next', x: SEA_W - 88, y: SEA_Y - 14, radius: 56, targetZoneId: 'ciudad_shell_puerto', targetSpawnX: 250, label: 'Base Shell · Pueblo', minLevel: 10, color: '#60a5fa', side: 'right' },
    ],
  },

  // === 2. CIUDAD SHELL (Segura ↔ Combate) ===
  {
    id: 'ciudad_shell_puerto',
    name: 'Base Shell · Pueblo',
    levelRange: 'Zona Segura',
    isSafeZone: true,
    minLevel: 10,
    minPower: 0,
    lore: 'Pueblo costero bajo la mirada de la 153.ª División. Koby y el Herrero Naval te preparan antes de asaltar la Fortaleza Shell.',
    theme: 'marina',
    startX: 0,
    endX: SAFE_W,
    groundY: 500,
    dockX: 120,
    skyTop: '#2563eb',
    skyBottom: '#93c5fd',
    groundColor: '#94a3b8',
    npcs: ['npc_astillero_2', 'npc_mis_2', 'npc_tablon_2', 'npc_herrero_2'],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [
      { x: 460, y: 390, w: 220, h: 20, style: 'piedra' },
      { x: 860, y: 390, w: 220, h: 20, style: 'piedra' },
    ],
    portals: [
      {
        id: 'p_shellp_to_bosque',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'mar_1',
        targetSpawnX: SEA_W - 210,
        label: 'Mar del Este · Barco',
        minLevel: 1,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_shellp_to_shell',
        x: SAFE_W - 95,
        y: 500,
        radius: 56,
        targetZoneId: 'ciudad_shell',
        targetSpawnX: 250,
        label: 'Fortaleza Shell',
        minLevel: 10,
        color: '#3b82f6',
        side: 'right',
      },
    ],
  },
  {
    id: 'ciudad_shell',
    name: 'Fortaleza Shell',
    levelRange: 'Nv. 10-20',
    isSafeZone: false,
    minLevel: 10,
    minPower: 1400,
    lore: 'Patio militar dominado por el tiránico Capitán Mano de Hacha Morgan. Abre paso entre los soldados rasos hasta su estatua.',
    theme: 'marina',
    startX: 0,
    endX: COMBAT_W,
    groundY: 500,
    dockX: COMBAT_W - 145,
    skyTop: '#1d4ed8',
    skyBottom: '#7db4fb',
    groundColor: '#8191a6',
    npcs: [],
    enemies: ['soldado_raso', 'boss_morgan'],
    enemyIds: ['soldado_raso'],
    bossId: 'boss_morgan',
    chestXs: [340, 720, 1100, 1480, 1860, 2220, 2500],
    platforms: [
      { x: 400, y: 400, w: 210, h: 20, style: 'piedra' },
      { x: 820, y: 325, w: 210, h: 20, style: 'piedra' },
      { x: 1240, y: 395, w: 220, h: 20, style: 'piedra' },
      { x: 1680, y: 330, w: 210, h: 20, style: 'piedra' },
      { x: 2100, y: 395, w: 210, h: 20, style: 'piedra' },
    ],
    portals: [
      {
        id: 'p_shell_to_shellp',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'ciudad_shell_puerto',
        targetSpawnX: SAFE_W - 250,
        label: 'Base Shell · Pueblo',
        minLevel: 10,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_shell_to_payasop',
        x: COMBAT_W - 95,
        y: 500,
        radius: 58,
        targetZoneId: 'mar_2',
        targetSpawnX: 150,
        label: 'Muelle · Mar de la Marina',
        minLevel: 10,
        color: '#38bdf8',
        side: 'right',
      },
    ],
  },

  // === MAR 2: CIUDAD SHELL → VILLA PAYASO ===
  {
    id: 'mar_2',
    name: 'Mar de la Marina · Shell → Payaso',
    levelRange: 'Alta Mar',
    isSafeZone: false,
    isSeaZone: true,
    minLevel: 10,
    minPower: 0,
    lore: 'Aguas custodiadas entre Fortaleza Shell y Villa Payaso. Cuidado con los barcos piratas y el Rey Marino.',
    theme: 'mar',
    startX: 0,
    endX: SEA_W,
    groundY: SEA_Y,
    dockX: 140,
    skyTop: '#0369a1',
    skyBottom: '#93c5fd',
    groundColor: '#0369a1',
    npcs: [],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [],
    portals: [
      { id: 'p_mar2_back', x: 88, y: SEA_Y - 14, radius: 54, targetZoneId: 'ciudad_shell', targetSpawnX: COMBAT_W - 240, label: 'Fortaleza Shell', minLevel: 10, color: '#60a5fa', side: 'left' },
      { id: 'p_mar2_next', x: SEA_W - 88, y: SEA_Y - 14, radius: 56, targetZoneId: 'villa_payaso_puerto', targetSpawnX: 250, label: 'Villa Payaso · Puerto', minLevel: 20, color: '#c084fc', side: 'right' },
    ],
  },

  // === 3. VILLA PAYASO (Segura ↔ Combate) ===
  {
    id: 'villa_payaso_puerto',
    name: 'Villa Payaso · Puerto',
    levelRange: 'Zona Segura',
    isSafeZone: true,
    minLevel: 20,
    minPower: 0,
    lore: 'Refugio del alcalde Boodle y del legendario Maestro Ray, quien enseña el poder del Haki (Nv.25) lejos de los cañones de Buggy.',
    theme: 'payaso',
    startX: 0,
    endX: SAFE_W,
    groundY: 500,
    dockX: 120,
    skyTop: '#9333ea',
    skyBottom: '#f5d0fe',
    groundColor: '#b45309',
    npcs: ['npc_astillero_3', 'npc_mis_3', 'npc_ray', 'npc_tienda_3'],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [
      { x: 460, y: 390, w: 220, h: 20, style: 'lona' },
      { x: 860, y: 390, w: 220, h: 20, style: 'madera' },
    ],
    portals: [
      {
        id: 'p_payasop_to_shell',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'mar_2',
        targetSpawnX: SEA_W - 210,
        label: 'Mar de la Marina · Barco',
        minLevel: 10,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_payasop_to_payaso',
        x: SAFE_W - 95,
        y: 500,
        radius: 56,
        targetZoneId: 'villa_payaso',
        targetSpawnX: 250,
        label: 'Circo de Buggy',
        minLevel: 20,
        color: '#e879f9',
        side: 'right',
      },
    ],
  },
  {
    id: 'villa_payaso',
    name: 'Circo de Buggy',
    levelRange: 'Nv. 20-30',
    isSafeZone: false,
    minLevel: 20,
    minPower: 2800,
    lore: 'Carpa ocupada por los piratas acróbatas del Payaso Buggy. Su fruta Bara Bara lo hace inmune a cortes sin Haki.',
    theme: 'payaso',
    startX: 0,
    endX: COMBAT_W,
    groundY: 500,
    dockX: COMBAT_W - 145,
    skyTop: '#7e22ce',
    skyBottom: '#e9d5ff',
    groundColor: '#9c4508',
    npcs: [],
    enemies: ['pirata_acrobata', 'boss_buggy'],
    enemyIds: ['pirata_acrobata'],
    bossId: 'boss_buggy',
    chestXs: [340, 720, 1100, 1480, 1860, 2220, 2500],
    platforms: [
      { x: 420, y: 395, w: 210, h: 20, style: 'lona' },
      { x: 840, y: 320, w: 210, h: 20, style: 'lona' },
      { x: 1280, y: 395, w: 220, h: 20, style: 'madera' },
      { x: 1720, y: 325, w: 210, h: 20, style: 'lona' },
      { x: 2140, y: 395, w: 210, h: 20, style: 'madera' },
    ],
    portals: [
      {
        id: 'p_payaso_to_payasop',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'villa_payaso_puerto',
        targetSpawnX: SAFE_W - 250,
        label: 'Villa Payaso · Puerto',
        minLevel: 20,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_payaso_to_baratiep',
        x: COMBAT_W - 95,
        y: 500,
        radius: 58,
        targetZoneId: 'mar_3',
        targetSpawnX: 150,
        label: 'Muelle · Estrecho Payaso',
        minLevel: 20,
        color: '#38bdf8',
        side: 'right',
      },
    ],
  },

  // === MAR 3: VILLA PAYASO → BARATIE ===
  {
    id: 'mar_3',
    name: 'Estrecho Payaso · Payaso → Baratie',
    levelRange: 'Alta Mar',
    isSafeZone: false,
    isSeaZone: true,
    minLevel: 20,
    minPower: 0,
    lore: 'Paso turbulento hacia el restaurante flotante Baratie. No caigas al agua si comes una Fruta del Diablo.',
    theme: 'mar',
    startX: 0,
    endX: SEA_W,
    groundY: SEA_Y,
    dockX: 140,
    skyTop: '#4c1d95',
    skyBottom: '#bae6fd',
    groundColor: '#0369a1',
    npcs: [],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [],
    portals: [
      { id: 'p_mar3_back', x: 88, y: SEA_Y - 14, radius: 54, targetZoneId: 'villa_payaso', targetSpawnX: COMBAT_W - 240, label: 'Circo de Buggy', minLevel: 20, color: '#c084fc', side: 'left' },
      { id: 'p_mar3_next', x: SEA_W - 88, y: SEA_Y - 14, radius: 56, targetZoneId: 'baratie_puerto', targetSpawnX: 250, label: 'Baratie · Salón', minLevel: 30, color: '#fb923c', side: 'right' },
    ],
  },

  // === 4. BARATIE (Segura ↔ Combate) ===
  {
    id: 'baratie_puerto',
    name: 'Baratie · Salón',
    levelRange: 'Zona Segura',
    isSafeZone: true,
    minLevel: 30,
    minPower: 0,
    lore: 'Interior cálido del restaurante flotante del Chef Zeff. Repara tu equipo en la fragua antes de salir a la cubierta asediada.',
    theme: 'baratie',
    startX: 0,
    endX: SAFE_W,
    groundY: 500,
    dockX: 120,
    skyTop: '#ea580c',
    skyBottom: '#fde68a',
    groundColor: '#7c5332',
    npcs: ['npc_astillero_4', 'npc_mis_4', 'npc_herrero_4'],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [
      { x: 460, y: 390, w: 220, h: 20, style: 'barco' },
      { x: 860, y: 390, w: 220, h: 20, style: 'barco' },
    ],
    portals: [
      {
        id: 'p_baratiep_to_payaso',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'mar_3',
        targetSpawnX: SEA_W - 210,
        label: 'Estrecho Payaso · Barco',
        minLevel: 20,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_baratiep_to_baratie',
        x: SAFE_W - 95,
        y: 500,
        radius: 56,
        targetZoneId: 'baratie',
        targetSpawnX: 250,
        label: 'Cubierta Baratie',
        minLevel: 30,
        color: '#f59e0b',
        side: 'right',
      },
    ],
  },
  {
    id: 'baratie',
    name: 'Cubierta Baratie',
    levelRange: 'Nv. 30-45',
    isSafeZone: false,
    minLevel: 30,
    minPower: 4600,
    lore: 'La cubierta exterior del Baratie bajo el asedio de la armada blindada de Don Krieg.',
    theme: 'baratie',
    startX: 0,
    endX: COMBAT_W,
    groundY: 500,
    dockX: COMBAT_W - 145,
    skyTop: '#c2410c',
    skyBottom: '#fcd34d',
    groundColor: '#6d4729',
    npcs: [],
    enemies: ['pirata_krieg', 'boss_krieg'],
    enemyIds: ['pirata_krieg'],
    bossId: 'boss_krieg',
    chestXs: [340, 720, 1100, 1480, 1860, 2220, 2500],
    platforms: [
      { x: 400, y: 395, w: 220, h: 20, style: 'barco' },
      { x: 840, y: 325, w: 210, h: 20, style: 'barco' },
      { x: 1280, y: 395, w: 220, h: 20, style: 'barco' },
      { x: 1720, y: 320, w: 210, h: 20, style: 'barco' },
      { x: 2140, y: 395, w: 220, h: 20, style: 'barco' },
    ],
    portals: [
      {
        id: 'p_baratie_to_baratiep',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'baratie_puerto',
        targetSpawnX: SAFE_W - 250,
        label: 'Baratie · Salón',
        minLevel: 30,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_baratie_to_alabastap',
        x: COMBAT_W - 95,
        y: 500,
        radius: 58,
        targetZoneId: 'mar_4',
        targetSpawnX: 150,
        label: 'Muelle · Ruta del Desierto',
        minLevel: 30,
        color: '#38bdf8',
        side: 'right',
      },
    ],
  },

  // === MAR 4: BARATIE → ALABASTA ===
  {
    id: 'mar_4',
    name: 'Ruta del Desierto · Baratie → Alabasta',
    levelRange: 'Alta Mar',
    isSafeZone: false,
    isSeaZone: true,
    minLevel: 30,
    minPower: 0,
    lore: 'Entrada al Grand Line rumbo a las costas doradas de Alabasta. Usa tu barco y cañones contra los corsarios.',
    theme: 'mar',
    startX: 0,
    endX: SEA_W,
    groundY: SEA_Y,
    dockX: 140,
    skyTop: '#c2410c',
    skyBottom: '#7dd3fc',
    groundColor: '#0369a1',
    npcs: [],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [],
    portals: [
      { id: 'p_mar4_back', x: 88, y: SEA_Y - 14, radius: 54, targetZoneId: 'baratie', targetSpawnX: COMBAT_W - 240, label: 'Cubierta Baratie', minLevel: 30, color: '#fb923c', side: 'left' },
      { id: 'p_mar4_next', x: SEA_W - 88, y: SEA_Y - 14, radius: 56, targetZoneId: 'alabasta_puerto', targetSpawnX: 250, label: 'Alabasta · Oasis', minLevel: 45, color: '#fbbf24', side: 'right' },
    ],
  },

  // === 5. ALABASTA (Segura ↔ Combate) ===
  {
    id: 'alabasta_puerto',
    name: 'Alabasta · Oasis',
    levelRange: 'Zona Segura',
    isSafeZone: true,
    minLevel: 45,
    minPower: 0,
    lore: 'Oasis real resguardado por la Princesa Vivi y el Herrero Real. Descansa aquí antes de internarte en las tormentas del desierto.',
    theme: 'alabasta',
    startX: 0,
    endX: SAFE_W,
    groundY: 500,
    dockX: 120,
    skyTop: '#d97706',
    skyBottom: '#fef3c7',
    groundColor: '#e7b55c',
    npcs: ['npc_astillero_5', 'npc_mis_5', 'npc_herrero_5'],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [
      { x: 460, y: 390, w: 220, h: 20, style: 'arena' },
      { x: 860, y: 390, w: 220, h: 20, style: 'arena' },
    ],
    portals: [
      {
        id: 'p_alabastap_to_baratie',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'mar_4',
        targetSpawnX: SEA_W - 210,
        label: 'Ruta del Desierto · Barco',
        minLevel: 30,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_alabastap_to_alabasta',
        x: SAFE_W - 95,
        y: 500,
        radius: 56,
        targetZoneId: 'alabasta',
        targetSpawnX: 250,
        label: 'Desierto Alabasta',
        minLevel: 45,
        color: '#f59e0b',
        side: 'right',
      },
    ],
  },
  {
    id: 'alabasta',
    name: 'Desierto Alabasta',
    levelRange: 'Nv. 45-65',
    isSafeZone: false,
    minLevel: 45,
    minPower: 7200,
    lore: 'Dunas interminables azotadas por Baroque Works, Kung-Fu Dugongs y el temible Shichibukai Sir Crocodile (Logia de Arena).',
    theme: 'alabasta',
    startX: 0,
    endX: COMBAT_W,
    groundY: 500,
    dockX: COMBAT_W - 145,
    skyTop: '#b45309',
    skyBottom: '#fde68a',
    groundColor: '#d9a44b',
    npcs: [],
    enemies: ['baroque_agent', 'kung_fu_dugong', 'boss_crocodile'],
    enemyIds: ['baroque_agent', 'kung_fu_dugong'],
    bossId: 'boss_crocodile',
    chestXs: [340, 720, 1100, 1480, 1860, 2220, 2500],
    platforms: [
      { x: 420, y: 400, w: 210, h: 20, style: 'arena' },
      { x: 860, y: 330, w: 220, h: 20, style: 'arena' },
      { x: 1320, y: 400, w: 220, h: 20, style: 'arena' },
      { x: 1780, y: 325, w: 220, h: 20, style: 'arena' },
      { x: 2200, y: 400, w: 220, h: 20, style: 'arena' },
    ],
    portals: [
      {
        id: 'p_alabasta_to_alabastap',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'alabasta_puerto',
        targetSpawnX: SAFE_W - 250,
        label: 'Alabasta · Oasis',
        minLevel: 45,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_alabasta_to_skypieap',
        x: COMBAT_W - 95,
        y: 500,
        radius: 58,
        targetZoneId: 'mar_5',
        targetSpawnX: 150,
        label: 'Muelle · Corriente Ascendente',
        minLevel: 45,
        color: '#38bdf8',
        side: 'right',
      },
    ],
  },

  // === MAR 5: ALABASTA → SKYPIEA ===
  {
    id: 'mar_5',
    name: 'Corriente Ascendente · Alabasta → Skypiea',
    levelRange: 'Alta Mar',
    isSafeZone: false,
    isSeaZone: true,
    minLevel: 45,
    minPower: 0,
    lore: 'Mar salvaje previo a la corriente Knock Up Stream hacia Skypiea. Bestias marinas patrullan estas aguas.',
    theme: 'mar',
    startX: 0,
    endX: SEA_W,
    groundY: SEA_Y,
    dockX: 140,
    skyTop: '#0369a1',
    skyBottom: '#fde68a',
    groundColor: '#0369a1',
    npcs: [],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [],
    portals: [
      { id: 'p_mar5_back', x: 88, y: SEA_Y - 14, radius: 54, targetZoneId: 'alabasta', targetSpawnX: COMBAT_W - 240, label: 'Desierto Alabasta', minLevel: 45, color: '#fbbf24', side: 'left' },
      { id: 'p_mar5_next', x: SEA_W - 88, y: SEA_Y - 14, radius: 56, targetZoneId: 'skypiea_puerto', targetSpawnX: 250, label: 'Skypiea · Puerto Nube', minLevel: 65, color: '#7dd3fc', side: 'right' },
    ],
  },

  // === 6. SKYPIEA (Segura ↔ Combate) ===
  {
    id: 'skypiea_puerto',
    name: 'Skypiea · Puerto Nube',
    levelRange: 'Zona Segura',
    isSafeZone: true,
    minLevel: 65,
    minPower: 0,
    lore: 'Muelle celestial de nubes blancas atendido por Conis. Abastécete antes de enfrentar los rayos del Dios Enel.',
    theme: 'skypiea',
    startX: 0,
    endX: SAFE_W,
    groundY: 460,
    dockX: 120,
    skyTop: '#0369a1',
    skyBottom: '#7dd3fc',
    groundColor: '#f1f5f9',
    npcs: ['npc_astillero_6', 'npc_mis_6', 'npc_tienda_6'],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [
      { x: 460, y: 350, w: 220, h: 22, style: 'nube' },
      { x: 860, y: 350, w: 220, h: 22, style: 'nube' },
    ],
    portals: [
      {
        id: 'p_skypieap_to_alabasta',
        x: 95,
        y: 460,
        radius: 56,
        targetZoneId: 'mar_5',
        targetSpawnX: SEA_W - 210,
        label: 'Corriente Ascendente · Barco',
        minLevel: 45,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_skypieap_to_skypiea',
        x: SAFE_W - 95,
        y: 460,
        radius: 56,
        targetZoneId: 'skypiea',
        targetSpawnX: 250,
        label: 'Ruinas de Skypiea',
        minLevel: 65,
        color: '#38bdf8',
        side: 'right',
      },
    ],
  },
  {
    id: 'skypiea',
    name: 'Ruinas de Skypiea',
    levelRange: 'Nv. 65-85',
    isSafeZone: false,
    minLevel: 65,
    minPower: 10800,
    lore: 'Upper Yard flotante custodiado por Guerreros Shandia, Sacerdotes del Cielo y Dios Enel con su Logia Goro Goro.',
    theme: 'skypiea',
    startX: 0,
    endX: COMBAT_W,
    groundY: 460,
    dockX: COMBAT_W - 145,
    skyTop: '#0284c7',
    skyBottom: '#bae6fd',
    groundColor: '#e2e8f0',
    npcs: [],
    enemies: ['guerrero_shandia', 'sacerdote_cielo', 'boss_enel'],
    enemyIds: ['guerrero_shandia', 'sacerdote_cielo'],
    bossId: 'boss_enel',
    chestXs: [340, 720, 1100, 1480, 1860, 2220, 2500],
    platforms: [
      { x: 420, y: 355, w: 220, h: 22, style: 'nube' },
      { x: 860, y: 275, w: 220, h: 22, style: 'nube' },
      { x: 1320, y: 350, w: 230, h: 22, style: 'nube' },
      { x: 1780, y: 270, w: 220, h: 22, style: 'nube' },
      { x: 2200, y: 350, w: 220, h: 22, style: 'nube' },
    ],
    portals: [
      {
        id: 'p_skypiea_to_skypieap',
        x: 95,
        y: 460,
        radius: 56,
        targetZoneId: 'skypiea_puerto',
        targetSpawnX: SAFE_W - 250,
        label: 'Skypiea · Puerto Nube',
        minLevel: 65,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_skypiea_to_mfp',
        x: COMBAT_W - 95,
        y: 460,
        radius: 58,
        targetZoneId: 'mar_6',
        targetSpawnX: 150,
        label: 'Muelle · Mar de Justicia',
        minLevel: 65,
        color: '#38bdf8',
        side: 'right',
      },
    ],
  },

  // === MAR 6: SKYPIEA → MARINEFORD ===
  {
    id: 'mar_6',
    name: 'Mar de Justicia · Skypiea → Marineford',
    levelRange: 'Alta Mar',
    isSafeZone: false,
    isSeaZone: true,
    minLevel: 65,
    minPower: 0,
    lore: 'Última travesía naval antes del cuartel de Marineford. Sólo los piratas más fuertes dominan estas olas.',
    theme: 'mar',
    startX: 0,
    endX: SEA_W,
    groundY: SEA_Y,
    dockX: 140,
    skyTop: '#0f172a',
    skyBottom: '#60a5fa',
    groundColor: '#0369a1',
    npcs: [],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [],
    portals: [
      { id: 'p_mar6_back', x: 88, y: SEA_Y - 14, radius: 54, targetZoneId: 'skypiea', targetSpawnX: COMBAT_W - 240, label: 'Ruinas de Skypiea', minLevel: 65, color: '#7dd3fc', side: 'left' },
      { id: 'p_mar6_next', x: SEA_W - 88, y: SEA_Y - 14, radius: 56, targetZoneId: 'marineford_puerto', targetSpawnX: 250, label: 'Marineford · Muelle Aliado', minLevel: 85, color: '#f87171', side: 'right' },
    ],
  },

  // === 7. MARINEFORD (Segura ↔ Combate) ===
  {
    id: 'marineford_puerto',
    name: 'Marineford · Muelle Aliado',
    levelRange: 'Zona Segura',
    isSafeZone: true,
    minLevel: 85,
    minPower: 0,
    lore: 'Cuartel de mando aliado antes de cruzar hacia la plaza principal. En la plataforma elevada se oculta el laboratorio del Sabio Vegapunk.',
    theme: 'marineford',
    startX: 0,
    endX: SAFE_W,
    groundY: 500,
    dockX: 120,
    skyTop: '#1e3a8a',
    skyBottom: '#93c5fd',
    groundColor: '#cbd5e1',
    npcs: ['npc_astillero_7', 'npc_mis_7', 'npc_herrero_7', 'npc_ace_raid', 'npc_vegapunk_mf'],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [
      { x: 560, y: 390, w: 220, h: 20, style: 'hielo' },
      { x: 860, y: 295, w: 240, h: 20, style: 'nube' },
    ],
    portals: [
      {
        id: 'p_mfp_to_skypiea',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'mar_6',
        targetSpawnX: SEA_W - 210,
        label: 'Mar de Justicia · Barco',
        minLevel: 65,
        color: '#38bdf8',
        side: 'left',
      },
      {
        id: 'p_mfp_to_mf',
        x: SAFE_W - 95,
        y: 500,
        radius: 56,
        targetZoneId: 'marineford',
        targetSpawnX: 250,
        label: 'Plaza de Marineford',
        minLevel: 85,
        color: '#ef4444',
        side: 'right',
      },
    ],
  },
  {
    id: 'marineford',
    name: 'Plaza de Marineford',
    levelRange: 'Nv. 85-100+',
    isSafeZone: false,
    minLevel: 85,
    minPower: 15500,
    lore: 'El campo de batalla definitivo. Vicealmirantes, Pacifistas PX y el implacable Almirante Akainu defienden la fortaleza.',
    theme: 'marineford',
    startX: 0,
    endX: COMBAT_W,
    groundY: 500,
    dockX: 100,
    skyTop: '#172554',
    skyBottom: '#60a5fa',
    groundColor: '#b8c4d4',
    npcs: [],
    enemies: ['vicealmirante', 'pacifista', 'boss_akainu'],
    enemyIds: ['vicealmirante', 'pacifista'],
    bossId: 'boss_akainu',
    chestXs: [340, 720, 1100, 1480, 1860, 2220, 2500],
    platforms: [
      { x: 420, y: 390, w: 220, h: 22, style: 'hielo' },
      { x: 860, y: 320, w: 220, h: 22, style: 'hielo' },
      { x: 1320, y: 390, w: 230, h: 22, style: 'piedra' },
      { x: 1780, y: 320, w: 230, h: 22, style: 'hielo' },
      { x: 2200, y: 390, w: 220, h: 22, style: 'piedra' },
    ],
    portals: [
      {
        id: 'p_mf_to_mfp',
        x: 95,
        y: 500,
        radius: 56,
        targetZoneId: 'marineford_puerto',
        targetSpawnX: SAFE_W - 250,
        label: 'Marineford · Muelle Aliado',
        minLevel: 85,
        color: '#38bdf8',
        side: 'left',
      },
    ],
  },
  {
    id: 'raid_marineford',
    name: 'Arena de Raid · Marineford',
    levelRange: 'Raid Oleadas (Nv. 85+)',
    isSafeZone: false,
    isRaidZone: true,
    minLevel: 85,
    minPower: 14000,
    lore: 'Una zona de guerra aislada custodiada por Ace. Derrota oleadas de élite para obtener materiales de forja Mítica.',
    theme: 'marineford',
    startX: 0,
    endX: 1680,
    groundY: 500,
    dockX: 120,
    skyTop: '#450a0a',
    skyBottom: '#f97316',
    groundColor: '#94a3b8',
    npcs: [],
    enemies: [],
    enemyIds: [],
    bossId: '',
    chestXs: [],
    platforms: [
      { x: 320, y: 385, w: 220, h: 20, style: 'hielo' },
      { x: 730, y: 315, w: 240, h: 20, style: 'piedra' },
      { x: 1150, y: 385, w: 220, h: 20, style: 'hielo' },
    ],
    portals: [
      {
        id: 'p_raid_to_mfp',
        x: 92,
        y: 500,
        radius: 56,
        targetZoneId: 'marineford_puerto',
        targetSpawnX: 1080,
        label: 'Salir · Marineford Puerto',
        minLevel: 1,
        color: '#fb923c',
        side: 'left',
      },
    ],
  },
];

export const ZONE_MAP: Record<ZoneId, ZoneDef> = ZONES.reduce(
  (acc, z) => {
    acc[z.id] = z;
    return acc;
  },
  {} as Record<ZoneId, ZoneDef>,
);
// Legacy alias so old saves pointing to 'mar_abierto' load cleanly into 'mar_1'
ZONE_MAP.mar_abierto = ZONE_MAP.mar_1;

export const SAFE_ZONES: ZoneDef[] = ZONES.filter((z) => z.isSafeZone);
export const SEA_ZONES: ZoneDef[] = ZONES.filter((z) => Boolean(z.isSeaZone));
export const COMBAT_ZONES: ZoneDef[] = ZONES.filter((z) => !z.isSafeZone && !z.isSeaZone && !z.isRaidZone);

export function isSeaZoneId(zoneId: ZoneId | string): boolean {
  return zoneId === 'mar_abierto' || Boolean(ZONE_MAP[zoneId as ZoneId]?.isSeaZone);
}

/**
 * Ordered list of the 7 main story islands. Unlocking island N (and the sea route
 * leading to it) requires completing all story quests of island N-1 — never level.
 */
export const ISLAND_PROGRESSION: {
  id: string;
  label: string;
  safeZoneId: ZoneId;
  combatZoneId: ZoneId;
  nextSeaZoneId?: ZoneId;
  reqPrevCombatZoneId?: ZoneId;
}[] = [
  { id: 'molino', label: 'Villa Molino', safeZoneId: 'puerto_molino', combatZoneId: 'isla_inicio', nextSeaZoneId: 'mar_1' },
  { id: 'shell', label: 'Ciudad Shell', safeZoneId: 'ciudad_shell_puerto', combatZoneId: 'ciudad_shell', nextSeaZoneId: 'mar_2', reqPrevCombatZoneId: 'isla_inicio' },
  { id: 'payaso', label: 'Villa Payaso', safeZoneId: 'villa_payaso_puerto', combatZoneId: 'villa_payaso', nextSeaZoneId: 'mar_3', reqPrevCombatZoneId: 'ciudad_shell' },
  { id: 'baratie', label: 'Baratie', safeZoneId: 'baratie_puerto', combatZoneId: 'baratie', nextSeaZoneId: 'mar_4', reqPrevCombatZoneId: 'villa_payaso' },
  { id: 'alabasta', label: 'Alabasta', safeZoneId: 'alabasta_puerto', combatZoneId: 'alabasta', nextSeaZoneId: 'mar_5', reqPrevCombatZoneId: 'baratie' },
  { id: 'skypiea', label: 'Skypiea', safeZoneId: 'skypiea_puerto', combatZoneId: 'skypiea', nextSeaZoneId: 'mar_6', reqPrevCombatZoneId: 'alabasta' },
  { id: 'marineford', label: 'Marineford', safeZoneId: 'marineford_puerto', combatZoneId: 'marineford', reqPrevCombatZoneId: 'skypiea' },
];

export const ZONE_PREV_ISLAND_REQ: Partial<Record<ZoneId, ZoneId>> = {
  mar_1: 'isla_inicio',
  mar_abierto: 'isla_inicio',
  ciudad_shell_puerto: 'isla_inicio',
  ciudad_shell: 'isla_inicio',
  mar_2: 'ciudad_shell',
  villa_payaso_puerto: 'ciudad_shell',
  villa_payaso: 'ciudad_shell',
  mar_3: 'villa_payaso',
  baratie_puerto: 'villa_payaso',
  baratie: 'villa_payaso',
  mar_4: 'baratie',
  alabasta_puerto: 'baratie',
  alabasta: 'baratie',
  mar_5: 'alabasta',
  skypiea_puerto: 'alabasta',
  skypiea: 'alabasta',
  mar_6: 'skypiea',
  marineford_puerto: 'skypiea',
  marineford: 'skypiea',
  raid_marineford: 'skypiea',
};

export function getIslandQuestProgress(
  player: PlayerData,
  combatZoneId: ZoneId,
): {
  total: number;
  done: number;
  claimed: number;
  readyToClaim: number;
  allClaimed: boolean;
  firstPendingTitle: string | null;
} {
  const zQuests = QUESTS.filter((q) => q.zoneId === combatZoneId && !q.isDaily);
  let done = 0;
  let claimed = 0;
  let readyToClaim = 0;
  let firstPendingTitle: string | null = null;
  for (const q of zQuests) {
    const st = player.questStates?.[q.id];
    if (st?.claimed) {
      claimed += 1;
      done += 1;
    } else if (st?.done) {
      done += 1;
      readyToClaim += 1;
      if (!firstPendingTitle) firstPendingTitle = q.title;
    } else if (!firstPendingTitle) {
      firstPendingTitle = q.title;
    }
  }
  return {
    total: zQuests.length,
    done,
    claimed,
    readyToClaim,
    allClaimed: zQuests.length === 0 || claimed >= zQuests.length,
    firstPendingTitle,
  };
}

export function getZoneUnlockStatus(
  player: PlayerData,
  zoneId: ZoneId,
): {
  unlocked: boolean;
  reqIslandId: ZoneId | null;
  reqIslandName: string;
  claimed: number;
  total: number;
  readyToClaim: number;
  message: string;
} {
  const resolved: ZoneId = zoneId === 'mar_abierto' ? 'mar_1' : zoneId;
  const reqId = ZONE_PREV_ISLAND_REQ[resolved] || null;
  if (!reqId) {
    return {
      unlocked: true,
      reqIslandId: null,
      reqIslandName: '',
      claimed: 0,
      total: 0,
      readyToClaim: 0,
      message: 'Isla abierta',
    };
  }
  const prog = getIslandQuestProgress(player, reqId);
  const meta = ISLAND_PROGRESSION.find((i) => i.combatZoneId === reqId);
  const reqName = meta ? meta.label : ZONE_MAP[reqId]?.name || reqId;
  if (prog.allClaimed) {
    return {
      unlocked: true,
      reqIslandId: reqId,
      reqIslandName: reqName,
      claimed: prog.claimed,
      total: prog.total,
      readyToClaim: 0,
      message: 'Desbloqueada',
    };
  }
  const msg =
    prog.readyToClaim > 0 && prog.done >= prog.total
      ? `¡Entrega la misión lista en ${reqName}! (${prog.claimed}/${prog.total})`
      : `Completa las misiones de ${reqName} (${prog.claimed}/${prog.total})`;
  return {
    unlocked: false,
    reqIslandId: reqId,
    reqIslandName: reqName,
    claimed: prog.claimed,
    total: prog.total,
    readyToClaim: prog.readyToClaim,
    message: msg,
  };
}

const SAFE_PAIR: Record<ZoneId, ZoneId> = {
  puerto_molino: 'puerto_molino',
  isla_inicio: 'puerto_molino',
  mar_1: 'puerto_molino',
  ciudad_shell_puerto: 'ciudad_shell_puerto',
  ciudad_shell: 'ciudad_shell_puerto',
  mar_2: 'ciudad_shell_puerto',
  villa_payaso_puerto: 'villa_payaso_puerto',
  villa_payaso: 'villa_payaso_puerto',
  mar_3: 'villa_payaso_puerto',
  baratie_puerto: 'baratie_puerto',
  baratie: 'baratie_puerto',
  mar_4: 'baratie_puerto',
  alabasta_puerto: 'alabasta_puerto',
  alabasta: 'alabasta_puerto',
  mar_5: 'alabasta_puerto',
  skypiea_puerto: 'skypiea_puerto',
  skypiea: 'skypiea_puerto',
  mar_6: 'skypiea_puerto',
  marineford_puerto: 'marineford_puerto',
  marineford: 'marineford_puerto',
  raid_marineford: 'marineford_puerto',
  mar_abierto: 'puerto_molino',
};

const COMBAT_PAIR: Record<ZoneId, ZoneId> = {
  puerto_molino: 'isla_inicio',
  isla_inicio: 'isla_inicio',
  mar_1: 'mar_1',
  ciudad_shell_puerto: 'ciudad_shell',
  ciudad_shell: 'ciudad_shell',
  mar_2: 'mar_2',
  villa_payaso_puerto: 'villa_payaso',
  villa_payaso: 'villa_payaso',
  mar_3: 'mar_3',
  baratie_puerto: 'baratie',
  baratie: 'baratie',
  mar_4: 'mar_4',
  alabasta_puerto: 'alabasta',
  alabasta: 'alabasta',
  mar_5: 'mar_5',
  skypiea_puerto: 'skypiea',
  skypiea: 'skypiea',
  mar_6: 'mar_6',
  marineford_puerto: 'marineford',
  marineford: 'marineford',
  raid_marineford: 'marineford',
  mar_abierto: 'mar_1',
};

export function getSafeZoneFor(zoneId: ZoneId): ZoneId {
  return SAFE_PAIR[zoneId] || 'puerto_molino';
}

export function getPairedCombatZone(zoneId: ZoneId): ZoneId {
  return COMBAT_PAIR[zoneId] || 'isla_inicio';
}

// NPCs strictly live ONLY inside Safe Zones (isSafeZone: true)
export const NPCS: NpcDef[] = [
  // Villa Molino · Puerto
  { id: 'npc_alcalde', name: 'Alcalde Woop', title: 'Misiones', role: 'misiones', zoneId: 'puerto_molino', x: 300, y: 500, color: '#0f766e', accent: '#fde047', hairColor: '#cbd5e1', dialog: '¡Higuma y sus bandidos acechan el Bosque Pirata al este!' },
  { id: 'npc_tablon_1', name: 'Tablón', title: 'Cazarrecompensas', role: 'tablon', zoneId: 'puerto_molino', x: 460, y: 500, color: '#78350f', accent: '#fbbf24', hairColor: '#78350f', dialog: 'Contratos diarios contra enemigos élite.' },
  { id: 'npc_herrero_1', name: 'Herrero Kuro', title: 'Herrero +1..+15', role: 'herrero', zoneId: 'puerto_molino', x: 630, y: 500, color: '#7c2d12', accent: '#fb923c', hairColor: '#1f2937', dialog: 'Mejora tu arma hasta +15. Usa Polvo Protector tras +5.' },
  { id: 'npc_tienda_1', name: 'Mercader Makino', title: 'Tienda Naval', role: 'tienda', zoneId: 'puerto_molino', x: 800, y: 500, color: '#be123c', accent: '#fef08a', hairColor: '#15803d', dialog: 'Pociones, armas de tu clase y piedras de mejora.' },
  { id: 'npc_vegapunk_test', name: 'Sabio Vegapunk', title: 'Despertar (Nv.80)', role: 'vegapunk', zoneId: 'puerto_molino', x: 960, y: 500, color: '#f8fafc', accent: '#38bdf8', hairColor: '#f8fafc', dialog: '¡Despierta el poder oculto de tu Fruta del Diablo!' },
  { id: 'npc_astillero_1', name: 'Astillero', title: 'Barco / Viaje', role: 'astillero', zoneId: 'puerto_molino', x: 1120, y: 500, color: '#1e3a8a', accent: '#38bdf8', hairColor: '#1f2937', dialog: 'Mejora tu barco o consulta el mapa de islas.' },
  // Base Shell · Pueblo
  { id: 'npc_astillero_2', name: 'Astillero', title: 'Barco / Viaje', role: 'astillero', zoneId: 'ciudad_shell_puerto', x: 340, y: 500, color: '#1e3a8a', accent: '#38bdf8', hairColor: '#1f2937', dialog: 'Prepara tu embarcación para el Grand Line.' },
  { id: 'npc_mis_2', name: 'Koby', title: 'Misiones', role: 'misiones', zoneId: 'ciudad_shell_puerto', x: 560, y: 500, color: '#e2e8f0', accent: '#2563eb', hairColor: '#f472b6', dialog: '¡Derrota al Capitán Mano de Hacha en la Fortaleza!' },
  { id: 'npc_tablon_2', name: 'Tablón', title: 'Cazarrecompensas', role: 'tablon', zoneId: 'ciudad_shell_puerto', x: 780, y: 500, color: '#78350f', accent: '#fbbf24', hairColor: '#78350f', dialog: 'Contratos diarios disponibles.' },
  { id: 'npc_herrero_2', name: 'Herrero Naval', title: 'Herrero', role: 'herrero', zoneId: 'ciudad_shell_puerto', x: 1000, y: 500, color: '#334155', accent: '#38bdf8', hairColor: '#94a3b8', dialog: 'Acero marino listo para templar.' },
  // Villa Payaso · Puerto
  { id: 'npc_astillero_3', name: 'Astillero', title: 'Barco / Viaje', role: 'astillero', zoneId: 'villa_payaso_puerto', x: 340, y: 500, color: '#1e3a8a', accent: '#38bdf8', hairColor: '#1f2937', dialog: 'Siguiente parada: Baratie.' },
  { id: 'npc_mis_3', name: 'Boodle', title: 'Misiones', role: 'misiones', zoneId: 'villa_payaso_puerto', x: 560, y: 500, color: '#7e22ce', accent: '#fde047', hairColor: '#e2e8f0', dialog: '¡Expulsa al Payaso Buggy del circo!' },
  { id: 'npc_ray', name: 'Maestro Ray', title: 'Haki (Nv.25)', role: 'ray', zoneId: 'villa_payaso_puerto', x: 780, y: 500, color: '#f8fafc', accent: '#a855f7', hairColor: '#cbd5e1', dialog: 'Despierta el Haki de Armadura (H) y Observación (G) al nivel 25.' },
  { id: 'npc_tienda_3', name: 'Tienda Payaso', title: 'Tienda', role: 'tienda', zoneId: 'villa_payaso_puerto', x: 1000, y: 500, color: '#991b1b', accent: '#fbbf24', hairColor: '#dc2626', dialog: 'Suministros para el Grand Line.' },
  // Baratie · Salón
  { id: 'npc_astillero_4', name: 'Astillero', title: 'Barco / Viaje', role: 'astillero', zoneId: 'baratie_puerto', x: 380, y: 500, color: '#1e3a8a', accent: '#38bdf8', hairColor: '#1f2937', dialog: 'Cruza al este hacia el reino de Alabasta.' },
  { id: 'npc_mis_4', name: 'Chef Zeff', title: 'Misiones', role: 'misiones', zoneId: 'baratie_puerto', x: 690, y: 500, color: '#f8fafc', accent: '#f59e0b', hairColor: '#eab308', dialog: '¡Detén al tirano Don Krieg en la cubierta!' },
  { id: 'npc_herrero_4', name: 'Herrero Baratie', title: 'Herrero', role: 'herrero', zoneId: 'baratie_puerto', x: 1000, y: 500, color: '#7c2d12', accent: '#fbbf24', hairColor: '#1f2937', dialog: 'Solo un arma bien forjada rompe la armadura de Krieg.' },
  // Alabasta · Oasis
  { id: 'npc_astillero_5', name: 'Astillero', title: 'Barco / Viaje', role: 'astillero', zoneId: 'alabasta_puerto', x: 380, y: 500, color: '#1e3a8a', accent: '#fbbf24', hairColor: '#1f2937', dialog: 'Próximo destino: Skypiea.' },
  { id: 'npc_mis_5', name: 'Princesa Vivi', title: 'Misiones', role: 'misiones', zoneId: 'alabasta_puerto', x: 690, y: 500, color: '#38bdf8', accent: '#fef08a', hairColor: '#0284c7', dialog: '¡Detén a Sir Crocodile en el desierto!' },
  { id: 'npc_herrero_5', name: 'Herrero Real', title: 'Herrero +15', role: 'herrero', zoneId: 'alabasta_puerto', x: 1000, y: 500, color: '#b45309', accent: '#fbbf24', hairColor: '#1f2937', dialog: 'Templa tus armas con Piedras Nv.2 y Nv.3.' },
  // Skypiea · Puerto Nube
  { id: 'npc_astillero_6', name: 'Puerto Nube', title: 'Barco / Viaje', role: 'astillero', zoneId: 'skypiea_puerto', x: 380, y: 460, color: '#0284c7', accent: '#fde047', hairColor: '#f8fafc', dialog: 'Prepara el Arca Maxim para surcar el cielo.' },
  { id: 'npc_mis_6', name: 'Conis', title: 'Misiones', role: 'misiones', zoneId: 'skypiea_puerto', x: 690, y: 460, color: '#f8fafc', accent: '#38bdf8', hairColor: '#fde047', dialog: '¡Cuidado con los rayos de Dios Enel en las ruinas!' },
  { id: 'npc_tienda_6', name: 'Mercader Nube', title: 'Tienda', role: 'tienda', zoneId: 'skypiea_puerto', x: 1000, y: 460, color: '#0e7490', accent: '#fde047', hairColor: '#e2e8f0', dialog: 'Suministros celestiales antes de enfrentar a Enel.' },
  // Marineford · Muelle Aliado
  { id: 'npc_astillero_7', name: 'Muelle Naval', title: 'Barco / Viaje', role: 'astillero', zoneId: 'marineford_puerto', x: 360, y: 500, color: '#1e3a8a', accent: '#ef4444', hairColor: '#1f2937', dialog: 'Has llegado a la guerra final en Marineford.' },
  { id: 'npc_mis_7', name: 'Sengoku', title: 'Misiones', role: 'misiones', zoneId: 'marineford_puerto', x: 620, y: 500, color: '#f8fafc', accent: '#fbbf24', hairColor: '#94a3b8', dialog: 'Solo un verdadero Rey sobrevivirá ante Akainu.' },
  { id: 'npc_herrero_7', name: 'Arsenales', title: 'Herrero +15 / Mítico', role: 'herrero', zoneId: 'marineford_puerto', x: 860, y: 500, color: '#334155', accent: '#f97316', hairColor: '#1f2937', dialog: 'Equipa lo mejor o forja equipo Mítico con materiales de Raid.' },
  { id: 'npc_ace_raid', name: 'Ace', title: 'Raid · Oleadas', role: 'raid', zoneId: 'marineford_puerto', x: 1120, y: 500, color: '#991b1b', accent: '#fb923c', hairColor: '#111827', dialog: '¿Listo para la Raid? Te enviaré a una arena de oleadas. Consigue materiales para forjar equipo Mítico.' },
  { id: 'npc_vegapunk_mf', name: 'Sabio Vegapunk', title: 'Despertar (Nv.80)', role: 'vegapunk', zoneId: 'marineford_puerto', x: 980, y: 295, color: '#f8fafc', accent: '#38bdf8', hairColor: '#f8fafc', dialog: 'Has hallado mi laboratorio secreto. Trae una Piedra de Despertar y 500,000 Berries.' },
];

export const ENEMIES: Record<string, EnemyDef> = {
  bandido_montana: { id: 'bandido_montana', name: 'Bandido', zoneId: 'isla_inicio', level: 3, isBoss: false, maxHp: 210, atk: 36, def: 4, exp: 160, berries: 10, bounty: 120, rubyChance: 0, speed: 84, width: 32, height: 48, color: '#78350f', accent: '#f59e0b', hairColor: '#1f2937', hat: 'bandana', weapon: 'espada' },
  boss_higuma: { id: 'boss_higuma', name: 'Jefe Higuma', zoneId: 'isla_inicio', level: 9, isBoss: true, maxHp: 2450, atk: 84, def: 13, exp: 1400, berries: 180, bounty: 2000, rubyChance: 0, speed: 106, width: 46, height: 64, color: '#7f1d1d', accent: '#fbbf24', hairColor: '#111827', hat: 'none', weapon: 'espada' },
  soldado_raso: { id: 'soldado_raso', name: 'Soldado Raso', zoneId: 'ciudad_shell', level: 13, isBoss: false, maxHp: 460, atk: 64, def: 9, exp: 3650, berries: 28, bounty: 320, rubyChance: 0, speed: 92, width: 34, height: 50, color: '#f1f5f9', accent: '#1d4ed8', hairColor: '#374151', hat: 'marina', weapon: 'espada' },
  boss_morgan: { id: 'boss_morgan', name: 'Cap. Mano de Hacha', zoneId: 'ciudad_shell', level: 19, isBoss: true, maxHp: 4900, atk: 138, def: 21, exp: 18000, berries: 380, bounty: 5500, rubyChance: 0, speed: 112, width: 52, height: 72, color: '#1e3a8a', accent: '#94a3b8', hairColor: '#eab308', hat: 'marina', weapon: 'hacha' },
  pirata_acrobata: { id: 'pirata_acrobata', name: 'Pirata Acróbata', zoneId: 'villa_payaso', level: 23, isBoss: false, isLogia: true, maxHp: 850, atk: 98, def: 14, exp: 6400, berries: 55, bounty: 650, rubyChance: 0, speed: 114, width: 34, height: 50, color: '#7c3aed', accent: '#fbbf24', hairColor: '#dc2626', hat: 'payaso', weapon: 'cuchillo' },
  boss_buggy: { id: 'boss_buggy', name: 'Payaso Buggy', zoneId: 'villa_payaso', level: 29, isBoss: true, isLogia: true, maxHp: 9200, atk: 192, def: 28, exp: 38000, berries: 720, bounty: 15000, rubyChance: 0, speed: 128, width: 50, height: 68, color: '#b91c1c', accent: '#38bdf8', hairColor: '#2563eb', hat: 'payaso', weapon: 'cuchillo' },
  pirata_krieg: { id: 'pirata_krieg', name: 'Pirata de Krieg', zoneId: 'baratie', level: 34, isBoss: false, maxHp: 1450, atk: 140, def: 22, exp: 14000, berries: 95, bounty: 1100, rubyChance: 0, speed: 110, width: 36, height: 52, color: '#334155', accent: '#eab308', hairColor: '#1f2937', hat: 'armadura', weapon: 'lanza' },
  boss_krieg: { id: 'boss_krieg', name: 'Don Krieg', zoneId: 'baratie', level: 42, isBoss: true, maxHp: 16200, atk: 262, def: 42, exp: 85000, berries: 1400, bounty: 32000, rubyChance: 0, speed: 110, width: 58, height: 76, color: '#ca8a04', accent: '#ef4444', hairColor: '#4c1d95', hat: 'armadura', weapon: 'lanza' },
  // Isla 5: Alabasta
  baroque_agent: { id: 'baroque_agent', name: 'Agente Baroque Works', zoneId: 'alabasta', level: 48, isBoss: false, maxHp: 2450, atk: 198, def: 30, exp: 25000, berries: 160, bounty: 12000, rubyChance: 0, speed: 120, width: 36, height: 52, color: '#312e81', accent: '#f59e0b', hairColor: '#111827', hat: 'baroque', weapon: 'espada' },
  kung_fu_dugong: { id: 'kung_fu_dugong', name: 'Kung-Fu Dugong', zoneId: 'alabasta', level: 52, isBoss: false, maxHp: 3000, atk: 225, def: 36, exp: 26000, berries: 210, bounty: 18000, rubyChance: 0, speed: 134, width: 34, height: 42, color: '#22c55e', accent: '#d97706', hairColor: '#15803d', hat: 'dugong', weapon: 'none' },
  boss_crocodile: { id: 'boss_crocodile', name: 'Sir Crocodile', zoneId: 'alabasta', level: 65, isBoss: true, isLogia: true, maxHp: 31500, atk: 372, def: 64, exp: 220000, berries: 12000, bounty: 15000000, rubyChance: 0, speed: 124, width: 54, height: 76, color: '#1f2937', accent: '#eab308', hairColor: '#0f172a', hat: 'crocodile', weapon: 'garfio' },
  // Isla 6: Skypiea
  guerrero_shandia: { id: 'guerrero_shandia', name: 'Guerrero Shandia', zoneId: 'skypiea', level: 70, isBoss: false, maxHp: 4800, atk: 290, def: 48, exp: 41800, berries: 320, bounty: 35000, rubyChance: 0, speed: 136, width: 36, height: 54, color: '#78350f', accent: '#f8fafc', hairColor: '#1f2937', hat: 'shandia', weapon: 'lanza' },
  sacerdote_cielo: { id: 'sacerdote_cielo', name: 'Sacerdote del Cielo', zoneId: 'skypiea', level: 75, isBoss: false, maxHp: 6000, atk: 330, def: 54, exp: 46200, berries: 420, bounty: 48000, rubyChance: 0, speed: 126, width: 42, height: 60, color: '#f8fafc', accent: '#38bdf8', hairColor: '#eab308', hat: 'sacerdote', weapon: 'espada' },
  boss_enel: { id: 'boss_enel', name: 'Dios Enel', zoneId: 'skypiea', level: 85, isBoss: true, isLogia: true, hasObservation: true, maxHp: 58000, atk: 515, def: 82, exp: 460000, berries: 28000, bounty: 40000000, rubyChance: 0, speed: 152, width: 52, height: 74, color: '#fef08a', accent: '#0284c7', hairColor: '#facc15', hat: 'enel', weapon: 'nonosama' },
  // Isla 7: Marineford
  vicealmirante: { id: 'vicealmirante', name: 'Vicealmirante', zoneId: 'marineford', level: 90, isBoss: false, maxHp: 9500, atk: 400, def: 70, exp: 68000, berries: 680, bounty: 95000, rubyChance: 0, speed: 134, width: 40, height: 60, color: '#f8fafc', accent: '#1e3a8a', hairColor: '#374151', hat: 'marina', weapon: 'espada' },
  pacifista: { id: 'pacifista', name: 'Pacifista PX', zoneId: 'marineford', level: 95, isBoss: false, isRanged: true, maxHp: 11800, atk: 460, def: 80, exp: 76000, berries: 820, bounty: 140000, rubyChance: 0, speed: 100, width: 50, height: 70, color: '#111827', accent: '#fde047', hairColor: '#0f172a', hat: 'pacifista', weapon: 'laser' },
  boss_akainu: { id: 'boss_akainu', name: 'Almirante Akainu', zoneId: 'marineford', level: 100, isBoss: true, isLogia: true, maxHp: 112000, atk: 695, def: 114, exp: 900000, berries: 75000, bounty: 100000000, rubyChance: 0, speed: 130, width: 56, height: 78, color: '#dc2626', accent: '#f8fafc', hairColor: '#0f172a', hat: 'akainu', weapon: 'puno_magma' },
  // Jefe Secreto Legendario (invocable o evento periódico)
  boss_leyenda_secreta: { id: 'boss_leyenda_secreta', name: 'Sombra del Rey Antiguo', zoneId: 'marineford', level: 92, isBoss: true, isLogia: true, hasObservation: true, maxHp: 96000, atk: 565, def: 98, exp: 650000, berries: 55000, bounty: 75000000, rubyChance: 0, speed: 156, width: 58, height: 80, color: '#14532d', accent: '#fde047', hairColor: '#0f172a', hat: 'corona', weapon: 'espada' },
};

export const BOSS_DROP_TABLES: Record<string, BossDropTable> = {
  boss_crocodile: {
    berries: 12000,
    exp: 220000,
    bounty: 15000000,
    entries: [
      { templateId: 'piedra_mejora_2', qty: 3, chance: 1, label: '3x Piedra de Mejora Nv.2' },
      { templateId: 'garfio_dorado', qty: 1, chance: 0.25, label: 'Garfio Dorado' },
      { templateId: 'abrigo_desierto', qty: 1, chance: 0.4, label: 'Abrigo de Desierto' },
      { templateId: 'fruta_suna', altTemplateId: 'fruta_gomu', qty: 1, chance: 0.05, label: 'Fruta Suna / Gomu Gomu' },
      { templateId: 'polvo_protector', qty: 1, chance: 0.15, label: 'Polvo Protector' },
    ],
  },
  boss_enel: {
    berries: 28000,
    exp: 460000,
    bounty: 40000000,
    entries: [
      { templateId: 'piedra_mejora_3', qty: 5, chance: 1, label: '5x Piedra de Mejora Nv.3' },
      { templateId: 'contrato_grumete', qty: 1, chance: 0.4, label: 'Contrato de Grumete (40%)' },
      { templateId: 'baculo_nonosama', qty: 1, chance: 0.18, label: 'Báculo Dorado Nonosama' },
      { templateId: 'tambores_raijin', qty: 1, chance: 0.3, label: 'Tambores de Raijin' },
      { templateId: 'fruta_goro', qty: 1, chance: 0.04, label: 'Fruta Goro Goro (Rayo)' },
      { templateId: 'plano_maxim', qty: 1, chance: 0.1, label: 'Plano: Arca Maxim' },
    ],
  },
  boss_akainu: {
    berries: 75000,
    exp: 900000,
    bounty: 100000000,
    entries: [
      { templateId: 'piedra_mejora_3', qty: 5, chance: 1, label: '5x Piedra de Mejora Nv.3' },
      { templateId: 'capa_justicia', qty: 1, chance: 0.15, label: 'Capa de Justicia de Almirante' },
      { templateId: 'gorra_marina', qty: 1, chance: 0.35, label: 'Gorra de la Marina' },
      { templateId: 'fruta_magu', qty: 1, chance: 0.03, label: 'Fruta Magu Magu (Magma)' },
      { templateId: 'fruta_tori', qty: 1, chance: 0.02, label: 'Fruta Tori Tori: Fénix' },
      { templateId: 'piedra_despertar', qty: 1, chance: 0.1, label: 'Piedra de Despertar' },
      { templateId: 'contrato_legendario_haki', qty: 1, chance: 0.08, label: 'Contrato Legendario: Haki del Rey' },
    ],
  },
  boss_leyenda_secreta: {
    berries: 55000,
    exp: 650000,
    bounty: 75000000,
    entries: [
      { templateId: 'contrato_legendario_d', altTemplateId: 'contrato_legendario_haki', qty: 1, chance: 0.72, label: 'Contrato Legendario (Linaje D. / Haki del Rey)' },
      { templateId: 'piedra_mejora_3', qty: 4, chance: 1, label: '4x Piedra de Mejora Nv.3' },
      { templateId: 'brazalete_vinculo', qty: 1, chance: 0.25, label: 'Brazalete de Vínculo (Fusión Dúo)' },
      { templateId: 'comida_banquete', qty: 3, chance: 0.85, label: '3x Banquete del Baratie' },
    ],
  },
};

export const ITEM_TEMPLATES: Record<string, Omit<ItemInstance, 'uid' | 'qty'>> = {
  pocion_hp: { templateId: 'pocion_hp', name: 'Poción HP', kind: 'pocion_hp', rarity: 'comun', levelReq: 1, healAmt: 160, price: 120, desc: 'Restaura 160 HP.', color: '#ef4444' },
  pocion_mp: { templateId: 'pocion_mp', name: 'Poción MP', kind: 'pocion_mp', rarity: 'comun', levelReq: 1, healAmt: 100, price: 110, desc: 'Restaura 100 MP.', color: '#3b82f6' },
  piedra_mejora: { templateId: 'piedra_mejora', name: 'Piedra de Mejora', kind: 'piedra_mejora', rarity: 'raro', levelReq: 1, price: 450, desc: 'Refina equipo (+1 a +15).', color: '#38bdf8' },
  piedra_mejora_2: { templateId: 'piedra_mejora_2', name: 'Piedra de Mejora Nv.2', kind: 'piedra_mejora_2', rarity: 'epico', levelReq: 1, price: 1900, desc: 'Piedra superior (+12% éxito en el Herrero).', color: '#818cf8' },
  piedra_mejora_3: { templateId: 'piedra_mejora_3', name: 'Piedra de Mejora Nv.3', kind: 'piedra_mejora_3', rarity: 'legendario', levelReq: 1, price: 5200, desc: 'Piedra mítica (+25% éxito en el Herrero).', color: '#fbbf24' },
  polvo_protector: { templateId: 'polvo_protector', name: 'Polvo Protector', kind: 'polvo_protector', rarity: 'epico', levelReq: 1, price: 1400, desc: 'Evita bajar de nivel si falla una mejora (+6..+15).', color: '#c084fc' },
  plano_maxim: { templateId: 'plano_maxim', name: 'Plano: Arca Maxim', kind: 'plano_maxim', rarity: 'legendario', levelReq: 1, price: 25000, desc: 'Úsalo para desbloquear el barco Arca Maxim (Tier 4).', color: '#fde047' },
  piedra_despertar: { templateId: 'piedra_despertar', name: 'Piedra de Despertar', kind: 'piedra_despertar', rarity: 'legendario', levelReq: 1, price: 30000, desc: 'Llena tu Furia al 100% y activa el Despertar.', color: '#f472b6' },
  // Discípulo / Grumete Aprendiz & Legendarios
  contrato_grumete: { templateId: 'contrato_grumete', name: 'Contrato de Grumete', kind: 'contrato_grumete', rarity: 'epico', levelReq: 1, price: 3500, desc: 'Se obtiene derrotando a Dios Enel en Skypiea (40% prob.). Recluta un Grumete Aprendiz aleatorio.', color: '#38bdf8' },
  contrato_legendario_d: { templateId: 'contrato_legendario_d', name: 'Contrato Legendario: Linaje D.', kind: 'contrato_legendario_d', rarity: 'legendario', levelReq: 1, price: 45000, desc: 'Recluta un Grumete Místico "Linaje D." (+25% EXP, +15% stats base, regen HP/Estamina).', color: '#fde047' },
  contrato_legendario_haki: { templateId: 'contrato_legendario_haki', name: 'Contrato Legendario: Haki del Rey', kind: 'contrato_legendario_haki', rarity: 'legendario', levelReq: 1, price: 45000, desc: 'Recluta un Grumete Berserker "Haki del Rey" (+25% EXP, +20% Crít/ATQ, Furia Conquistadora).', color: '#22c55e' },
  invocador_secreto: { templateId: 'invocador_secreto', name: 'Brújula Antigua (Retirada)', kind: 'invocador_secreto', rarity: 'legendario', levelReq: 1, price: 6500, desc: 'Reliquia retirada: los Jefes Especiales ahora aparecen solos cada 20 min en zonas de combate. Puedes venderla por Berries.', color: '#10b981' },
  brazalete_vinculo: { templateId: 'brazalete_vinculo', name: 'Brazalete de Vínculo', kind: 'brazalete_vinculo', rarity: 'legendario', levelReq: 1, price: 9500, desc: 'Permite activar la Formación Dúo Pirata (+30% / +45% stats de tu Grumete por 5 min).', color: '#f59e0b' },
  comida_onigiri: { templateId: 'comida_onigiri', name: 'Onigiri Pirata', kind: 'comida_grumete', rarity: 'comun', levelReq: 1, staminaAmt: 30, price: 90, desc: 'Alimenta a tu Grumete (+30 Estamina).', color: '#e2e8f0' },
  comida_carne: { templateId: 'comida_carne', name: 'Carne en Hueso', kind: 'comida_grumete', rarity: 'poco_comun', levelReq: 1, staminaAmt: 60, price: 180, desc: 'Alimenta a tu Grumete (+60 Estamina).', color: '#fb923c' },
  comida_banquete: { templateId: 'comida_banquete', name: 'Banquete del Baratie', kind: 'comida_grumete', rarity: 'raro', levelReq: 1, staminaAmt: 100, price: 320, desc: 'Llena por completo la Estamina de tu Grumete (+100 Estamina).', color: '#fbbf24' },
  fruta_gomu: { templateId: 'fruta_gomu', name: 'Gomu Gomu (Goma)', kind: 'fruta', rarity: 'raro', fruitId: 'gomu', levelReq: 1, price: 1400, desc: 'Paramecia · Inmune a balas. Brazos elásticos (K/L).', color: '#9333ea' },
  fruta_bara: { templateId: 'fruta_bara', name: 'Bara Bara (Separación)', kind: 'fruta', rarity: 'comun', fruitId: 'bara', levelReq: 1, price: 750, desc: 'Paramecia · Inmune a cortes. Festival y Cañón (K/L).', color: '#2563eb' },
  fruta_ope: { templateId: 'fruta_ope', name: 'Ope Ope (Operación)', kind: 'fruta', rarity: 'legendario', fruitId: 'ope', levelReq: 1, price: 3600, desc: 'Paramecia · +20% crítico. ROOM y Gamma Knife (K/L).', color: '#e11d48' },
  fruta_gura: { templateId: 'fruta_gura', name: 'Gura Gura (Terremoto)', kind: 'fruta', rarity: 'legendario', fruitId: 'gura', levelReq: 1, price: 3900, desc: 'Paramecia · Ondas de área. Puño Sísmico y Maremoto (K/L).', color: '#e2e8f0' },
  fruta_mera: { templateId: 'fruta_mera', name: 'Mera Mera (Fuego)', kind: 'fruta', rarity: 'epico', fruitId: 'mera', levelReq: 1, price: 2400, desc: 'Logia · Intangibilidad. Puño de Fuego y Entei (K/L).', color: '#ea580c' },
  fruta_hie: { templateId: 'fruta_hie', name: 'Hie Hie (Hielo)', kind: 'fruta', rarity: 'epico', fruitId: 'hie', levelReq: 1, price: 2500, desc: 'Logia · Intangibilidad. Ice Time y Faisán Azul (K/L).', color: '#0284c7' },
  fruta_goro: { templateId: 'fruta_goro', name: 'Goro Goro (Rayo)', kind: 'fruta', rarity: 'legendario', fruitId: 'goro', levelReq: 1, price: 3800, desc: 'Logia · Intangibilidad. El Thor y Raigo (K/L).', color: '#facc15' },
  fruta_magu: { templateId: 'fruta_magu', name: 'Magu Magu (Magma)', kind: 'fruta', rarity: 'legendario', fruitId: 'magu', levelReq: 1, price: 4100, desc: 'Logia · Intangibilidad. Perro de Magma y Meteoros (K/L).', color: '#7f1d1d' },
  fruta_ushi: { templateId: 'fruta_ushi', name: 'Ushi Ushi: Jirafa', kind: 'fruta', rarity: 'raro', fruitId: 'ushi', levelReq: 1, price: 1650, desc: 'Zoan · +25% Vitalidad. Forma Híbrida y Garra Feroz (K/L).', color: '#ca8a04' },
  fruta_tori: { templateId: 'fruta_tori', name: 'Tori Tori: Fénix', kind: 'fruta', rarity: 'legendario', fruitId: 'tori', levelReq: 1, price: 4400, desc: 'Zoan Mítica · Vuelo libre. Llamas Azules y Vuelo (K/L).', color: '#06b6d4' },
  fruta_suna: { templateId: 'fruta_suna', name: 'Suna Suna (Arena)', kind: 'fruta', rarity: 'epico', fruitId: 'suna', levelReq: 1, price: 3200, desc: 'Logia · Intangibilidad. Desert Spada y Sables (K/L).', color: '#d97706' },
  // Espadachín (Espadas / Katanas / Sables)
  arma_aprendiz: { templateId: 'arma_aprendiz', name: 'Hoja de Aprendiz', kind: 'equipo', slot: 'arma', classReq: 'espadachin', rarity: 'comun', levelReq: 1, upgradeLevel: 0, atk: 8, stats: { fuerza: 2 }, color: '#cbd5e1', shape: 'katana', price: 120, desc: 'Katana básica · Solo Espadachín.' },
  arma_curva: { templateId: 'arma_curva', name: 'Sable Curvo', kind: 'equipo', slot: 'arma', classReq: 'espadachin', rarity: 'poco_comun', levelReq: 5, upgradeLevel: 0, atk: 18, stats: { fuerza: 4, agilidad: 2 }, color: '#4ade80', shape: 'curva', price: 450, desc: 'Filo ligero de pirata · Solo Espadachín.' },
  arma_azur: { templateId: 'arma_azur', name: 'Katana Azur', kind: 'equipo', slot: 'arma', classReq: 'espadachin', rarity: 'raro', levelReq: 12, upgradeLevel: 0, atk: 32, stats: { fuerza: 7, espiritu: 4 }, color: '#38bdf8', shape: 'katana', price: 1100, desc: 'Corta con frío viento marino · Solo Espadachín.' },
  arma_oscura: { templateId: 'arma_oscura', name: 'Yoru Sombría', kind: 'equipo', slot: 'arma', classReq: 'espadachin', rarity: 'epico', levelReq: 22, upgradeLevel: 0, atk: 54, stats: { fuerza: 12, agilidad: 6 }, color: '#c084fc', shape: 'curva', price: 2600, desc: 'Espada épica de gran alcance · Solo Espadachín.' },
  arma_emperador: { templateId: 'arma_emperador', name: 'Reliquia Suprema', kind: 'equipo', slot: 'arma', classReq: 'espadachin', rarity: 'legendario', levelReq: 30, upgradeLevel: 0, atk: 86, stats: { fuerza: 18, agilidad: 10, espiritu: 10 }, color: '#fbbf24', shape: 'curva', price: 5200, desc: 'Hoja legendaria de Emperador · Solo Espadachín.' },

  // Pugilista (Guanteletes / Puños / Garfio)
  guante_aprendiz: { templateId: 'guante_aprendiz', name: 'Vendas de Lucha', kind: 'equipo', slot: 'arma', classReq: 'pugilista', rarity: 'comun', levelReq: 1, upgradeLevel: 0, atk: 8, stats: { fuerza: 2, vitalidad: 1 }, color: '#e2e8f0', shape: 'guante', price: 120, desc: 'Puños vendados · Solo Pugilista.' },
  guante_hierro: { templateId: 'guante_hierro', name: 'Puños de Hierro', kind: 'equipo', slot: 'arma', classReq: 'pugilista', rarity: 'poco_comun', levelReq: 5, upgradeLevel: 0, atk: 19, stats: { fuerza: 4, vitalidad: 2 }, color: '#94a3b8', shape: 'guante', price: 450, desc: 'Guanteletes reforzados · Solo Pugilista.' },
  guante_acero: { templateId: 'guante_acero', name: 'Brazales de Acero', kind: 'equipo', slot: 'arma', classReq: 'pugilista', rarity: 'raro', levelReq: 12, upgradeLevel: 0, atk: 33, stats: { fuerza: 7, vitalidad: 4 }, color: '#f87171', shape: 'guante', price: 1100, desc: 'Golpes demoledores · Solo Pugilista.' },
  guante_titan: { templateId: 'guante_titan', name: 'Guanteletes Titán', kind: 'equipo', slot: 'arma', classReq: 'pugilista', rarity: 'epico', levelReq: 22, upgradeLevel: 0, atk: 56, stats: { fuerza: 12, vitalidad: 7 }, color: '#fb923c', shape: 'guante', price: 2600, desc: 'Aplastan escudos y rocas · Solo Pugilista.' },
  guante_rey: { templateId: 'guante_rey', name: 'Puños del Rey', kind: 'equipo', slot: 'arma', classReq: 'pugilista', rarity: 'legendario', levelReq: 30, upgradeLevel: 0, atk: 88, stats: { fuerza: 18, vitalidad: 12, agilidad: 6 }, color: '#fbbf24', shape: 'guante', price: 5200, desc: 'Puños legendarios · Solo Pugilista.' },
  garfio_dorado: { templateId: 'garfio_dorado', name: 'Garfio Dorado', kind: 'equipo', slot: 'arma', classReq: 'pugilista', rarity: 'epico', levelReq: 45, upgradeLevel: 0, atk: 110, atkPct: 0.35, poison: true, stats: { fuerza: 16, agilidad: 12 }, color: '#fbbf24', shape: 'garfio', price: 14000, desc: 'Exclusivo de Crocodile · Solo Pugilista · +35% Daño y veneno.' },

  // Tirador (Pistolas / Rifles)
  rifle_aprendiz: { templateId: 'rifle_aprendiz', name: 'Pistola de Pedernal', kind: 'equipo', slot: 'arma', classReq: 'tirador', rarity: 'comun', levelReq: 1, upgradeLevel: 0, atk: 8, stats: { agilidad: 2 }, color: '#cbd5e1', shape: 'rifle', price: 120, desc: 'Pistola clásica · Solo Tirador.' },
  rifle_chispa: { templateId: 'rifle_chispa', name: 'Rifle de Chispa', kind: 'equipo', slot: 'arma', classReq: 'tirador', rarity: 'poco_comun', levelReq: 5, upgradeLevel: 0, atk: 18, stats: { agilidad: 4, fuerza: 2 }, color: '#4ade80', shape: 'rifle', price: 450, desc: 'Tiro veloz y certero · Solo Tirador.' },
  rifle_marino: { templateId: 'rifle_marino', name: 'Mosquete Marino', kind: 'equipo', slot: 'arma', classReq: 'tirador', rarity: 'raro', levelReq: 12, upgradeLevel: 0, atk: 32, stats: { agilidad: 8, fuerza: 3 }, color: '#38bdf8', shape: 'rifle', price: 1100, desc: 'Gran alcance · Solo Tirador.' },
  rifle_kabuto: { templateId: 'rifle_kabuto', name: 'Rifle Francotirador', kind: 'equipo', slot: 'arma', classReq: 'tirador', rarity: 'epico', levelReq: 22, upgradeLevel: 0, atk: 54, stats: { agilidad: 13, espiritu: 5 }, color: '#a855f7', shape: 'rifle', price: 2600, desc: 'Precisión letal · Solo Tirador.' },
  rifle_emperador: { templateId: 'rifle_emperador', name: 'Cañón Estelar', kind: 'equipo', slot: 'arma', classReq: 'tirador', rarity: 'legendario', levelReq: 30, upgradeLevel: 0, atk: 85, stats: { agilidad: 18, fuerza: 10, espiritu: 8 }, color: '#fbbf24', shape: 'rifle', price: 5200, desc: 'Arma legendaria de largo alcance · Solo Tirador.' },

  // Cocinero (Grebas / Botas de Combate)
  greba_aprendiz: { templateId: 'greba_aprendiz', name: 'Zapatos de Cocina', kind: 'equipo', slot: 'arma', classReq: 'cocinero', rarity: 'comun', levelReq: 1, upgradeLevel: 0, atk: 8, stats: { agilidad: 2 }, color: '#fde68a', shape: 'greba', price: 120, desc: 'Calzado firme para patear · Solo Cocinero.' },
  greba_brasa: { templateId: 'greba_brasa', name: 'Grebas de Brasa', kind: 'equipo', slot: 'arma', classReq: 'cocinero', rarity: 'poco_comun', levelReq: 5, upgradeLevel: 0, atk: 18, stats: { agilidad: 4, fuerza: 2 }, color: '#fb923c', shape: 'greba', price: 450, desc: 'Patadas ardientes · Solo Cocinero.' },
  greba_llama: { templateId: 'greba_llama', name: 'Grebas Ígneas', kind: 'equipo', slot: 'arma', classReq: 'cocinero', rarity: 'raro', levelReq: 12, upgradeLevel: 0, atk: 32, stats: { agilidad: 7, espiritu: 4 }, color: '#f97316', shape: 'greba', price: 1100, desc: 'Encienden el aire al girar · Solo Cocinero.' },
  greba_diablo: { templateId: 'greba_diablo', name: 'Grebas del Diablo', kind: 'equipo', slot: 'arma', classReq: 'cocinero', rarity: 'epico', levelReq: 22, upgradeLevel: 0, atk: 55, stats: { agilidad: 12, fuerza: 6 }, color: '#ef4444', shape: 'greba', price: 2600, desc: 'Fuego intenso en cada golpe · Solo Cocinero.' },
  greba_sol: { templateId: 'greba_sol', name: 'Grebas Sol Negro', kind: 'equipo', slot: 'arma', classReq: 'cocinero', rarity: 'legendario', levelReq: 30, upgradeLevel: 0, atk: 86, stats: { agilidad: 18, fuerza: 10, espiritu: 10 }, color: '#fbbf24', shape: 'greba', price: 5200, desc: 'Patadas legendarias · Solo Cocinero.' },

  // Navegante (Bastones Climáticos)
  baston_aprendiz: { templateId: 'baston_aprendiz', name: 'Vara de Madera', kind: 'equipo', slot: 'arma', classReq: 'navegante', rarity: 'comun', levelReq: 1, upgradeLevel: 0, atk: 8, stats: { espiritu: 2 }, color: '#67e8f9', shape: 'baston', price: 120, desc: 'Bastón básico climático · Solo Navegante.' },
  baston_brisa: { templateId: 'baston_brisa', name: 'Bastón de Brisa', kind: 'equipo', slot: 'arma', classReq: 'navegante', rarity: 'poco_comun', levelReq: 5, upgradeLevel: 0, atk: 18, stats: { espiritu: 5, agilidad: 1 }, color: '#38bdf8', shape: 'baston', price: 450, desc: 'Canaliza corrientes de aire · Solo Navegante.' },
  baston_clima: { templateId: 'baston_clima', name: 'Clima-Tact', kind: 'equipo', slot: 'arma', classReq: 'navegante', rarity: 'raro', levelReq: 12, upgradeLevel: 0, atk: 33, stats: { espiritu: 8, agilidad: 3 }, color: '#0ea5e9', shape: 'baston', price: 1100, desc: 'Genera nubes y rayos · Solo Navegante.' },
  baston_tormenta: { templateId: 'baston_tormenta', name: 'Cetro Tormenta', kind: 'equipo', slot: 'arma', classReq: 'navegante', rarity: 'epico', levelReq: 22, upgradeLevel: 0, atk: 55, stats: { espiritu: 14, agilidad: 4 }, color: '#818cf8', shape: 'baston', price: 2600, desc: 'Poder de huracán · Solo Navegante.' },
  baston_celeste: { templateId: 'baston_celeste', name: 'Vara Celeste', kind: 'equipo', slot: 'arma', classReq: 'navegante', rarity: 'legendario', levelReq: 30, upgradeLevel: 0, atk: 85, stats: { espiritu: 20, agilidad: 8, vitalidad: 6 }, color: '#fbbf24', shape: 'baston', price: 5200, desc: 'Dominio absoluto del cielo · Solo Navegante.' },
  baculo_nonosama: { templateId: 'baculo_nonosama', name: 'Báculo Dorado Nonosama', kind: 'equipo', slot: 'arma', classReq: 'navegante', rarity: 'legendario', levelReq: 65, upgradeLevel: 0, atk: 145, magAtkPct: 0.5, stats: { espiritu: 28, agilidad: 12 }, color: '#fde047', shape: 'nonosama', price: 32000, desc: 'Exclusivo de Enel · Solo Navegante · +50% Daño Mágico.' },

  // Armaduras y accesorios (universales — visibles en el personaje y con icono único)
  sombrero_paja: { templateId: 'sombrero_paja', name: 'Sombrero de Paja', kind: 'equipo', slot: 'sombrero', rarity: 'comun', levelReq: 1, upgradeLevel: 0, def: 4, stats: { vitalidad: 2 }, color: '#eab308', shape: 'paja', price: 140, desc: 'Clásico sombrero de aventurero.' },
  sombrero_capitan: { templateId: 'sombrero_capitan', name: 'Tricornio de Capitán', kind: 'equipo', slot: 'sombrero', rarity: 'raro', levelReq: 10, upgradeLevel: 0, def: 11, stats: { vitalidad: 5, espiritu: 4 }, color: '#1e293b', shape: 'tricornio', price: 820, desc: 'Elegante sombrero de capitán.' },
  casco_hierro: { templateId: 'casco_hierro', name: 'Casco de Hierro Marino', kind: 'equipo', slot: 'sombrero', rarity: 'poco_comun', levelReq: 6, upgradeLevel: 0, def: 9, stats: { vitalidad: 4, fuerza: 2 }, color: '#64748b', shape: 'casco', price: 480, desc: 'Yelmo firme de la guardia naval.' },
  sombrero_rey: { templateId: 'sombrero_rey', name: 'Corona del Nuevo Mundo', kind: 'equipo', slot: 'sombrero', rarity: 'legendario', levelReq: 35, upgradeLevel: 0, def: 32, critPct: 0.14, stats: { fuerza: 12, agilidad: 12, vitalidad: 12, espiritu: 12 }, color: '#fbbf24', shape: 'tricornio', price: 14000, desc: 'Corona dorada de un Emperador del mar.' },
  gorra_marina: { templateId: 'gorra_marina', name: 'Gorra de la Marina', kind: 'equipo', slot: 'sombrero', rarity: 'epico', levelReq: 85, upgradeLevel: 0, def: 38, critPct: 0.25, stats: { agilidad: 16, fuerza: 12 }, color: '#f8fafc', shape: 'gorra_marina', price: 24000, desc: 'Exclusivo de Akainu · +25% Crítico.' },
  abrigo_lino: { templateId: 'abrigo_lino', name: 'Chaleco Marino', kind: 'equipo', slot: 'abrigo', rarity: 'comun', levelReq: 1, upgradeLevel: 0, def: 5, stats: { vitalidad: 2 }, color: '#1d4ed8', shape: 'chaleco', price: 150, desc: 'Ligero para combatir.' },
  abrigo_marino: { templateId: 'abrigo_marino', name: 'Chaqueta de Oficial', kind: 'equipo', slot: 'abrigo', rarity: 'poco_comun', levelReq: 8, upgradeLevel: 0, def: 11, stats: { vitalidad: 5, agilidad: 3 }, color: '#0284c7', shape: 'chaleco', price: 540, desc: 'Chaqueta azul celeste reforzada.' },
  abrigo_capa: { templateId: 'abrigo_capa', name: 'Capa de Capitán', kind: 'equipo', slot: 'abrigo', rarity: 'epico', levelReq: 15, upgradeLevel: 0, def: 18, stats: { fuerza: 6, vitalidad: 8 }, color: '#b91c1c', shape: 'capa', price: 1650, desc: 'Ondeante capa escarlata.' },
  abrigo_sombra: { templateId: 'abrigo_sombra', name: 'Gabardina Sombría', kind: 'equipo', slot: 'abrigo', rarity: 'epico', levelReq: 28, upgradeLevel: 0, def: 28, stats: { agilidad: 12, espiritu: 10, fuerza: 8 }, color: '#6b21a8', shape: 'capa', price: 5200, desc: 'Abrigo místico bordado en violeta.' },
  abrigo_desierto: { templateId: 'abrigo_desierto', name: 'Abrigo de Desierto', kind: 'equipo', slot: 'abrigo', rarity: 'raro', levelReq: 45, upgradeLevel: 0, def: 32, spiritPct: 0.2, stats: { espiritu: 18, vitalidad: 10 }, color: '#d97706', shape: 'capa', price: 9500, desc: 'Exclusivo de Crocodile · +20% Espíritu.' },
  capa_justicia: { templateId: 'capa_justicia', name: 'Capa de Justicia de Almirante', kind: 'equipo', slot: 'abrigo', rarity: 'legendario', levelReq: 85, upgradeLevel: 0, def: 75, strDefPct: 0.4, stats: { fuerza: 24, vitalidad: 24 }, color: '#f8fafc', shape: 'capa_justicia', price: 45000, desc: 'Exclusivo de Akainu · +40% Fuerza y Defensa.' },
  pantalon_azul: { templateId: 'pantalon_azul', name: 'Pantalón Pirata', kind: 'equipo', slot: 'pantalon', rarity: 'comun', levelReq: 1, upgradeLevel: 0, def: 4, stats: { agilidad: 2 }, color: '#1e3a8a', price: 120, desc: 'Tela resistente.' },
  pantalon_seda: { templateId: 'pantalon_seda', name: 'Pantalón Carmesí', kind: 'equipo', slot: 'pantalon', rarity: 'raro', levelReq: 12, upgradeLevel: 0, def: 12, stats: { agilidad: 6, vitalidad: 4 }, color: '#be123c', price: 980, desc: 'Seda fina con ribete dorado.' },
  pantalon_sombra: { templateId: 'pantalon_sombra', name: 'Pantalón de Tormenta', kind: 'equipo', slot: 'pantalon', rarity: 'epico', levelReq: 25, upgradeLevel: 0, def: 22, stats: { agilidad: 10, fuerza: 8, espiritu: 6 }, color: '#312e81', price: 3200, desc: 'Ligero como un vendaval.' },
  pantalon_emperador: { templateId: 'pantalon_emperador', name: 'Grebas Reales', kind: 'equipo', slot: 'pantalon', rarity: 'legendario', levelReq: 42, upgradeLevel: 0, def: 38, stats: { vitalidad: 16, agilidad: 14, fuerza: 12 }, color: '#d97706', price: 11500, desc: 'Pantalón real tejido con hilos de oro.' },
  botas_cuero: { templateId: 'botas_cuero', name: 'Botas de Cubierta', kind: 'equipo', slot: 'botas', rarity: 'comun', levelReq: 1, upgradeLevel: 0, def: 3, stats: { agilidad: 3 }, color: '#78350f', price: 120, desc: 'Buen agarre en olas.' },
  botas_viento: { templateId: 'botas_viento', name: 'Botas Céfiro', kind: 'equipo', slot: 'botas', rarity: 'poco_comun', levelReq: 7, upgradeLevel: 0, def: 7, stats: { agilidad: 5, vitalidad: 2 }, color: '#0d9488', price: 520, desc: 'Impulso rápido al correr.' },
  botas_doradas: { templateId: 'botas_doradas', name: 'Botas Relámpago', kind: 'equipo', slot: 'botas', rarity: 'raro', levelReq: 12, upgradeLevel: 0, def: 9, stats: { agilidad: 8 }, color: '#eab308', price: 950, desc: 'Aumenta tu agilidad.' },
  botas_fuego: { templateId: 'botas_fuego', name: 'Botas Volcánicas', kind: 'equipo', slot: 'botas', rarity: 'epico', levelReq: 26, upgradeLevel: 0, def: 19, stats: { agilidad: 12, fuerza: 8 }, color: '#ea580c', price: 3400, desc: 'Dejan chispas ígneas al pisar.' },
  botas_emperador: { templateId: 'botas_emperador', name: 'Botas Celestiales', kind: 'equipo', slot: 'botas', rarity: 'legendario', levelReq: 45, upgradeLevel: 0, def: 34, speedPct: 0.12, stats: { agilidad: 18, vitalidad: 12 }, color: '#38bdf8', price: 12800, desc: 'Velocidad divina de los cielos.' },
  amuleto_brujula: { templateId: 'amuleto_brujula', name: 'Amuleto Brújula', kind: 'equipo', slot: 'amuleto', rarity: 'poco_comun', levelReq: 4, upgradeLevel: 0, mp: 30, stats: { espiritu: 4 }, color: '#4ade80', shape: 'amuleto', price: 380, desc: 'Guía mágica del Grand Line.' },
  amuleto_rubi: { templateId: 'amuleto_rubi', name: 'Talismán Rubí', kind: 'equipo', slot: 'amuleto', rarity: 'epico', levelReq: 22, upgradeLevel: 0, hp: 90, mp: 70, stats: { fuerza: 6, espiritu: 10 }, color: '#f43f5e', shape: 'amuleto', price: 3100, desc: 'Gema encendida que potencia tu energía.' },
  amuleto_rey: { templateId: 'amuleto_rey', name: 'Collar del Emperador', kind: 'equipo', slot: 'amuleto', rarity: 'legendario', levelReq: 25, upgradeLevel: 0, hp: 120, mp: 80, stats: { fuerza: 8, agilidad: 8, vitalidad: 8, espiritu: 8 }, color: '#fbbf24', shape: 'amuleto', price: 4200, desc: 'Tesoro legendario.' },
  tambores_raijin: { templateId: 'tambores_raijin', name: 'Tambores de Raijin', kind: 'equipo', slot: 'amuleto', rarity: 'epico', levelReq: 65, upgradeLevel: 0, mp: 140, speedPct: 0.25, stats: { agilidad: 22, espiritu: 14 }, color: '#38bdf8', shape: 'tambores', price: 22000, desc: 'Exclusivo de Enel · +25% Velocidad.' },

  // === MATERIALES RECOLECTABLES EXCLUSIVOS DE RAID (Ace · Marineford) ===
  esencia_llamas: { templateId: 'esencia_llamas', name: 'Esencia de Llamas', kind: 'material_raid', rarity: 'epico', levelReq: 1, price: 2500, desc: 'Recolectable de Raid (Ace). Se usa en el Herrero para forjar equipo Mítico.', color: '#f97316' },
  nucleo_guerra: { templateId: 'nucleo_guerra', name: 'Núcleo de Guerra', kind: 'material_raid', rarity: 'legendario', levelReq: 1, price: 6500, desc: 'Recolectable de élite de Raid (Ace). Requerido para armas y armaduras Míticas.', color: '#ef4444' },
  fragmento_mitico: { templateId: 'fragmento_mitico', name: 'Fragmento Mítico', kind: 'material_raid', rarity: 'mitico', levelReq: 1, price: 15000, desc: 'Reliquia ardiente de la Raid de Marineford. Exclusivo para Forja Mítica.', color: '#fb7185' },

  // === EQUIPO MÍTICO (EXCLUSIVO DE FORJA CON MATERIALES DE RAID · NO SE VENDE NI CAE) ===
  mitico_katana_llamas: { templateId: 'mitico_katana_llamas', name: 'Enma de Llamas Míticas', kind: 'equipo', slot: 'arma', classReq: 'espadachin', rarity: 'mitico', levelReq: 90, upgradeLevel: 0, atk: 168, critPct: 0.14, stats: { fuerza: 36, agilidad: 24, espiritu: 18 }, color: '#fb7185', shape: 'katana', price: 95000, desc: 'Mítico · Exclusivo de Forja Raid · Solo Espadachín.' },
  mitico_guante_hiken: { templateId: 'mitico_guante_hiken', name: 'Puños Hiken del Comandante', kind: 'equipo', slot: 'arma', classReq: 'pugilista', rarity: 'mitico', levelReq: 90, upgradeLevel: 0, atk: 172, critPct: 0.12, stats: { fuerza: 38, vitalidad: 26, agilidad: 14 }, color: '#f97316', shape: 'guante', price: 95000, desc: 'Mítico · Exclusivo de Forja Raid · Solo Pugilista.' },
  mitico_rifle_solar: { templateId: 'mitico_rifle_solar', name: 'Rifle Solar de Marineford', kind: 'equipo', slot: 'arma', classReq: 'tirador', rarity: 'mitico', levelReq: 90, upgradeLevel: 0, atk: 165, critPct: 0.18, stats: { agilidad: 34, fuerza: 24, espiritu: 20 }, color: '#fb7185', shape: 'rifle', price: 95000, desc: 'Mítico · Exclusivo de Forja Raid · Solo Tirador.' },
  mitico_greba_infernal: { templateId: 'mitico_greba_infernal', name: 'Grebas Ifrit del Fénix', kind: 'equipo', slot: 'arma', classReq: 'cocinero', rarity: 'mitico', levelReq: 90, upgradeLevel: 0, atk: 169, speedPct: 0.12, stats: { fuerza: 32, agilidad: 30, vitalidad: 18 }, color: '#f43f5e', shape: 'greba', price: 95000, desc: 'Mítico · Exclusivo de Forja Raid · Solo Cocinero.' },
  mitico_baston_tempestad: { templateId: 'mitico_baston_tempestad', name: 'Cetro Tempestad Divina', kind: 'equipo', slot: 'arma', classReq: 'navegante', rarity: 'mitico', levelReq: 90, upgradeLevel: 0, atk: 174, magAtkPct: 0.22, stats: { espiritu: 42, agilidad: 20, vitalidad: 16 }, color: '#fb7185', shape: 'baston', price: 95000, desc: 'Mítico · Exclusivo de Forja Raid · Solo Navegante.' },
  mitico_sombrero_mito: { templateId: 'mitico_sombrero_mito', name: 'Corona de la Guerra Suprema', kind: 'equipo', slot: 'sombrero', rarity: 'mitico', levelReq: 90, upgradeLevel: 0, def: 88, hp: 340, stats: { vitalidad: 28, fuerza: 20, espiritu: 20 }, color: '#fb7185', shape: 'tricornio', price: 88000, desc: 'Mítico · Exclusivo de Forja Raid.' },
  mitico_abrigo_ace: { templateId: 'mitico_abrigo_ace', name: 'Capa del Comandante Ígneo', kind: 'equipo', slot: 'abrigo', rarity: 'mitico', levelReq: 90, upgradeLevel: 0, def: 108, strDefPct: 0.25, stats: { fuerza: 28, vitalidad: 32, agilidad: 18 }, color: '#e11d48', shape: 'capa', price: 92000, desc: 'Mítico · Exclusivo de Forja Raid · +25% Fuerza y Defensa.' },
  mitico_amuleto_mera: { templateId: 'mitico_amuleto_mera', name: 'Medallón Corazón de Fuego', kind: 'equipo', slot: 'amuleto', rarity: 'mitico', levelReq: 90, upgradeLevel: 0, hp: 420, mp: 280, critPct: 0.1, stats: { fuerza: 20, agilidad: 20, vitalidad: 20, espiritu: 20 }, color: '#fb7185', shape: 'amuleto', price: 90000, desc: 'Mítico · Exclusivo de Forja Raid · Aura ardiente de Ace.' },

  // === 8 MATERIALES ESPECIALES DEL KRAKEN ABISAL (Exclusivos para Forja Tesoro Sagrado) ===
  ventosa_abisal: { templateId: 'ventosa_abisal', name: 'Ventosa Abisal', kind: 'material_kraken', rarity: 'raro', levelReq: 1, price: 4500, desc: 'Botín del Kraken Abisal (1/8). Requerido para forjar el set Tesoro Sagrado.', color: '#c084fc' },
  escamas_marea_negra: { templateId: 'escamas_marea_negra', name: 'Escama Marea Negra', kind: 'material_kraken', rarity: 'raro', levelReq: 1, price: 4500, desc: 'Botín del Kraken Abisal (2/8). Requerido para forjar el set Tesoro Sagrado.', color: '#2dd4bf' },
  tinta_primordial: { templateId: 'tinta_primordial', name: 'Tinta Primordial', kind: 'material_kraken', rarity: 'epico', levelReq: 1, price: 8500, desc: 'Botín del Kraken Abisal (3/8). Requerido para forjar el set Tesoro Sagrado.', color: '#818cf8' },
  pico_titan: { templateId: 'pico_titan', name: 'Pico de Titán', kind: 'material_kraken', rarity: 'epico', levelReq: 1, price: 8500, desc: 'Botín del Kraken Abisal (4/8). Requerido para forjar el set Tesoro Sagrado.', color: '#e7e5e4' },
  ojo_del_abismo: { templateId: 'ojo_del_abismo', name: 'Ojo del Abismo', kind: 'material_kraken', rarity: 'legendario', levelReq: 1, price: 14000, desc: 'Botín del Kraken Abisal (5/8). Requerido para forjar el set Tesoro Sagrado.', color: '#fbbf24' },
  nucleo_remolino: { templateId: 'nucleo_remolino', name: 'Núcleo del Remolino', kind: 'material_kraken', rarity: 'legendario', levelReq: 1, price: 14000, desc: 'Botín del Kraken Abisal (6/8). Requerido para forjar el set Tesoro Sagrado.', color: '#38bdf8' },
  sangre_leviatan: { templateId: 'sangre_leviatan', name: 'Sangre de Leviatán', kind: 'material_kraken', rarity: 'mitico', levelReq: 1, price: 24000, desc: 'Botín del Kraken Abisal (7/8). Requerido para forjar el set Tesoro Sagrado.', color: '#fb7185' },
  perla_sagrada: { templateId: 'perla_sagrada', name: 'Perla Sagrada', kind: 'material_kraken', rarity: 'tesoro_sagrado', levelReq: 1, price: 38000, desc: 'Botín del Kraken Abisal (8/8). Reliquia suprema para el set Tesoro Sagrado.', color: '#fef08a' },

  // === SET COMPLETO TESORO SAGRADO (EXCLUSIVO DE FORJA CON LOS 8 MATERIALES DEL KRAKEN) ===
  sagrado_arma_espada: { templateId: 'sagrado_arma_espada', name: 'Sable Soberano del Abismo', kind: 'equipo', slot: 'arma', classReq: 'espadachin', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, atk: 260, critPct: 0.22, stats: { fuerza: 58, agilidad: 42, espiritu: 34 }, color: '#fef08a', shape: 'katana', price: 280000, desc: 'Tesoro Sagrado · Forja Kraken · Solo Espadachín.' },
  sagrado_arma_guante: { templateId: 'sagrado_arma_guante', name: 'Puños del Leviatán Dorado', kind: 'equipo', slot: 'arma', classReq: 'pugilista', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, atk: 266, critPct: 0.2, stats: { fuerza: 62, vitalidad: 44, agilidad: 28 }, color: '#fef08a', shape: 'guante', price: 280000, desc: 'Tesoro Sagrado · Forja Kraken · Solo Pugilista.' },
  sagrado_arma_rifle: { templateId: 'sagrado_arma_rifle', name: 'Cañón Celestial de Poseidón', kind: 'equipo', slot: 'arma', classReq: 'tirador', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, atk: 256, critPct: 0.28, stats: { agilidad: 58, fuerza: 40, espiritu: 36 }, color: '#fef08a', shape: 'rifle', price: 280000, desc: 'Tesoro Sagrado · Forja Kraken · Solo Tirador.' },
  sagrado_arma_greba: { templateId: 'sagrado_arma_greba', name: 'Grebas de la Marea Eterna', kind: 'equipo', slot: 'arma', classReq: 'cocinero', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, atk: 262, speedPct: 0.18, stats: { fuerza: 54, agilidad: 52, vitalidad: 30 }, color: '#fef08a', shape: 'greba', price: 280000, desc: 'Tesoro Sagrado · Forja Kraken · Solo Cocinero.' },
  sagrado_arma_baston: { templateId: 'sagrado_arma_baston', name: 'Tridente del Trono Abisal', kind: 'equipo', slot: 'arma', classReq: 'navegante', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, atk: 270, magAtkPct: 0.34, stats: { espiritu: 68, agilidad: 36, vitalidad: 30 }, color: '#fef08a', shape: 'nonosama', price: 280000, desc: 'Tesoro Sagrado · Forja Kraken · Solo Navegante.' },
  sagrado_sombrero: { templateId: 'sagrado_sombrero', name: 'Corona del Tesoro Sagrado', kind: 'equipo', slot: 'sombrero', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, def: 145, hp: 620, stats: { vitalidad: 46, fuerza: 36, espiritu: 36 }, color: '#fef08a', shape: 'tricornio', price: 240000, desc: 'Tesoro Sagrado · Forja Kraken · Pieza del set completo.' },
  sagrado_abrigo: { templateId: 'sagrado_abrigo', name: 'Manto del Emperador Abisal', kind: 'equipo', slot: 'abrigo', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, def: 178, strDefPct: 0.35, stats: { fuerza: 46, vitalidad: 54, agilidad: 34 }, color: '#fde047', shape: 'capa', price: 260000, desc: 'Tesoro Sagrado · Forja Kraken · +35% Fuerza y Defensa.' },
  sagrado_pantalon: { templateId: 'sagrado_pantalon', name: 'Pantalón Real de los Mares', kind: 'equipo', slot: 'pantalon', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, def: 138, speedPct: 0.14, stats: { agilidad: 44, vitalidad: 42, fuerza: 32 }, color: '#fef08a', price: 235000, desc: 'Tesoro Sagrado · Forja Kraken · Pieza del set completo.' },
  sagrado_botas: { templateId: 'sagrado_botas', name: 'Botas del Caminante Celestial', kind: 'equipo', slot: 'botas', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, def: 122, speedPct: 0.2, stats: { agilidad: 50, vitalidad: 34, espiritu: 28 }, color: '#fef08a', price: 230000, desc: 'Tesoro Sagrado · Forja Kraken · +20% Velocidad.' },
  sagrado_amuleto: { templateId: 'sagrado_amuleto', name: 'Corazón Sagrado del Kraken', kind: 'equipo', slot: 'amuleto', rarity: 'tesoro_sagrado', levelReq: 100, upgradeLevel: 0, hp: 760, mp: 480, critPct: 0.16, stats: { fuerza: 36, agilidad: 36, vitalidad: 36, espiritu: 36 }, color: '#fef08a', shape: 'amuleto', price: 255000, desc: 'Tesoro Sagrado · Forja Kraken · Energía divina abisal.' },
};

export const KRAKEN_MATERIAL_IDS = [
  'ventosa_abisal',
  'escamas_marea_negra',
  'tinta_primordial',
  'pico_titan',
  'ojo_del_abismo',
  'nucleo_remolino',
  'sangre_leviatan',
  'perla_sagrada',
] as const;

export const MYTHIC_RECIPES: MythicRecipeDef[] = [
  {
    id: 'rec_mitico_katana',
    resultTemplateId: 'mitico_katana_llamas',
    berries: 180000,
    materials: [
      { templateId: 'esencia_llamas', qty: 12 },
      { templateId: 'nucleo_guerra', qty: 6 },
      { templateId: 'fragmento_mitico', qty: 4 },
    ],
    desc: 'Espada Mítica forjada con fuego de Raid.',
  },
  {
    id: 'rec_mitico_guante',
    resultTemplateId: 'mitico_guante_hiken',
    berries: 180000,
    materials: [
      { templateId: 'esencia_llamas', qty: 12 },
      { templateId: 'nucleo_guerra', qty: 6 },
      { templateId: 'fragmento_mitico', qty: 4 },
    ],
    desc: 'Guanteletes Míticos impregnados de Puño de Fuego.',
  },
  {
    id: 'rec_mitico_rifle',
    resultTemplateId: 'mitico_rifle_solar',
    berries: 180000,
    materials: [
      { templateId: 'esencia_llamas', qty: 12 },
      { templateId: 'nucleo_guerra', qty: 6 },
      { templateId: 'fragmento_mitico', qty: 4 },
    ],
    desc: 'Rifle Mítico de disparos abrasadores.',
  },
  {
    id: 'rec_mitico_greba',
    resultTemplateId: 'mitico_greba_infernal',
    berries: 180000,
    materials: [
      { templateId: 'esencia_llamas', qty: 12 },
      { templateId: 'nucleo_guerra', qty: 6 },
      { templateId: 'fragmento_mitico', qty: 4 },
    ],
    desc: 'Grebas Míticas que encienden cada patada.',
  },
  {
    id: 'rec_mitico_baston',
    resultTemplateId: 'mitico_baston_tempestad',
    berries: 180000,
    materials: [
      { templateId: 'esencia_llamas', qty: 12 },
      { templateId: 'nucleo_guerra', qty: 6 },
      { templateId: 'fragmento_mitico', qty: 4 },
    ],
    desc: 'Cetro Mítico canalizador de tormentas solares.',
  },
  {
    id: 'rec_mitico_sombrero',
    resultTemplateId: 'mitico_sombrero_mito',
    berries: 150000,
    materials: [
      { templateId: 'esencia_llamas', qty: 10 },
      { templateId: 'nucleo_guerra', qty: 5 },
      { templateId: 'fragmento_mitico', qty: 3 },
    ],
    desc: 'Sombrero Mítico de los campeones de Marineford.',
  },
  {
    id: 'rec_mitico_abrigo',
    resultTemplateId: 'mitico_abrigo_ace',
    berries: 165000,
    materials: [
      { templateId: 'esencia_llamas', qty: 12 },
      { templateId: 'nucleo_guerra', qty: 5 },
      { templateId: 'fragmento_mitico', qty: 3 },
    ],
    desc: 'Capa Mítica de mando con +25% Fuerza y Defensa.',
  },
  {
    id: 'rec_mitico_amuleto',
    resultTemplateId: 'mitico_amuleto_mera',
    berries: 160000,
    materials: [
      { templateId: 'esencia_llamas', qty: 10 },
      { templateId: 'nucleo_guerra', qty: 5 },
      { templateId: 'fragmento_mitico', qty: 3 },
    ],
    desc: 'Amuleto Mítico con enorme bono de HP, MP y crítico.',
  },
];

const SACRED_WEAPON_MATS = [
  { templateId: 'ventosa_abisal', qty: 6 },
  { templateId: 'escamas_marea_negra', qty: 6 },
  { templateId: 'tinta_primordial', qty: 4 },
  { templateId: 'pico_titan', qty: 4 },
  { templateId: 'ojo_del_abismo', qty: 3 },
  { templateId: 'nucleo_remolino', qty: 3 },
  { templateId: 'sangre_leviatan', qty: 2 },
  { templateId: 'perla_sagrada', qty: 2 },
];

const SACRED_ARMOR_MATS = [
  { templateId: 'ventosa_abisal', qty: 5 },
  { templateId: 'escamas_marea_negra', qty: 5 },
  { templateId: 'tinta_primordial', qty: 3 },
  { templateId: 'pico_titan', qty: 3 },
  { templateId: 'ojo_del_abismo', qty: 2 },
  { templateId: 'nucleo_remolino', qty: 2 },
  { templateId: 'sangre_leviatan', qty: 2 },
  { templateId: 'perla_sagrada', qty: 1 },
];

export const SACRED_RECIPES: MythicRecipeDef[] = [
  {
    id: 'rec_sagrado_espada',
    resultTemplateId: 'sagrado_arma_espada',
    berries: 450000,
    materials: SACRED_WEAPON_MATS,
    desc: 'Sable Tesoro Sagrado forjado con los 8 materiales del Kraken.',
  },
  {
    id: 'rec_sagrado_guante',
    resultTemplateId: 'sagrado_arma_guante',
    berries: 450000,
    materials: SACRED_WEAPON_MATS,
    desc: 'Puños Tesoro Sagrado forjados con los 8 materiales del Kraken.',
  },
  {
    id: 'rec_sagrado_rifle',
    resultTemplateId: 'sagrado_arma_rifle',
    berries: 450000,
    materials: SACRED_WEAPON_MATS,
    desc: 'Cañón Tesoro Sagrado forjado con los 8 materiales del Kraken.',
  },
  {
    id: 'rec_sagrado_greba',
    resultTemplateId: 'sagrado_arma_greba',
    berries: 450000,
    materials: SACRED_WEAPON_MATS,
    desc: 'Grebas Tesoro Sagrado forjadas con los 8 materiales del Kraken.',
  },
  {
    id: 'rec_sagrado_baston',
    resultTemplateId: 'sagrado_arma_baston',
    berries: 450000,
    materials: SACRED_WEAPON_MATS,
    desc: 'Tridente Tesoro Sagrado forjado con los 8 materiales del Kraken.',
  },
  {
    id: 'rec_sagrado_sombrero',
    resultTemplateId: 'sagrado_sombrero',
    berries: 360000,
    materials: SACRED_ARMOR_MATS,
    desc: 'Corona del set Tesoro Sagrado · +620 HP y gran defensa.',
  },
  {
    id: 'rec_sagrado_abrigo',
    resultTemplateId: 'sagrado_abrigo',
    berries: 400000,
    materials: SACRED_ARMOR_MATS,
    desc: 'Manto del set Tesoro Sagrado · +35% Fuerza y Defensa.',
  },
  {
    id: 'rec_sagrado_pantalon',
    resultTemplateId: 'sagrado_pantalon',
    berries: 350000,
    materials: SACRED_ARMOR_MATS,
    desc: 'Pantalón del set Tesoro Sagrado · +14% Velocidad.',
  },
  {
    id: 'rec_sagrado_botas',
    resultTemplateId: 'sagrado_botas',
    berries: 340000,
    materials: SACRED_ARMOR_MATS,
    desc: 'Botas del set Tesoro Sagrado · +20% Velocidad.',
  },
  {
    id: 'rec_sagrado_amuleto',
    resultTemplateId: 'sagrado_amuleto',
    berries: 380000,
    materials: SACRED_ARMOR_MATS,
    desc: 'Amuleto del set Tesoro Sagrado · +760 HP, +480 MP y +16% Crít.',
  },
];

const WEAPON_POOLS_BY_TIER: Record<'low' | 'mid' | 'high' | 'legend', string[]> = {
  low: ['arma_curva', 'guante_hierro', 'rifle_chispa', 'greba_brasa', 'baston_brisa'],
  mid: ['arma_azur', 'guante_acero', 'rifle_marino', 'greba_llama', 'baston_clima'],
  high: ['arma_oscura', 'guante_titan', 'rifle_kabuto', 'greba_diablo', 'baston_tormenta'],
  legend: ['arma_emperador', 'guante_rey', 'rifle_emperador', 'greba_sol', 'baston_celeste'],
};

const ARMOR_POOLS_BY_TIER: Record<'low' | 'mid' | 'high' | 'legend', string[]> = {
  low: ['casco_hierro', 'abrigo_marino', 'botas_viento', 'amuleto_brujula'],
  mid: ['sombrero_capitan', 'pantalon_seda', 'botas_doradas', 'abrigo_capa'],
  high: ['abrigo_sombra', 'pantalon_sombra', 'botas_fuego', 'amuleto_rubi'],
  legend: ['sombrero_rey', 'pantalon_emperador', 'botas_emperador', 'amuleto_rey'],
};

/** Picks balanced random gear across ALL 5 classes AND all universal armor slots */
export function rollBalancedBossGearDrop(bossLevel: number, forceHigh = false): string {
  const tier: 'low' | 'mid' | 'high' | 'legend' = forceHigh
    ? Math.random() < 0.45
      ? 'legend'
      : 'high'
    : bossLevel >= 65
      ? Math.random() < 0.42
        ? 'legend'
        : 'high'
      : bossLevel >= 35
        ? Math.random() < 0.55
          ? 'high'
          : 'mid'
        : bossLevel >= 16
          ? Math.random() < 0.4
            ? 'mid'
            : 'low'
          : 'low';
  // 50% random weapon from ANY of the 5 classes, 50% universal hat/coat/pants/boots/amulet!
  const pool = Math.random() < 0.5 ? WEAPON_POOLS_BY_TIER[tier] : ARMOR_POOLS_BY_TIER[tier];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getClassMatchedWeapon(classId: ClassId, tier: 'low' | 'mid' | 'high' | 'legend'): string {
  const idx = classId === 'espadachin' ? 0 : classId === 'pugilista' ? 1 : classId === 'tirador' ? 2 : classId === 'cocinero' ? 3 : 4;
  return WEAPON_POOLS_BY_TIER[tier][idx];
}

export const STARTER_WEAPON_BY_CLASS: Record<ClassId, string> = {
  espadachin: 'arma_aprendiz',
  pugilista: 'guante_aprendiz',
  tirador: 'rifle_aprendiz',
  cocinero: 'greba_aprendiz',
  navegante: 'baston_aprendiz',
};

export const SHOP_IDS = [
  'pocion_hp',
  'pocion_mp',
  'piedra_mejora',
  'polvo_protector',
  'brazalete_vinculo',
  'comida_onigiri',
  'comida_carne',
  'comida_banquete',
  'arma_curva',
  'arma_azur',
  'guante_hierro',
  'guante_acero',
  'rifle_chispa',
  'rifle_marino',
  'greba_brasa',
  'greba_llama',
  'baston_brisa',
  'baston_clima',
  'sombrero_capitan',
  'abrigo_capa',
  'botas_doradas',
  'amuleto_brujula',
];

export const PETS: Record<PetId, PetDef> = {
  mono: { id: 'mono', name: 'Mono Pirata', desc: 'Salta tras de ti y recoge Berries.', color: '#92400e', accent: '#fde68a', bonusLabel: '+15% XP', xpBonus: 0.15, critBonus: 0, priceBerries: 700, priceRubies: 0 },
  loro: { id: 'loro', name: 'Loro Dorado', desc: 'Vuela junto a ti recogiendo Berries.', color: '#eab308', accent: '#ef4444', bonusLabel: '+8% Crítico', xpBonus: 0, critBonus: 0.08, priceBerries: 1400, priceRubies: 0 },
  mini_rey: { id: 'mini_rey', name: 'Mini-Rey Marino', desc: 'Leyenda bebé con bono doble.', color: '#0284c7', accent: '#f8fafc', bonusLabel: '+20% XP · +10% Crít.', xpBonus: 0.2, critBonus: 0.1, priceBerries: 0, priceRubies: 25 },
};

// ============================================================
// DISCÍPULO / GRUMETE APRENDIZ (Normal & Legendarios NRO)
// ============================================================
export const DISCIPLE_POWER_THRESHOLDS = [2000, 150000, 1500000, 20000000] as const;
export const DISCIPLE_EQUIP_SLOTS: { key: DiscipleEquipSlot; label: string; itemSlot: EquipSlot }[] = [
  { key: 'arma', label: 'Arma', itemSlot: 'arma' },
  { key: 'sombrero', label: 'Sombrero', itemSlot: 'sombrero' },
  { key: 'abrigo', label: 'Abrigo', itemSlot: 'abrigo' },
  { key: 'botas', label: 'Botas', itemSlot: 'botas' },
  { key: 'accesorio', label: 'Accesorio', itemSlot: 'amuleto' },
];

export function discipleEquipSlotFromItemSlot(slot?: EquipSlot): DiscipleEquipSlot | null {
  if (!slot) return null;
  if (slot === 'amuleto') return 'accesorio';
  if (slot === 'arma' || slot === 'sombrero' || slot === 'abrigo' || slot === 'botas') return slot;
  return null;
}

export const DISCIPLE_TIER_META: Record<
  DiscipleTier,
  {
    id: DiscipleTier;
    label: string;
    shortBadge: string;
    title: string;
    expMult: number;
    duoShare: number;
    borderColor: string;
    badgeBg: string;
    badgeText: string;
    auraPrimary: string;
    auraSecondary: string;
    scale: number;
    passiveTitle: string;
    passiveDesc: string;
  }
> = {
  NORMAL: {
    id: 'NORMAL',
    label: 'Normal',
    shortBadge: 'NORMAL',
    title: 'Grumete Aprendiz',
    expMult: 1.0,
    duoShare: 0.3,
    borderColor: '#38bdf8',
    badgeBg: '#0c2d48',
    badgeText: '#bae6fd',
    auraPrimary: '#38bdf8',
    auraSecondary: '#fde047',
    scale: 0.85,
    passiveTitle: 'Espíritu Aprendiz',
    passiveDesc: 'Crecimiento estándar (100% EXP). Fusión Dúo transfiere 30% de sus stats.',
  },
  LEGENDARY_MYTHIC: {
    id: 'LEGENDARY_MYTHIC',
    label: 'Legendario · Linaje D.',
    shortBadge: 'LINAJE D. +25% EXP',
    title: 'Aprendiz de Yonko · Linaje D.',
    expMult: 1.25,
    duoShare: 0.45,
    borderColor: '#fbbf24',
    badgeBg: '#422006',
    badgeText: '#fef08a',
    auraPrimary: '#fde047',
    auraSecondary: '#38bdf8',
    scale: 0.87,
    passiveTitle: 'Voluntad D. & Apetito Místico',
    passiveDesc: '+25% Poder/Potencial · +15% Stats Base (HP/ATQ/DEF) · Regenera +2% HP y Estamina cada 5s en combate · Fusión Dúo 45%.',
  },
  LEGENDARY_BERSERKER: {
    id: 'LEGENDARY_BERSERKER',
    label: 'Legendario · Haki del Rey',
    shortBadge: 'HAKI DEL REY +25% EXP',
    title: 'Heredero del Haki del Rey',
    expMult: 1.25,
    duoShare: 0.45,
    borderColor: '#22c55e',
    badgeBg: '#052e16',
    badgeText: '#86efac',
    auraPrimary: '#22c55e',
    auraSecondary: '#ef4444',
    scale: 0.95,
    passiveTitle: 'Furia Conquistadora',
    passiveDesc: '+25% Poder/Potencial · +20% Crítico y ATQ Base · Al bajar del 35% HP: +30% vel. y daño por 10s (CD 45s) · Fusión Dúo 45%.',
  },
};

export const DISCIPLE_CLASSES: Record<
  DiscipleClass,
  {
    id: DiscipleClass;
    name: string;
    shortName: string;
    styleRef: string;
    color: string;
    accent: string;
    hairColor: string;
    weaponShape: 'punos' | 'espada' | 'baston';
    mappedClassId: ClassId;
    baseStats: DiscipleStats;
    growth: { hp: number; stamina: number; atk: number; def: number; crit: number };
    desc: string;
  }
> = {
  BRAWLER: {
    id: 'BRAWLER',
    name: 'Luchador Cuerpo a Cuerpo',
    shortName: 'Luchador',
    styleRef: 'Estilo Luffy / Sanji',
    color: '#dc2626',
    accent: '#fbbf24',
    hairColor: '#111827',
    weaponShape: 'punos',
    mappedClassId: 'pugilista',
    baseStats: { maxHp: 340, maxStamina: 100, atk: 32, def: 18, crit: 10 },
    growth: { hp: 38, stamina: 10, atk: 6, def: 3, crit: 1 },
    desc: 'Mayor escalado en HP Máximo y Daño Físico. Domina el combate cercano.',
  },
  SWORDSMAN: {
    id: 'SWORDSMAN',
    name: 'Espadachín / Tirador',
    shortName: 'Espadachín',
    styleRef: 'Estilo Zoro / Usopp',
    color: '#15803d',
    accent: '#e2e8f0',
    hairColor: '#166534',
    weaponShape: 'espada',
    mappedClassId: 'espadachin',
    baseStats: { maxHp: 260, maxStamina: 100, atk: 28, def: 14, crit: 16 },
    growth: { hp: 26, stamina: 15, atk: 5, def: 2, crit: 2 },
    desc: 'Mayor escalado en Estamina y Crítico. Cortes veloces y proyectiles letales.',
  },
  NAVIGATOR: {
    id: 'NAVIGATOR',
    name: 'Navegante / Soporte',
    shortName: 'Navegante',
    styleRef: 'Estilo Nami / Chopper',
    color: '#0284c7',
    accent: '#67e8f9',
    hairColor: '#ea580c',
    weaponShape: 'baston',
    mappedClassId: 'navegante',
    baseStats: { maxHp: 290, maxStamina: 100, atk: 24, def: 16, crit: 12 },
    growth: { hp: 30, stamina: 12, atk: 4, def: 3, crit: 1 },
    desc: 'Escalado balanceado. Su Habilidad 2 y 3 curan HP al Capitán en combate.',
  },
};

export const DISCIPLE_SKILLS: Record<DiscipleClass, DiscipleSkillDef[]> = {
  BRAWLER: [
    { slot: 1, id: 'disc_b_1', name: 'Puño de Grumete', desc: 'Golpe rápido cuerpo a cuerpo.', powerReq: 2000, staminaCost: 2, cooldown: 1.15, range: 115, damageMult: 1.0, color: '#fb923c' },
    { slot: 2, id: 'disc_b_2', name: 'Onda de Choque', desc: 'Lanza un impacto de presión a distancia.', powerReq: 150000, staminaCost: 4, cooldown: 3.4, range: 300, damageMult: 1.55, color: '#f97316', isProjectile: true },
    { slot: 3, id: 'disc_b_3', name: 'Ráfaga Metralleta', desc: 'Lluvia de golpes en área con alto daño.', powerReq: 1500000, staminaCost: 7, cooldown: 6.2, range: 185, damageMult: 2.35, color: '#ef4444', isAoe: true },
    { slot: 4, id: 'disc_b_4', name: 'Aura de Haki', desc: 'Transformación 15s: +45% daño y +30% vel.', powerReq: 20000000, staminaCost: 10, cooldown: 30, range: 180, damageMult: 1.0, color: '#fde047', isTransform: true },
  ],
  SWORDSMAN: [
    { slot: 1, id: 'disc_s_1', name: 'Corte Aprendiz', desc: 'Tajo ágil de espada corta.', powerReq: 2000, staminaCost: 2, cooldown: 1.05, range: 135, damageMult: 1.0, color: '#38bdf8' },
    { slot: 2, id: 'disc_s_2', name: 'Tajo de Viento', desc: 'Proyectil cortante de largo alcance.', powerReq: 150000, staminaCost: 4, cooldown: 3.0, range: 360, damageMult: 1.6, color: '#67e8f9', isProjectile: true },
    { slot: 3, id: 'disc_s_3', name: 'Tempestad Triple', desc: 'Ráfaga circular de cortes críticos.', powerReq: 1500000, staminaCost: 7, cooldown: 5.8, range: 205, damageMult: 2.45, color: '#4ade80', isAoe: true },
    { slot: 4, id: 'disc_s_4', name: 'Hoja Suprema Haki', desc: 'Transformación 15s: +45% daño y +30% vel.', powerReq: 20000000, staminaCost: 10, cooldown: 30, range: 200, damageMult: 1.0, color: '#fde047', isTransform: true },
  ],
  NAVIGATOR: [
    { slot: 1, id: 'disc_n_1', name: 'Chispa Climática', desc: 'Golpe rápido con bastón.', powerReq: 2000, staminaCost: 2, cooldown: 1.2, range: 175, damageMult: 0.95, color: '#38bdf8' },
    { slot: 2, id: 'disc_n_2', name: 'Brisa Curativa', desc: 'Proyectil de viento que cura 10% HP al Capitán.', powerReq: 150000, staminaCost: 5, cooldown: 6.5, range: 340, damageMult: 1.35, color: '#4ade80', isProjectile: true, isHeal: true },
    { slot: 3, id: 'disc_n_3', name: 'Tormenta Bendita', desc: 'Rayos en área + cura 16% HP al Capitán.', powerReq: 1500000, staminaCost: 8, cooldown: 9.0, range: 230, damageMult: 2.0, color: '#67e8f9', isAoe: true, isHeal: true },
    { slot: 4, id: 'disc_n_4', name: 'Trance del Cielo', desc: 'Transformación 15s: +45% daño y +30% vel.', powerReq: 20000000, staminaCost: 10, cooldown: 30, range: 220, damageMult: 1.0, color: '#fde047', isTransform: true },
  ],
};

export const DISCIPLE_RESPAWN_MS = 30_000;

export function formatPowerCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1)}K`;
  return `${Math.round(n)}`;
}

export function createDisciple(forcedClass?: DiscipleClass, tier: DiscipleTier = 'NORMAL'): DiscipleState {
  const classes: DiscipleClass[] = ['BRAWLER', 'SWORDSMAN', 'NAVIGATOR'];
  const classType = forcedClass || classes[Math.floor(Math.random() * classes.length)];
  const cls = DISCIPLE_CLASSES[classType];
  const tierMeta = DISCIPLE_TIER_META[tier];
  const namePool =
    tier === 'LEGENDARY_MYTHIC'
      ? ['Ace D.', 'Garp Jr.', 'Sabo D.', 'Kuma D.']
      : tier === 'LEGENDARY_BERSERKER'
        ? ['Brolyz', 'Kaido Jr.', 'Shanks II', 'Oden Rex']
        : classType === 'BRAWLER'
          ? ['Coby Jr.', 'Riku', 'Taro']
          : classType === 'SWORDSMAN'
            ? ['Kenji', 'Yuki', 'Sora']
            : ['Lina', 'Mika', 'Noa'];
  const chosenName = namePool[Math.floor(Math.random() * namePool.length)];
  const initColor =
    tier === 'LEGENDARY_MYTHIC'
      ? '#eab308'
      : tier === 'LEGENDARY_BERSERKER'
        ? '#15803d'
        : cls.color;
  const initAccent =
    tier === 'LEGENDARY_MYTHIC'
      ? '#38bdf8'
      : tier === 'LEGENDARY_BERSERKER'
        ? '#ef4444'
        : cls.accent;
  const state: DiscipleState = {
    id: `disc_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    name: chosenName,
    classType,
    tier,
    power: 2000,
    potential: 0,
    hp: Math.round(cls.baseStats.maxHp * (tier === 'LEGENDARY_MYTHIC' ? 1.15 : 1)),
    stamina: 100,
    stats: { ...cls.baseStats },
    mode: 'FOLLOW',
    equipment: {},
    color: initColor,
    accent: initAccent,
    hairColor: tier === 'LEGENDARY_BERSERKER' ? '#14532d' : cls.hairColor,
    devilFruit: null,
    autoStat: true,
    respawnUntil: 0,
  };
  const d = computeDiscipleDerived(state, false, false);
  state.hp = d.maxHp;
  state.stamina = d.maxStamina;
  void tierMeta;
  return state;
}

export function getDiscipleUpgradeCost(d: DiscipleState, stat: keyof DiscipleStats): number {
  const cls = DISCIPLE_CLASSES[d.classType];
  const base = cls.baseStats[stat];
  const cur = d.stats[stat];
  const step = Math.max(1, cls.growth[stat === 'maxHp' ? 'hp' : stat === 'maxStamina' ? 'stamina' : stat]);
  const level = Math.max(0, Math.round((cur - base) / step));
  return Math.round((200 + level * 140 + level * level * 45) * (stat === 'crit' ? 1.4 : 1));
}

export const DISCIPLE_STAT_LABELS: Record<keyof DiscipleStats, string> = {
  maxHp: 'HP Máx',
  maxStamina: 'Estamina Máx',
  atk: 'Ataque',
  def: 'Defensa',
  crit: 'Crítico',
};

/**
 * Autonomously chooses the next stat the Disciple wants to upgrade with its Potential,
 * weighted by its class archetype, tier, and current upgrade balance.
 */
export function chooseDiscipleAutoStat(
  d: DiscipleState,
): { stat: keyof DiscipleStats; cost: number; gain: number; label: string } | null {
  const cls = DISCIPLE_CLASSES[d.classType];
  const tier: DiscipleTier = d.tier || 'NORMAL';
  const weights: Record<keyof DiscipleStats, number> =
    d.classType === 'BRAWLER'
      ? { maxHp: 3.1, atk: 3.0, def: 1.9, maxStamina: 1.2, crit: tier === 'LEGENDARY_BERSERKER' ? 2.2 : 1.1 }
      : d.classType === 'SWORDSMAN'
        ? { atk: 3.1, crit: 2.8, maxStamina: 2.1, maxHp: 1.7, def: 1.2 }
        : { maxHp: 2.4, maxStamina: 2.5, def: 2.1, atk: 1.8, crit: 1.3 };

  const candidates: { stat: keyof DiscipleStats; cost: number; gain: number; score: number }[] = [];
  (['maxHp', 'maxStamina', 'atk', 'def', 'crit'] as (keyof DiscipleStats)[]).forEach((stat) => {
    if (stat === 'crit' && d.stats.crit >= 80) return;
    const cost = getDiscipleUpgradeCost(d, stat);
    if (d.potential < cost) return;
    const base = cls.baseStats[stat];
    const step = Math.max(1, cls.growth[stat === 'maxHp' ? 'hp' : stat === 'maxStamina' ? 'stamina' : stat]);
    const level = Math.max(0, Math.round((d.stats[stat] - base) / step));
    // Prefer lower-leveled preferred stats with a touch of personality randomness
    const score = (weights[stat] / (1 + level * 0.24)) * (0.88 + Math.random() * 0.28);
    candidates.push({ stat, cost, gain: step, score });
  });

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  const pick = candidates[0];
  return {
    stat: pick.stat,
    cost: pick.cost,
    gain: pick.gain,
    label: DISCIPLE_STAT_LABELS[pick.stat],
  };
}

export function getDiscipleGearReqOk(d: DiscipleState, it: ItemInstance): { ok: boolean; reason?: string } {
  if (it.kind !== 'equipo') return { ok: false, reason: 'No es equipo.' };
  const targetSlot = discipleEquipSlotFromItemSlot(it.slot);
  if (!targetSlot) return { ok: false, reason: 'Ranura incompatible con Grumete.' };
  const reqPower = Math.max(2000, (it.levelReq || 1) * 400);
  if (d.power < reqPower) {
    return { ok: false, reason: `Requiere ${reqPower.toLocaleString('es-ES')} de Poder (tiene ${Math.round(d.power).toLocaleString('es-ES')}).` };
  }
  const cls = DISCIPLE_CLASSES[d.classType];
  if (it.slot === 'arma' && it.classReq && it.classReq !== cls.mappedClassId) {
    return { ok: false, reason: `Arma de ${CLASSES[it.classReq].name} (Grumete: ${cls.shortName}).` };
  }
  return { ok: true };
}

export function computeDiscipleDerived(
  d: DiscipleState,
  hakiActive = false,
  furiaActive = false,
): { maxHp: number; maxStamina: number; atk: number; def: number; crit: number; speedMult: number } {
  const tier: DiscipleTier = d.tier || 'NORMAL';
  const powerScale = Math.floor(Math.log10(Math.max(1000, d.power) / 1000) * 18);
  let hp = d.stats.maxHp + powerScale * 14;
  let maxStamina = d.stats.maxStamina;
  let atk = d.stats.atk + powerScale * 4.5;
  let def = d.stats.def + powerScale * 1.8;
  let crit = d.stats.crit;

  // Legendary passive base stat bonuses
  if (tier === 'LEGENDARY_MYTHIC') {
    hp *= 1.15;
    atk *= 1.15;
    def *= 1.15;
  } else if (tier === 'LEGENDARY_BERSERKER') {
    atk *= 1.2;
    crit += 20;
  }

  // Sum 5 equipment slots
  (Object.keys(d.equipment || {}) as DiscipleEquipSlot[]).forEach((slot) => {
    const it = d.equipment[slot];
    if (!it) return;
    const mult = 1 + (it.upgradeLevel || 0) * 0.14;
    if (it.atk) atk += Math.round(it.atk * mult);
    if (it.def) def += Math.round(it.def * mult);
    if (it.hp) hp += Math.round(it.hp * mult);
    if (it.mp) maxStamina += Math.round(it.mp * 0.15 * mult);
    if (it.critPct) crit += Math.round(it.critPct * 100);
    if (it.stats) {
      if (it.stats.vitalidad) hp += Math.round(it.stats.vitalidad * 10 * mult);
      if (it.stats.fuerza) atk += Math.round(it.stats.fuerza * 2.2 * mult);
      if (it.stats.agilidad) {
        def += Math.round(it.stats.agilidad * 0.8 * mult);
        crit += Math.round(it.stats.agilidad * 0.35 * mult);
      }
      if (it.stats.espiritu) maxStamina += Math.round(it.stats.espiritu * 0.8 * mult);
    }
  });

  // Apply Disciple Devil Fruit bonus stats (if eaten a fruit!)
  let speedMult = 1;
  const fBonus = d.devilFruit ? DEVIL_FRUITS[d.devilFruit]?.bonusStats : undefined;
  if (fBonus) {
    if (fBonus.hpPct) hp *= 1 + fBonus.hpPct;
    if (fBonus.mpPct) maxStamina *= 1 + fBonus.mpPct * 0.55;
    if (fBonus.atkPct || fBonus.magAtkPct) atk *= 1 + Math.max(fBonus.atkPct || 0, (fBonus.magAtkPct || 0) * 0.85);
    if (fBonus.defPct) def *= 1 + fBonus.defPct;
    if (fBonus.critPct) crit += Math.round(fBonus.critPct * 100);
    if (fBonus.speedPct) speedMult *= 1 + fBonus.speedPct;
  }

  if (hakiActive) {
    atk *= 1.45;
    speedMult *= 1.3;
  }
  if (furiaActive) {
    atk *= 1.3;
    speedMult *= 1.3;
  }

  return {
    maxHp: Math.max(100, Math.round(hp)),
    maxStamina: Math.max(100, Math.round(maxStamina)),
    atk: Math.max(8, Math.round(atk)),
    def: Math.max(2, Math.round(def)),
    crit: Math.min(90, Math.max(0, Math.round(crit))),
    speedMult,
  };
}

export const QUESTS: QuestDef[] = [
  // Isla 1: Villa Molino (6 misiones)
  { id: 'q1_bandidos', zoneId: 'isla_inicio', title: 'Defiende Villa Molino', desc: 'Derrota 10 Bandidos de la montaña.', lore: 'El alcalde Woop pide tu ayuda: los bandidos de Higuma bajaron del monte y están saqueando el puerto.', type: 'matar', targetId: 'bandido_montana', required: 10, exp: 300, berries: 450, rubies: 0, bounty: 600, rewardItem: 'arma_curva', nextId: 'q1_buscar_brujulas' },
  { id: 'q1_buscar_brujulas', zoneId: 'isla_inicio', title: 'Brújulas Robadas', desc: 'Recupera 4 Brújulas Robadas de los Bandidos de la montaña.', lore: 'Los pescadores no pueden zarpar sin sus brújulas. Arrebátaselas a los bandidos del bosque.', type: 'buscar', targetId: 'bandido_montana', required: 4, questItemName: 'Brújula Robada', questItemIcon: '🧭', dropChance: 0.55, exp: 310, berries: 520, rubies: 0, bounty: 680, nextId: 'q1_cofres' },
  { id: 'q1_cofres', zoneId: 'isla_inicio', title: 'Botín de la Costa', desc: 'Recolecta 6 Cofres en Bosque Pirata (zona de combate al este de Villa Molino).', lore: 'Los pescadores escondieron suministros y mapas a lo largo del bosque para que los bandidos no los roben.', type: 'cofres', targetId: 'isla_inicio', required: 6, exp: 320, berries: 600, rubies: 0, bounty: 750, rewardItem: 'sombrero_capitan', nextId: 'q1_buscar_mapas' },
  { id: 'q1_buscar_mapas', zoneId: 'isla_inicio', title: 'Carta de la Costa', desc: 'Encuentra 3 Fragmentos de Mapa que portan los Bandidos.', lore: 'Higuma dividió el mapa de su guarida entre sus secuaces. Reúne los pedazos para acorralarlo.', type: 'buscar', targetId: 'bandido_montana', required: 3, questItemName: 'Fragmento de Mapa', questItemIcon: '🗺️', dropChance: 0.5, exp: 360, berries: 650, rubies: 0, bounty: 820, nextId: 'q1_patrulla' },
  { id: 'q1_patrulla', zoneId: 'isla_inicio', title: 'Limpieza en la Colina', desc: 'Derrota 14 Bandidos más en el camino este.', lore: 'Antes de cruzar al muelle, despeja la guardia personal de Higuma apostada tras el viejo molino.', type: 'matar', targetId: 'bandido_montana', required: 14, exp: 420, berries: 720, rubies: 0, bounty: 900, nextId: 'q1_higuma' },
  { id: 'q1_higuma', zoneId: 'isla_inicio', title: 'Jefe de la Montaña', desc: 'Vence al Jefe Higuma en el extremo este.', lore: 'Higuma se jacta de tener una recompensa de 8 millones. Demuéstrale quién manda en Villa Molino.', type: 'jefe', targetId: 'boss_higuma', required: 1, exp: 650, berries: 1100, rubies: 0, bounty: 2800, rewardItem: 'arma_azur', nextId: 'q2_shell_soldados' },

  // Isla 2: Ciudad Shell (6 misiones)
  { id: 'q2_shell_soldados', zoneId: 'ciudad_shell', title: 'La Tiranía de la Base', desc: 'Derrota 12 Soldados Rasos en Ciudad Shell.', lore: 'Koby confiesa que la Marina obedece por miedo al Capitán Morgan. Debilita su patrulla por toda la ciudad.', type: 'matar', targetId: 'soldado_raso', required: 12, exp: 780, berries: 1200, rubies: 0, bounty: 2200, nextId: 'q2_shell_llaves' },
  { id: 'q2_shell_llaves', zoneId: 'ciudad_shell', title: 'Llaves del Calabozo', desc: 'Consigue 4 Llaves del Cuartel que llevan los Soldados Rasos.', lore: 'Hay prisioneros injustamente encerrados por orden de Morgan. Recupera las llaves de sus guardias.', type: 'buscar', targetId: 'soldado_raso', required: 4, questItemName: 'Llave del Cuartel', questItemIcon: '🗝️', dropChance: 0.55, exp: 820, berries: 1320, rubies: 0, bounty: 2400, nextId: 'q2_shell_cofres' },
  { id: 'q2_shell_cofres', zoneId: 'ciudad_shell', title: 'Arsenales Confiscados', desc: 'Abre 6 Cofres en las calles de Ciudad Shell.', lore: 'El ejército confiscó las pertenencias de los habitantes. Recupera las provisiones selladas.', type: 'cofres', targetId: 'ciudad_shell', required: 6, exp: 860, berries: 1450, rubies: 0, bounty: 2600, nextId: 'q2_shell_insignias' },
  { id: 'q2_shell_insignias', zoneId: 'ciudad_shell', title: 'Insignias de la Base', desc: 'Reúne 5 Insignias de la Marina derrotando Soldados Rasos.', lore: 'Los ciudadanos quieren pruebas de que el régimen del terror se está derrumbando.', type: 'buscar', targetId: 'soldado_raso', required: 5, questItemName: 'Insignia de la Marina', questItemIcon: '🎖️', dropChance: 0.5, exp: 960, berries: 1600, rubies: 0, bounty: 3000, nextId: 'q2_shell_refuerzos' },
  { id: 'q2_shell_refuerzos', zoneId: 'ciudad_shell', title: 'Guardia de la Fortaleza', desc: 'Derrota 16 Soldados Rasos frente a la base naval.', lore: 'Rompe la última formación de la guarnición antes de retar a Morgan cara a cara.', type: 'matar', targetId: 'soldado_raso', required: 16, exp: 1100, berries: 1800, rubies: 0, bounty: 3400, nextId: 'q2_shell_morgan' },
  { id: 'q2_shell_morgan', zoneId: 'ciudad_shell', title: 'Capitán Mano de Hacha', desc: 'Vence a Mano de Hacha Morgan en la fortaleza.', lore: 'Morgan sostiene su hacha gigante frente al cuartel. Liberar Ciudad Shell abrirá la ruta hacia Villa Payaso.', type: 'jefe', targetId: 'boss_morgan', required: 1, exp: 1400, berries: 2100, rubies: 0, bounty: 6800, rewardItem: 'abrigo_capa', nextId: 'q3_buggy_circo' },

  // Isla 3: Villa Payaso (6 misiones)
  { id: 'q3_buggy_circo', zoneId: 'villa_payaso', title: 'Feria del Caos', desc: 'Derrota 12 Piratas Acróbatas en Villa Payaso.', lore: 'Los acróbatas de Buggy convirtieron cada plaza en un campo de batalla. Ábrete paso entre las carpas.', type: 'matar', targetId: 'pirata_acrobata', required: 12, exp: 1350, berries: 2000, rubies: 0, bounty: 4800, nextId: 'q3_buggy_polvora' },
  { id: 'q3_buggy_polvora', zoneId: 'villa_payaso', title: 'Pólvora del Espectáculo', desc: 'Recupera 4 Barriles de Pólvora de los Piratas Acróbatas.', lore: 'Sin pólvora, el cañón especial de Buggy no podrá destruir más casas de Villa Payaso.', type: 'buscar', targetId: 'pirata_acrobata', required: 4, questItemName: 'Barril de Pólvora', questItemIcon: '🧨', dropChance: 0.55, exp: 1420, berries: 2200, rubies: 0, bounty: 5200, nextId: 'q3_buggy_cofres' },
  { id: 'q3_buggy_cofres', zoneId: 'villa_payaso', title: 'El Tesoro del Circo', desc: 'Abre 6 Cofres en Villa Payaso.', lore: 'Boodle asegura que el botín robado a los aldeanos está oculto bajo las plataformas de lona.', type: 'cofres', targetId: 'villa_payaso', required: 6, exp: 1500, berries: 2400, rubies: 0, bounty: 5600, nextId: 'q3_buggy_planos' },
  { id: 'q3_buggy_planos', zoneId: 'villa_payaso', title: 'Secretos de la Bala Buggy', desc: 'Consigue 3 Planos de Bala Buggy derrotando Piratas Acróbatas.', lore: 'Estudia los explosivos del capitán payaso para anticipar sus ataques en el duelo final.', type: 'buscar', targetId: 'pirata_acrobata', required: 3, questItemName: 'Plano Bala Buggy', questItemIcon: '📜', dropChance: 0.5, exp: 1680, berries: 2600, rubies: 0, bounty: 6000, nextId: 'q3_buggy_refuerzos' },
  { id: 'q3_buggy_refuerzos', zoneId: 'villa_payaso', title: 'Prueba de Haki', desc: 'Derrota 16 Piratas Acróbatas (entrena tu poder).', lore: 'El Maestro Ray te observa desde el puerto: fortalece tu espíritu antes de encarar al capitán payaso.', type: 'matar', targetId: 'pirata_acrobata', required: 16, exp: 1850, berries: 2800, rubies: 0, bounty: 6500, nextId: 'q3_buggy_jefe' },
  { id: 'q3_buggy_jefe', zoneId: 'villa_payaso', title: 'El Circo Pirata', desc: 'Vence al Payaso Buggy (requiere Haki o Fruta).', lore: 'Buggy se separa en pedazos para evadir cortes. Recurre a tu poder y recupera la paz de Villa Payaso.', type: 'jefe', targetId: 'boss_buggy', required: 1, exp: 2600, berries: 3500, rubies: 0, bounty: 18000, rewardItem: 'arma_oscura', nextId: 'q4_baratie_asedio' },

  // Isla 4: Baratie (6 misiones)
  { id: 'q4_baratie_asedio', zoneId: 'baratie', title: 'Asedio al Restaurante', desc: 'Derrota 14 Piratas de Krieg en el Baratie.', lore: 'El Chef Zeff defiende el Baratie con su vida. La armada hambrienta de Don Krieg ha abordado la cubierta.', type: 'matar', targetId: 'pirata_krieg', required: 14, exp: 2600, berries: 3600, rubies: 0, bounty: 9500, nextId: 'q4_baratie_recetas' },
  { id: 'q4_baratie_recetas', zoneId: 'baratie', title: 'Recetas del All Blue', desc: 'Recupera 4 Recetas del All Blue de los Piratas de Krieg.', lore: 'Los saqueadores robaron las notas culinarias sagradas de los cocineros. Devuélveselas a Zeff.', type: 'buscar', targetId: 'pirata_krieg', required: 4, questItemName: 'Receta del All Blue', questItemIcon: '📖', dropChance: 0.55, exp: 2750, berries: 3900, rubies: 0, bounty: 10200, nextId: 'q4_baratie_cofres' },
  { id: 'q4_baratie_cofres', zoneId: 'baratie', title: 'Provisiones del Barco', desc: 'Recupera 6 Cofres en el Baratie.', lore: 'Encuentra los ingredientes raros y armas guardadas a lo largo de los decks flotantes.', type: 'cofres', targetId: 'baratie', required: 6, exp: 2900, berries: 4200, rubies: 0, bounty: 11000, nextId: 'q4_baratie_acero' },
  { id: 'q4_baratie_acero', zoneId: 'baratie', title: 'Armadura Dorada', desc: 'Reúne 5 Placas de Acero Dorado de los Piratas de Krieg.', lore: 'Las placas de la flota de Krieg revelan el punto débil de su temible armadura de combate.', type: 'buscar', targetId: 'pirata_krieg', required: 5, questItemName: 'Placa de Acero', questItemIcon: '🛡️', dropChance: 0.5, exp: 3150, berries: 4500, rubies: 0, bounty: 12200, nextId: 'q4_baratie_flota' },
  { id: 'q4_baratie_flota', zoneId: 'baratie', title: 'Muralla de Hierro', desc: 'Derrota 18 Piratas de Krieg en la cubierta este.', lore: 'Los veteranos blindados de Krieg protegen la proa. Despeja el camino para el duelo contra el almirante pirata.', type: 'matar', targetId: 'pirata_krieg', required: 18, exp: 3400, berries: 4800, rubies: 0, bounty: 13500, nextId: 'q4_krieg' },
  { id: 'q4_krieg', zoneId: 'baratie', title: 'Batalla en el Baratie', desc: 'Vence a Don Krieg en la proa del Baratie.', lore: 'Con su armadura dorada repleta de lanzas y cañones, Krieg exige el barco. Defiende el honor del restaurante.', type: 'jefe', targetId: 'boss_krieg', required: 1, exp: 5200, berries: 6500, rubies: 0, bounty: 38000, rewardItem: 'arma_emperador', nextId: 'q5_alabasta_baroque' },

  // Isla 5: Alabasta (6 misiones)
  { id: 'q5_alabasta_baroque', zoneId: 'alabasta', title: 'Sombras en la Arena', desc: 'Derrota 14 Agentes de Baroque Works.', lore: 'La princesa Vivi alerta sobre los agentes infiltrados en las dunas que sabotean la rebelión del reino.', type: 'matar', targetId: 'baroque_agent', required: 14, exp: 9500, berries: 9000, rubies: 0, bounty: 120000, nextId: 'q5_alabasta_sellos' },
  { id: 'q5_alabasta_sellos', zoneId: 'alabasta', title: 'Órdenes de Mr. 0', desc: 'Obtén 5 Sellos de Baroque Works de los Agentes infiltrados.', lore: 'Cada sello contiene el rastro de la conspiración en Alubarna. Entrégalos para desenmascarar a Crocodile.', type: 'buscar', targetId: 'baroque_agent', required: 5, questItemName: 'Sello Baroque', questItemIcon: '🏜️', dropChance: 0.55, exp: 10800, berries: 10200, rubies: 0, bounty: 150000, nextId: 'q5_alabasta_dugong' },
  { id: 'q5_alabasta_dugong', zoneId: 'alabasta', title: 'Duelo con los Dugongs', desc: 'Derrota 14 Kung-Fu Dugongs en el desierto.', lore: 'Estos feroces guerreros del río custodian los antiguos senderos y solo respetan a un auténtico maestro de combate.', type: 'matar', targetId: 'kung_fu_dugong', required: 14, exp: 12000, berries: 11500, rubies: 0, bounty: 180000, nextId: 'q5_alabasta_agua' },
  { id: 'q5_alabasta_agua', zoneId: 'alabasta', title: 'Agua del Oasis', desc: 'Consigue 4 Cantimploras de Oasis de los Kung-Fu Dugongs.', lore: 'Los rebeldes marchan bajo un sol implacable. Consigue agua fresca para resistir el poder seco de la Suna Suna.', type: 'buscar', targetId: 'kung_fu_dugong', required: 4, questItemName: 'Cantimplora de Oasis', questItemIcon: '💧', dropChance: 0.55, exp: 12800, berries: 12200, rubies: 0, bounty: 200000, nextId: 'q5_alabasta_cofres' },
  { id: 'q5_alabasta_cofres', zoneId: 'alabasta', title: 'Reliquias de las Pirámides', desc: 'Abre 6 Cofres en el desierto de Alabasta.', lore: 'Bajo la tormenta de arena yacen cofres reales olvidados desde hace siglos. Recógelos antes que Crocodile.', type: 'cofres', targetId: 'alabasta', required: 6, exp: 13500, berries: 13000, rubies: 0, bounty: 220000, nextId: 'q5_crocodile' },
  { id: 'q5_crocodile', zoneId: 'alabasta', title: 'Tormenta en Alabasta', desc: 'Derrota a Sir Crocodile (Nv.65 · Usa Haki H).', lore: 'Sir Crocodile domina la arena con su fruta Logia. Desata tu Haki de Armadura para devolver la lluvia al reino.', type: 'jefe', targetId: 'boss_crocodile', required: 1, exp: 52000, berries: 30000, rubies: 0, bounty: 15000000, nextId: 'q6_skypiea_shandia' },

  // Isla 6: Skypiea (6 misiones)
  { id: 'q6_skypiea_shandia', zoneId: 'skypiea', title: 'Guerreros del Cielo', desc: 'Derrota 14 Guerreros Shandia en Skypiea.', lore: 'Tras ascender por el Knock Up Stream, los Shandia te ven como un intruso. Demuestra tu valía en las nubes.', type: 'matar', targetId: 'guerrero_shandia', required: 14, exp: 26000, berries: 21000, rubies: 0, bounty: 420000, nextId: 'q6_skypiea_dials' },
  { id: 'q6_skypiea_dials', zoneId: 'skypiea', title: 'Dials Ancestrales', desc: 'Recolecta 5 Dials Ancestrales que sueltan los Guerreros Shandia.', lore: 'Conis asegura que los Dials de Shandora guardan la energía del cielo y fortalecerán tu equipo antes del juicio.', type: 'buscar', targetId: 'guerrero_shandia', required: 5, questItemName: 'Dial Ancestral', questItemIcon: '🐚', dropChance: 0.5, exp: 29000, berries: 23500, rubies: 0, bounty: 500000, nextId: 'q6_skypiea_sacerdotes' },
  { id: 'q6_skypiea_sacerdotes', zoneId: 'skypiea', title: 'Juicio de los Sacerdotes', desc: 'Derrota 14 Sacerdotes del Cielo.', lore: 'Conis advierte que los siervos de Enel vigilan cada plataforma celestial para castigar a los navegantes.', type: 'matar', targetId: 'sacerdote_cielo', required: 14, exp: 32000, berries: 26000, rubies: 0, bounty: 580000, nextId: 'q6_skypiea_perlas' },
  { id: 'q6_skypiea_perlas', zoneId: 'skypiea', title: 'Perlas del Mantra', desc: 'Obtén 4 Perlas de Nube de los Sacerdotes del Cielo.', lore: 'Cada perla resuena con el poder del santuario de Upper Yard. Reúnelas para abrir el camino al Arca Maxim.', type: 'buscar', targetId: 'sacerdote_cielo', required: 4, questItemName: 'Perla de Nube', questItemIcon: '☁️', dropChance: 0.5, exp: 34000, berries: 28000, rubies: 0, bounty: 660000, nextId: 'q6_skypiea_cofres' },
  { id: 'q6_skypiea_cofres', zoneId: 'skypiea', title: 'Oro de la Ciudad Perdida', desc: 'Abre 6 Cofres en las nubes de Skypiea.', lore: 'El oro ancestral de Shandora brilla entre las ruinas flotantes. Reúnelo antes de desafiar al tirano del rayo.', type: 'cofres', targetId: 'skypiea', required: 6, exp: 36000, berries: 30000, rubies: 0, bounty: 750000, nextId: 'q6_enel' },
  { id: 'q6_enel', zoneId: 'skypiea', title: 'Juicio en Skypiea', desc: 'Derrota a Dios Enel (Nv.85 · Usa Haki H).', lore: 'Con su fruta Goro Goro y Haki de Observación, Enel planea destruir Skypiea. Haz sonar la campana dorada.', type: 'jefe', targetId: 'boss_enel', required: 1, exp: 125000, berries: 70000, rubies: 0, bounty: 40000000, nextId: 'q7_mf_vice' },

  // Isla 7: Marineford (6 misiones)
  { id: 'q7_mf_vice', zoneId: 'marineford', title: 'Muralla de la Marina', desc: 'Derrota 14 Vicealmirantes en Marineford.', lore: 'El almirante Sengoku movilizó a toda la élite naval. Rompe la primera línea de defensa en los muelles helados.', type: 'matar', targetId: 'vicealmirante', required: 14, exp: 58000, berries: 42000, rubies: 0, bounty: 1200000, nextId: 'q7_mf_denden' },
  { id: 'q7_mf_denden', zoneId: 'marineford', title: 'Órdenes del Almirantazgo', desc: 'Intercepta 4 Den Den Mushi de Guerra de los Vicealmirantes.', lore: 'Cortar las comunicaciones del Cuartel General te dará la ventaja táctica antes de asaltar la plaza.', type: 'buscar', targetId: 'vicealmirante', required: 4, questItemName: 'Den Den Mushi', questItemIcon: '🐌', dropChance: 0.5, exp: 63000, berries: 47000, rubies: 0, bounty: 1400000, nextId: 'q7_mf_pacifista' },
  { id: 'q7_mf_pacifista', zoneId: 'marineford', title: 'Amenaza Pacifista', desc: 'Destruye 14 Pacifistas PX en la plaza.', lore: 'Las armas humanas creadas por Vegapunk barren el campo con láseres. No te detengas ni un segundo.', type: 'matar', targetId: 'pacifista', required: 14, exp: 68000, berries: 52000, rubies: 0, bounty: 1600000, nextId: 'q7_mf_nucleos' },
  { id: 'q7_mf_nucleos', zoneId: 'marineford', title: 'Núcleos de Vegapunk', desc: 'Extrae 4 Núcleos PX de los Pacifistas destruidos.', lore: 'Los núcleos de energía contienen el secreto de los láseres navales. Reúnelos como prueba de tu victoria.', type: 'buscar', targetId: 'pacifista', required: 4, questItemName: 'Núcleo PX', questItemIcon: '⚛️', dropChance: 0.5, exp: 72000, berries: 56000, rubies: 0, bounty: 1850000, nextId: 'q7_mf_cofres' },
  { id: 'q7_mf_cofres', zoneId: 'marineford', title: 'Secretos del Cuartel', desc: 'Abre 6 Cofres en Marineford.', lore: 'Entre los muros de hielo y el laboratorio secreto se ocultan tesoros navales indispensables para la batalla final.', type: 'cofres', targetId: 'marineford', required: 6, exp: 76000, berries: 60000, rubies: 0, bounty: 2100000, nextId: 'q7_akainu' },
  { id: 'q7_akainu', zoneId: 'marineford', title: 'Guerra de Marineford', desc: 'Derrota al Almirante Akainu (Nv.100).', lore: 'El puño de magma que forjó la justicia absoluta te espera al final del bastión. Conquista la Gran Línea.', type: 'jefe', targetId: 'boss_akainu', required: 1, exp: 280000, berries: 180000, rubies: 0, bounty: 100000000 },
];

export const FIRST_ISLAND_SAFE_ZONE: ZoneId = 'puerto_molino';

function computeStoryQuestSignature(): string {
  const raw = QUESTS.filter((q) => !q.isDaily)
    .map((q) => `${q.id}:${q.zoneId}:${q.type}:${q.required}:${q.targetId}`)
    .join('|');
  // Deterministic 32-bit FNV-1a hash so any story quest change updates this automatically
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `sq_${QUESTS.filter((q) => !q.isDaily).length}_${(hash >>> 0).toString(16)}`;
}

export const STORY_QUEST_SIGNATURE = computeStoryQuestSignature();

export function applyStoryQuestMigration(p: PlayerData): {
  player: PlayerData;
  relocated: boolean;
  reason?: 'story_updated' | 'zone_locked';
} {
  const questStates: Record<string, QuestState> =
    p.questStates && typeof p.questStates === 'object' ? { ...p.questStates } : {};

  let activeQuestId = p.activeQuestId;
  const invalidOrClaimed =
    !activeQuestId ||
    !QUESTS.some((q) => q.id === activeQuestId) ||
    Boolean(questStates[activeQuestId]?.claimed);
  if (invalidOrClaimed) {
    const firstUnclaimed = QUESTS.find((q) => !q.isDaily && !questStates[q.id]?.claimed);
    activeQuestId = firstUnclaimed ? firstUnclaimed.id : null;
    if (firstUnclaimed && !questStates[firstUnclaimed.id]) {
      questStates[firstUnclaimed.id] = {
        id: firstUnclaimed.id,
        progress: 0,
        done: false,
        claimed: false,
      };
    }
  }

  const normalized: PlayerData = {
    ...p,
    questStates,
    activeQuestId,
  };

  const versionChanged = p.storyQuestVersion !== STORY_QUEST_SIGNATURE;
  const currentZone = ZONE_MAP[normalized.zoneId];
  const zoneLocked = !currentZone || !getZoneUnlockStatus(normalized, normalized.zoneId).unlocked;

  if (versionChanged || zoneLocked) {
    const firstSafe = ZONE_MAP[FIRST_ISLAND_SAFE_ZONE] || ZONES[0];
    return {
      player: {
        ...normalized,
        zoneId: firstSafe.id,
        lastSafeZoneId: firstSafe.id,
        x: 340,
        y: firstSafe.groundY,
        storyQuestVersion: STORY_QUEST_SIGNATURE,
      },
      relocated: true,
      reason: versionChanged ? 'story_updated' : 'zone_locked',
    };
  }

  return {
    player: {
      ...normalized,
      storyQuestVersion: STORY_QUEST_SIGNATURE,
    },
    relocated: false,
  };
}

export function upgradeConfig(nextLvl: number): { chance: number; berries: number; stones: number } {
  const chance = Math.max(0.14, Number((0.96 - (nextLvl - 1) * 0.062).toFixed(2)));
  return {
    chance,
    berries: 320 + nextLvl * nextLvl * 115,
    stones: Math.max(1, Math.ceil(nextLvl / 3)),
  };
}

let itemCounter = 1;
export function makeItem(templateId: string, qty = 1, upgradeLevel = 0): ItemInstance {
  const tpl = ITEM_TEMPLATES[templateId];
  return {
    ...tpl,
    uid: `${templateId}_${Date.now()}_${itemCounter++}`,
    qty,
    upgradeLevel: tpl.kind === 'equipo' ? upgradeLevel : undefined,
  };
}

export function generateDailyQuest(zoneId: ZoneId): QuestDef {
  const combatId = getPairedCombatZone(zoneId);
  const z = ZONE_MAP[combatId] || COMBAT_ZONES[0];
  const en = ENEMIES[z.enemyIds[0]];
  return {
    id: `daily_${combatId}_${Date.now()}`,
    zoneId: combatId,
    title: `Contrato: ${en.name} Élite`,
    desc: `Derrota 6 ${en.name} en ${z.name} para cobrar recompensa.`,
    type: 'matar',
    targetId: en.id,
    required: 6,
    exp: en.exp * 5,
    berries: 420 + en.level * 35,
    rubies: 0,
    bounty: 900 + en.level * 110,
    isDaily: true,
  };
}

export function getTotalStats(p: PlayerData): BaseStats {
  const s: BaseStats = { ...p.stats };
  let spiritPct = 0;
  let strDefPct = 0;
  for (const slot of Object.keys(p.equipment) as EquipSlot[]) {
    const it = p.equipment[slot];
    if (!it) continue;
    if (it.spiritPct) spiritPct += it.spiritPct;
    if (it.strDefPct) strDefPct += it.strDefPct;
    if (!it.stats) continue;
    const mult = 1 + (it.upgradeLevel || 0) * 0.14;
    if (it.stats.fuerza) s.fuerza += Math.round(it.stats.fuerza * mult);
    if (it.stats.agilidad) s.agilidad += Math.round(it.stats.agilidad * mult);
    if (it.stats.vitalidad) s.vitalidad += Math.round(it.stats.vitalidad * mult);
    if (it.stats.espiritu) s.espiritu += Math.round(it.stats.espiritu * mult);
  }
  if (spiritPct > 0) s.espiritu = Math.round(s.espiritu * (1 + spiritPct));
  if (strDefPct > 0) s.fuerza = Math.round(s.fuerza * (1 + strDefPct));
  return s;
}

export function computeDerived(p: PlayerData): DerivedStats {
  const s = getTotalStats(p);
  const rank = getBountyRank(p.bounty);
  let gearAtk = 0;
  let gearDef = 0;
  let gearHp = 0;
  let gearMp = 0;
  let atkPct = 0;
  let magAtkPct = 0;
  let speedPct = 0;
  let strDefPct = 0;
  let critPct = 0;
  for (const slot of Object.keys(p.equipment) as EquipSlot[]) {
    const it = p.equipment[slot];
    if (!it) continue;
    const mult = 1 + (it.upgradeLevel || 0) * 0.14;
    if (it.atk) gearAtk += Math.round(it.atk * mult);
    if (it.def) gearDef += Math.round(it.def * mult);
    if (it.hp) gearHp += Math.round(it.hp * mult);
    if (it.mp) gearMp += Math.round(it.mp * mult);
    if (it.atkPct) atkPct += it.atkPct;
    if (it.magAtkPct) magAtkPct += it.magAtkPct;
    if (it.speedPct) speedPct += it.speedPct;
    if (it.strDefPct) strDefPct += it.strDefPct;
    if (it.critPct) critPct += it.critPct;
  }
  // Duo Fusion (Formación Dúo Pirata): +30% Normal / +45% Legendario of Disciple's total stats!
  let duoHp = 0;
  let duoAtk = 0;
  let duoDef = 0;
  let duoCrit = 0;
  const duoActive = Boolean(p.disciple?.duoActiveUntil && p.disciple.duoActiveUntil > Date.now());
  if (duoActive && p.disciple) {
    const share = DISCIPLE_TIER_META[p.disciple.tier || 'NORMAL'].duoShare;
    const dd = computeDiscipleDerived(p.disciple, false, false);
    duoHp = Math.round(dd.maxHp * share);
    duoAtk = Math.round(dd.atk * share);
    duoDef = Math.round(dd.def * share);
    duoCrit = (dd.crit / 100) * share;
  }
  const petCrit = p.activePet ? PETS[p.activePet].critBonus : 0;
  const fBonus = p.devilFruit ? DEVIL_FRUITS[p.devilFruit]?.bonusStats : undefined;
  const fruitHpMult = 1 + (fBonus?.hpPct || 0);
  const fruitMpMult = 1 + (fBonus?.mpPct || 0);
  const fruitAtkMult = 1 + (fBonus?.atkPct || 0);
  const fruitMagMult = 1 + (fBonus?.magAtkPct || 0);
  const fruitDefMult = 1 + (fBonus?.defPct || 0);
  const fruitSpdMult = 1 + (fBonus?.speedPct || 0);
  const fruitCrit = fBonus?.critPct || 0;
  const fruitCritDmg = fBonus?.critDmgPct || 0;
  const fruitEvasion = fBonus?.evasionPct || 0;
  const fruitRegen = fBonus?.hpRegenFlat || 0;
  const bountyMult = 1 + rank.bonusPct;
  return {
    maxHp: Math.round((80 + p.level * 18 + s.vitalidad * 14 + gearHp + duoHp) * fruitHpMult),
    maxMp: Math.round((50 + p.level * 10 + s.espiritu * 13 + gearMp) * fruitMpMult),
    physAtk: Math.round((8 + p.level * 2.5 + s.fuerza * 2.6 + gearAtk + duoAtk) * bountyMult * (1 + atkPct) * fruitAtkMult),
    magAtk: Math.round((8 + p.level * 2.5 + s.espiritu * 2.6 + gearAtk * 0.55 + duoAtk * 0.65) * bountyMult * (1 + magAtkPct) * fruitMagMult),
    defense: Math.round((2 + p.level * 1.1 + s.agilidad * 0.9 + gearDef + duoDef) * (1 + strDefPct) * fruitDefMult),
    attackSpeed: Number(((1 + s.agilidad * 0.002) * (1 + speedPct) * fruitSpdMult).toFixed(3)),
    evasion: Math.min(0.5, 0.02 + s.agilidad * 0.0025 + fruitEvasion),
    critChance: Math.min(0.95, 0.08 + s.agilidad * 0.0035 + petCrit + fruitCrit + critPct + duoCrit),
    critDmgMult: Number((1.7 + s.fuerza * 0.005 + fruitCritDmg).toFixed(3)),
    hpRegen: Number((0.5 + s.vitalidad * 0.12 + fruitRegen).toFixed(1)),
    skillDmgMult: Number((1 + s.espiritu * 0.03).toFixed(3)),
    moveSpeed: Math.min(520, Math.round((235 + s.agilidad * 2.2) * (1 + speedPct) * fruitSpdMult)),
  };
}

export function computePower(p: PlayerData): number {
  const d = computeDerived(p);
  const fruitBonus = p.devilFruit
    ? p.awakenedFruits?.includes(p.devilFruit)
      ? 1800
      : 450
    : 0;
  const hakiBonus = p.hakiUnlocked
    ? [0, 320, 520, 760, 1020, 1300][getArmaduraProgress(p.armaduraXp).stage]
    : 0;
  return Math.round(
    p.level * 18 +
      d.physAtk * 2.4 +
      d.magAtk * 2.1 +
      d.maxHp * 0.28 +
      d.maxMp * 0.25 +
      d.defense * 3.8 +
      d.critChance * 400 +
      fruitBonus +
      hakiBonus,
  );
}

export function expForLevel(level: number): number {
  return Math.floor(250 * Math.pow(Math.max(1, level), 2.25));
}

export function createNewPlayer(
  name: string,
  hairColor: string,
  classId: ClassId,
  avatarStyle: AvatarStyleId = 'sombrero_paja',
): PlayerData {
  const cls = CLASSES[classId];
  const p: PlayerData = {
    name: name.trim() || 'Luffy Jr.',
    hairColor,
    classId,
    avatarStyle,
    level: 1,
    exp: 0,
    expNext: expForLevel(1),
    statPoints: 5,
    stats: { ...cls.baseStats },
    hp: 300,
    mp: 140,
    will: 100,
    fury: 35,
    berries: 250,
    rubies: 0,
    bounty: 0,
    devilFruit: null,
    awakenedFruits: [],
    skills: {},
    hakiUnlocked: false,
    armaduraXp: 0,
    equipment: {
      arma: makeItem(STARTER_WEAPON_BY_CLASS[classId], 1, 0),
      sombrero: makeItem('sombrero_paja', 1, 0),
      abrigo: makeItem('abrigo_lino', 1, 0),
      pantalon: makeItem('pantalon_azul', 1, 0),
      botas: makeItem('botas_cuero', 1, 0),
    },
    inventory: [
      makeItem('pocion_hp', 5),
      makeItem('pocion_mp', 4),
      makeItem('piedra_mejora', 3),
      makeItem('polvo_protector', 1),
    ],
    shipTier: 1,
    shipHp: SHIP_TIERS[1].maxHp,
    ownedPets: [],
    activePet: null,
    disciple: null,
    zoneId: 'puerto_molino',
    lastSafeZoneId: 'puerto_molino',
    x: 340,
    y: 496,
    activeQuestId: 'q1_bandidos',
    dailyQuest: generateDailyQuest('isla_inicio'),
    dailyProgress: 0,
    dailyDone: false,
    questStates: {
      q1_bandidos: { id: 'q1_bandidos', progress: 0, done: false, claimed: false },
    },
    storyQuestVersion: STORY_QUEST_SIGNATURE,
    chestsOpened: [],
  };
  const d = computeDerived(p);
  p.hp = d.maxHp;
  p.mp = d.maxMp;
  return p;
}

export function getZoneAtX(x: number): ZoneDef | null {
  for (const z of ZONES) {
    if (x >= z.startX && x <= z.endX) return z;
  }
  return null;
}

export interface ArmaduraStageDef {
  stage: 1 | 2 | 3 | 4 | 5;
  roman: 'I' | 'II' | 'III' | 'IV' | 'V';
  name: string;
  coverageLabel: string;
  minLevel: number;
  maxLevel: number;
  minXp: number;
  maxXp: number;
  dmgMult: number;
  dmgReduction: number;
  guardBreakMult: number;
  defPen: number;
  willDrainPerSec: number;
  auraColor: string;
  auraSecondary: string;
  coatingLabel: string;
}

export const ARMADURA_STAGES: ArmaduraStageDef[] = [
  {
    stage: 1,
    roman: 'I',
    name: 'Arma Imbuida',
    coverageLabel: 'Solo tu arma',
    minLevel: 1,
    maxLevel: 19,
    minXp: 0,
    maxXp: 1500,
    dmgMult: 1.12,
    dmgReduction: 0.05,
    guardBreakMult: 1.35,
    defPen: 0,
    willDrainPerSec: 6.2,
    auraColor: '#9333ea',
    auraSecondary: '#c084fc',
    coatingLabel: 'Endurecimiento inicial en tu arma o puños.',
  },
  {
    stage: 2,
    roman: 'II',
    name: 'Puños y Antebrazos',
    coverageLabel: 'Arma + Brazos',
    minLevel: 20,
    maxLevel: 44,
    minXp: 1500,
    maxXp: 5500,
    dmgMult: 1.18,
    dmgReduction: 0.1,
    guardBreakMult: 1.6,
    defPen: 0.02,
    willDrainPerSec: 5.8,
    auraColor: '#a855f7',
    auraSecondary: '#d8b4fe',
    coatingLabel: 'Cubre tus antebrazos y manos con aura violeta.',
  },
  {
    stage: 3,
    roman: 'III',
    name: 'Coraza Parcial',
    coverageLabel: 'Arma + Brazos + Torso',
    minLevel: 45,
    maxLevel: 69,
    minXp: 5500,
    maxXp: 13000,
    dmgMult: 1.25,
    dmgReduction: 0.16,
    guardBreakMult: 1.9,
    defPen: 0.04,
    willDrainPerSec: 5.2,
    auraColor: '#7e22ce',
    auraSecondary: '#e879f9',
    coatingLabel: 'Protege pecho y hombros con aura morada densa.',
  },
  {
    stage: 4,
    roman: 'IV',
    name: 'Cuerpo Completo (Koka)',
    coverageLabel: 'Cuerpo completo',
    minLevel: 70,
    maxLevel: 94,
    minXp: 13000,
    maxXp: 26000,
    dmgMult: 1.33,
    dmgReduction: 0.22,
    guardBreakMult: 2.25,
    defPen: 0.06,
    willDrainPerSec: 4.6,
    auraColor: '#6b21a8',
    auraSecondary: '#e879f9',
    coatingLabel: 'Todo tu cuerpo revestido en acero obsidiana púrpura.',
  },
  {
    stage: 5,
    roman: 'V',
    name: 'Ryuo Púrpura',
    coverageLabel: 'Koka Total + Aura Ryuo',
    minLevel: 95,
    maxLevel: 100,
    minXp: 26000,
    maxXp: 36000,
    dmgMult: 1.42,
    dmgReduction: 0.28,
    guardBreakMult: 2.6,
    defPen: 0.08,
    willDrainPerSec: 4.0,
    auraColor: '#9333ea',
    auraSecondary: '#f0abfc',
    coatingLabel: 'Emisión avanzada de Haki con relámpagos morados.',
  },
];

export function getArmaduraProgress(armaduraXp = 0) {
  const xp = Math.max(0, Math.floor(armaduraXp || 0));
  let stageDef = ARMADURA_STAGES[0];
  for (const s of ARMADURA_STAGES) {
    if (xp >= s.minXp) stageDef = s;
  }
  const nextStageDef = ARMADURA_STAGES.find((s) => s.stage === stageDef.stage + 1) || null;
  const span = Math.max(1, stageDef.maxXp - stageDef.minXp);
  const clampedIn = Math.max(0, Math.min(span, xp - stageDef.minXp));
  const ratio = Math.min(1, clampedIn / span);
  const lvlSpan = Math.max(1, stageDef.maxLevel - stageDef.minLevel + 1);
  const level = Math.min(
    100,
    stageDef.stage === 5 && xp >= stageDef.maxXp
      ? 100
      : stageDef.minLevel + Math.floor(ratio * (lvlSpan - 0.001)),
  );
  return {
    xp,
    level,
    stage: stageDef.stage,
    stageDef,
    nextStageDef,
    xpInStage: clampedIn,
    xpForNextStage: span,
    pctToNextStage: stageDef.stage === 5 && xp >= stageDef.maxXp ? 100 : Math.round(ratio * 100),
    isMaxStage: stageDef.stage === 5,
    isMaxLevel: level >= 100,
  };
}

export const SACRED_WEAPON_BY_CLASS: Record<ClassId, string> = {
  espadachin: 'sagrado_arma_espada',
  pugilista: 'sagrado_arma_guante',
  tirador: 'sagrado_arma_rifle',
  cocinero: 'sagrado_arma_greba',
  navegante: 'sagrado_arma_baston',
};

const ADMIN_STACK_PACK_IDS: readonly string[] = [
  ...KRAKEN_MATERIAL_IDS,
  'esencia_llamas',
  'nucleo_guerra',
  'fragmento_mitico',
  'piedra_mejora',
  'piedra_mejora_2',
  'piedra_mejora_3',
  'polvo_protector',
  'piedra_despertar',
  'plano_maxim',
  'brazalete_vinculo',
  'contrato_grumete',
  'contrato_legendario_d',
  'contrato_legendario_haki',
  'comida_banquete',
  'pocion_hp',
  'pocion_mp',
];

export function needsAdminMaxUnlock(p: PlayerData): boolean {
  const allFruitIds = Object.keys(DEVIL_FRUITS);
  const allPetIds = Object.keys(PETS);
  const storyUnclaimed = QUESTS.some((q) => !q.isDaily && !p.questStates?.[q.id]?.claimed);
  return (
    p.level < MAX_PLAYER_LEVEL ||
    !p.hakiUnlocked ||
    (p.armaduraXp || 0) < 36000 ||
    !p.maximUnlocked ||
    p.shipTier < 4 ||
    (p.awakenedFruits?.length || 0) < allFruitIds.length ||
    (p.ownedPets?.length || 0) < allPetIds.length ||
    storyUnclaimed
  );
}

/**
 * Grants max level (120) and unlocks all game content for a Firestore-verified admin account.
 * Must only be invoked when `cloudAccount.isAdmin === true`.
 */
export function applyAdminMaxUnlock(prev: PlayerData): PlayerData {
  const allFruitIds = Object.keys(DEVIL_FRUITS) as DevilFruitId[];
  const allSkills: Record<string, SkillProgress> = { ...(prev.skills || {}) };
  for (const cls of Object.values(CLASSES)) {
    for (const sk of cls.skills) {
      allSkills[sk.id] = { level: MAX_SKILL_LEVEL, xp: 0 };
    }
  }
  for (const fr of Object.values(DEVIL_FRUITS)) {
    for (const sk of fr.skills) {
      allSkills[sk.id] = { level: MAX_SKILL_LEVEL, xp: 0 };
    }
  }

  const questStates: Record<string, QuestState> = { ...(prev.questStates || {}) };
  for (const q of QUESTS) {
    if (q.isDaily) continue;
    questStates[q.id] = {
      id: q.id,
      progress: q.required,
      done: true,
      claimed: true,
    };
  }

  const weaponTplId = SACRED_WEAPON_BY_CLASS[prev.classId] || 'sagrado_arma_espada';
  const sacredSet: Partial<Record<EquipSlot, ItemInstance>> = {
    arma: makeItem(weaponTplId, 1, 15),
    sombrero: makeItem('sagrado_sombrero', 1, 15),
    abrigo: makeItem('sagrado_abrigo', 1, 15),
    pantalon: makeItem('sagrado_pantalon', 1, 15),
    botas: makeItem('sagrado_botas', 1, 15),
    amuleto: makeItem('sagrado_amuleto', 1, 15),
  };

  const inventory: ItemInstance[] = [];
  for (const tplId of ADMIN_STACK_PACK_IDS) {
    if (inventory.length >= INV_MAX) break;
    if (ITEM_TEMPLATES[tplId]) {
      inventory.push(makeItem(tplId, 99));
    }
  }

  const disciple: DiscipleState = prev.disciple
    ? {
        ...prev.disciple,
        tier: prev.disciple.tier === 'NORMAL' ? 'LEGENDARY_MYTHIC' : prev.disciple.tier || 'LEGENDARY_MYTHIC',
        power: Math.max(prev.disciple.power, 2500000),
        potential: Math.max(prev.disciple.potential, 500000),
        respawnUntil: 0,
      }
    : (() => {
        const d = createDisciple('SWORDSMAN', 'LEGENDARY_MYTHIC');
        d.power = 2500000;
        d.potential = 500000;
        const dd = computeDiscipleDerived(d, false, false);
        d.hp = dd.maxHp;
        d.stamina = dd.maxStamina;
        return d;
      })();

  const next: PlayerData = {
    ...prev,
    level: MAX_PLAYER_LEVEL,
    exp: 0,
    expNext: expForLevel(MAX_PLAYER_LEVEL),
    statPoints: Math.max(prev.statPoints, 250),
    stats: {
      fuerza: Math.max(prev.stats.fuerza, 180),
      agilidad: Math.max(prev.stats.agilidad, 180),
      vitalidad: Math.max(prev.stats.vitalidad, 180),
      espiritu: Math.max(prev.stats.espiritu, 180),
    },
    will: 100,
    fury: 100,
    berries: Math.max(prev.berries, 99_999_999),
    rubies: Math.max(prev.rubies, 99_999),
    bounty: Math.max(prev.bounty, 1_000_000_000),
    devilFruit: prev.devilFruit || 'gura',
    awakenedFruits: allFruitIds,
    skills: allSkills,
    hakiUnlocked: true,
    armaduraXp: 36000,
    equipment: sacredSet,
    inventory,
    shipTier: 4,
    shipHp: SHIP_TIERS[4].maxHp,
    maximUnlocked: true,
    ownedPets: ['mono', 'loro', 'mini_rey'],
    activePet: prev.activePet || 'mini_rey',
    disciple,
    questStates,
    activeQuestId: null,
    storyQuestVersion: STORY_QUEST_SIGNATURE,
  };

  const d = computeDerived(next);
  next.hp = d.maxHp;
  next.mp = d.maxMp;
  return next;
}

// ============================================================
// RELOJ GLOBAL DE 24 HORAS DEL JUEGO Y RUBÍES DIARIOS
// ============================================================
export interface GameClockState {
  hour: number; // 0..23
  minute: number; // 0..59
  formatted: string; // "HH:MM"
  phase: 'alba' | 'dia' | 'ocaso' | 'noche';
  phaseLabel: string;
}

export interface ScheduledGameEventDef {
  id: string;
  name: string;
  startHour: number; // 0..23 inclusive
  endHour: number; // 0..23 exclusive
  desc: string;
  color: string;
}

/** Eventos horarios futuros del mundo (se activarán en sus horas exactas del reloj 24h). */
export const GAME_CLOCK_EVENTS: ScheduledGameEventDef[] = [];

/** 1 hora real = 1 día completo de 24 horas en el juego (2.5 min reales por hora del juego). */
export const GAME_DAY_DURATION_MS = 60 * 60 * 1000;
export const DAILY_RUBY_REWARD = 2;

export function getGameClock(nowMs: number = Date.now()): GameClockState {
  const pos = ((nowMs % GAME_DAY_DURATION_MS) + GAME_DAY_DURATION_MS) % GAME_DAY_DURATION_MS;
  const totalMinutes = Math.floor((pos / GAME_DAY_DURATION_MS) * 24 * 60);
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  const formatted = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const phase: GameClockState['phase'] =
    hour >= 5 && hour < 7
      ? 'alba'
      : hour >= 7 && hour < 18
        ? 'dia'
        : hour >= 18 && hour < 20
          ? 'ocaso'
          : 'noche';
  const phaseLabel =
    phase === 'alba'
      ? 'Alba'
      : phase === 'dia'
        ? 'Día'
        : phase === 'ocaso'
          ? 'Ocaso'
          : 'Noche';
  return { hour, minute, formatted, phase, phaseLabel };
}

export function getActiveScheduledEvents(clock: GameClockState): ScheduledGameEventDef[] {
  return GAME_CLOCK_EVENTS.filter((ev) =>
    ev.startHour <= ev.endHour
      ? clock.hour >= ev.startHour && clock.hour < ev.endHour
      : clock.hour >= ev.startHour || clock.hour < ev.endHour,
  );
}

export function getTodayUtcKey(nowMs: number = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}



