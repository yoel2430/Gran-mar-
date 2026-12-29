import {
  BaseStats,
  BountyRank,
  ClassDef,
  ClassId,
  DerivedStats,
  DevilFruitDef,
  DevilFruitId,
  EnemyTemplate,
  EquipmentItem,
  EquipSlot,
  IslandDef,
  IslandId,
  NpcDef,
  PetDef,
  PetId,
  PlayerSave,
  QuestDef,
  Rarity,
} from './types';

export const RARITY_COLORS: Record<Rarity, string> = {
  comun: '#cbd5e1',
  raro: '#38bdf8',
  epico: '#c084fc',
  legendario: '#fbbf24',
};

export const RARITY_LABELS: Record<Rarity, string> = {
  comun: 'Común',
  raro: 'Raro',
  epico: 'Épico',
  legendario: 'Legendario',
};

export const RARITY_MULT: Record<Rarity, number> = {
  comun: 1,
  raro: 1.35,
  epico: 1.8,
  legendario: 2.5,
};

export const SLOT_LABELS: Record<EquipSlot, string> = {
  arma: 'Arma',
  sombrero: 'Sombrero',
  camisa: 'Camisa',
  pantalon: 'Pantalón',
  botas: 'Botas',
  accesorio: 'Collar/Anillo',
};

export const BOUNTY_RANKS: BountyRank[] = [
  { minBounty: 0, title: 'Grumete Libre', color: '#94a3b8' },
  { minBounty: 1500, title: 'Novato del Mar', color: '#60a5fa' },
  { minBounty: 5000, title: 'Pirata Buscado', color: '#34d399' },
  { minBounty: 15000, title: 'Capitán Temido', color: '#fbbf24' },
  { minBounty: 40000, title: 'Supernova', color: '#f97316' },
  { minBounty: 100000, title: 'Señor del Mar', color: '#ef4444' },
  { minBounty: 250000, title: 'Emperador Pirata', color: '#eab308' },
];

export function getBountyRank(bounty: number): BountyRank {
  let rank = BOUNTY_RANKS[0];
  for (const r of BOUNTY_RANKS) {
    if (bounty >= r.minBounty) rank = r;
  }
  return rank;
}

export const UPGRADE_RATES: Record<number, { chance: number; berries: number; stones: number }> = {
  1: { chance: 0.95, berries: 150, stones: 1 },
  2: { chance: 0.90, berries: 250, stones: 1 },
  3: { chance: 0.80, berries: 400, stones: 2 },
  4: { chance: 0.70, berries: 650, stones: 2 },
  5: { chance: 0.58, berries: 950, stones: 3 },
  6: { chance: 0.45, berries: 1400, stones: 3 },
  7: { chance: 0.35, berries: 2000, stones: 4 },
  8: { chance: 0.25, berries: 3000, stones: 5 },
  9: { chance: 0.18, berries: 4500, stones: 6 },
  10: { chance: 0.12, berries: 7000, stones: 8 },
};

export const CLASS_DEFS: Record<ClassId, ClassDef> = {
  espadachin: {
    id: 'espadachin',
    name: 'Espadachín',
    role: 'Cuerpo a cuerpo rápido',
    weaponLabel: 'Katana',
    primaryColor: '#2563eb',
    accentColor: '#93c5fd',
    attackRange: 3.8,
    attackSpeedBase: 1.25,
    isRanged: false,
    baseStats: { fuerza: 12, agilidad: 11, vitalidad: 9, espiritu: 6 },
    skills: [
      { id: 'esp_1', key: '1', name: 'Corte Cruzado', description: 'Tajo doble de alta velocidad.', mpCost: 10, cooldown: 3.5, range: 4.5, radius: 3.2, damageMult: 1.8, damageType: 'fisico', color: '#60a5fa' },
      { id: 'esp_2', key: '2', name: 'Estocada Relámpago', description: 'Avanza rápido atravesando enemigos.', mpCost: 15, cooldown: 5, range: 7.5, radius: 2.8, damageMult: 2.1, damageType: 'fisico', color: '#38bdf8', dashDist: 6.5 },
      { id: 'esp_3', key: '3', name: 'Torbellino de Acero', description: 'Gira con la espada dañando en área.', mpCost: 22, cooldown: 7, range: 4.8, radius: 5.2, damageMult: 2.35, damageType: 'fisico', color: '#93c5fd', isAoe: true },
      { id: 'esp_4', key: '4', name: 'Postura del Dragón', description: 'Aumenta tu daño de ataque por 8s.', mpCost: 18, cooldown: 14, range: 0, radius: 0, damageMult: 0, damageType: 'fisico', color: '#fbbf24', buffType: 'ataque', buffDuration: 8 },
      { id: 'esp_5', key: '5', name: 'Tajo Lunar', description: 'Onda de filo gigante hacia el frente.', mpCost: 30, cooldown: 11, range: 12, radius: 4.2, damageMult: 3.1, damageType: 'hibrido', color: '#3b82f6', isProjectile: true, isAoe: true },
    ],
  },
  pugilista: {
    id: 'pugilista',
    name: 'Pugilista',
    role: 'Golpes pesados y resistencia',
    weaponLabel: 'Guanteletes',
    primaryColor: '#b91c1c',
    accentColor: '#fca5a5',
    attackRange: 3.3,
    attackSpeedBase: 0.95,
    isRanged: false,
    baseStats: { fuerza: 14, agilidad: 7, vitalidad: 13, espiritu: 4 },
    skills: [
      { id: 'pug_1', key: '1', name: 'Gancho Sísmico', description: 'Golpe brutal que hace temblar el suelo.', mpCost: 10, cooldown: 3.5, range: 3.8, radius: 3.6, damageMult: 1.95, damageType: 'fisico', color: '#f87171', isAoe: true },
      { id: 'pug_2', key: '2', name: 'Embestida Titánica', description: 'Carga frontal con gran impacto.', mpCost: 14, cooldown: 5.5, range: 6.5, radius: 3.2, damageMult: 2.2, damageType: 'fisico', color: '#ef4444', dashDist: 5.5 },
      { id: 'pug_3', key: '3', name: 'Guardia de Hierro', description: 'Reduce daño recibido y cura 12% HP.', mpCost: 20, cooldown: 13, range: 0, radius: 0, damageMult: 0, damageType: 'fisico', color: '#fbbf24', healPct: 0.12, buffType: 'escudo', buffDuration: 7 },
      { id: 'pug_4', key: '4', name: 'Lluvia de Puños', description: 'Ráfaga de golpes demoledores en frente.', mpCost: 24, cooldown: 8, range: 4.5, radius: 4.0, damageMult: 2.65, damageType: 'fisico', color: '#dc2626', isAoe: true },
      { id: 'pug_5', key: '5', name: 'Impacto Cráter', description: 'Salto y golpe de área masivo.', mpCost: 34, cooldown: 12, range: 6.0, radius: 6.5, damageMult: 3.3, damageType: 'fisico', color: '#ea580c', isAoe: true },
    ],
  },
  tirador: {
    id: 'tirador',
    name: 'Tirador',
    role: 'Ataques a distancia',
    weaponLabel: 'Mosquete',
    primaryColor: '#15803d',
    accentColor: '#86efac',
    attackRange: 14,
    attackSpeedBase: 1.15,
    isRanged: true,
    baseStats: { fuerza: 9, agilidad: 13, vitalidad: 8, espiritu: 8 },
    skills: [
      { id: 'tir_1', key: '1', name: 'Disparo Certero', description: 'Bala de alta velocidad y crítico.', mpCost: 10, cooldown: 3, range: 16, radius: 2.2, damageMult: 1.9, damageType: 'fisico', color: '#fde047', isProjectile: true },
      { id: 'tir_2', key: '2', name: 'Ráfaga Triple', description: 'Abanico de proyectiles penetrantes.', mpCost: 16, cooldown: 5, range: 14, radius: 3.5, damageMult: 2.1, damageType: 'fisico', color: '#4ade80', isProjectile: true, isAoe: true },
      { id: 'tir_3', key: '3', name: 'Bomba de Humo', description: 'Explosión que aumenta tu velocidad.', mpCost: 15, cooldown: 10, range: 5, radius: 4.5, damageMult: 1.4, damageType: 'hibrido', color: '#a3e635', buffType: 'velocidad', buffDuration: 6, isAoe: true },
      { id: 'tir_4', key: '4', name: 'Bala Incendiaria', description: 'Proyectil explosivo de pólvora.', mpCost: 22, cooldown: 7.5, range: 15, radius: 4.8, damageMult: 2.7, damageType: 'elemental', color: '#f97316', isProjectile: true, isAoe: true },
      { id: 'tir_5', key: '5', name: 'Cañón Orbital', description: 'Disparo maestro de gran calibre.', mpCost: 32, cooldown: 11.5, range: 18, radius: 5.5, damageMult: 3.4, damageType: 'hibrido', color: '#facc15', isProjectile: true, isAoe: true },
    ],
  },
  cocinero: {
    id: 'cocinero',
    name: 'Cocinero',
    role: 'Patadas ágiles y soporte',
    weaponLabel: 'Grebas',
    primaryColor: '#d97706',
    accentColor: '#fde68a',
    attackRange: 3.6,
    attackSpeedBase: 1.3,
    isRanged: false,
    baseStats: { fuerza: 10, agilidad: 12, vitalidad: 9, espiritu: 7 },
    skills: [
      { id: 'coc_1', key: '1', name: 'Patada Giratoria', description: 'Patada rápida en arco amplio.', mpCost: 9, cooldown: 3.2, range: 4.2, radius: 3.8, damageMult: 1.75, damageType: 'fisico', color: '#fbbf24', isAoe: true },
      { id: 'coc_2', key: '2', name: 'Banquete Vital', description: 'Restaura 28% HP y calma el combate.', mpCost: 22, cooldown: 11, range: 0, radius: 0, damageMult: 0, damageType: 'elemental', color: '#34d399', healPct: 0.28 },
      { id: 'coc_3', key: '3', name: 'Salto Ígneo', description: 'Avanza con patada flameante.', mpCost: 16, cooldown: 5.5, range: 6.5, radius: 3.5, damageMult: 2.25, damageType: 'hibrido', color: '#f97316', dashDist: 6.0, isAoe: true },
      { id: 'coc_4', key: '4', name: 'Especia Picante', description: 'Activa velocidad y fuerza por 7s.', mpCost: 18, cooldown: 13, range: 0, radius: 0, damageMult: 0, damageType: 'elemental', color: '#f59e0b', buffType: 'ataque', buffDuration: 7 },
      { id: 'coc_5', key: '5', name: 'Pierna del Diablo', description: 'Ciclón ardiente de patadas continuas.', mpCost: 30, cooldown: 10.5, range: 5.0, radius: 5.8, damageMult: 3.15, damageType: 'hibrido', color: '#ea580c', isAoe: true },
    ],
  },
  navegante: {
    id: 'navegante',
    name: 'Navegante',
    role: 'Control de clima y área',
    weaponLabel: 'Báculo Clima',
    primaryColor: '#0e7490',
    accentColor: '#67e8f9',
    attackRange: 12,
    attackSpeedBase: 1.05,
    isRanged: true,
    baseStats: { fuerza: 5, agilidad: 10, vitalidad: 8, espiritu: 15 },
    skills: [
      { id: 'nav_1', key: '1', name: 'Rayo Celeste', description: 'Descarga eléctrica al objetivo.', mpCost: 12, cooldown: 3.2, range: 14, radius: 3.0, damageMult: 1.95, damageType: 'elemental', color: '#38bdf8', isProjectile: true },
      { id: 'nav_2', key: '2', name: 'Ráfaga de Viento', description: 'Onda de aire que golpea en área.', mpCost: 16, cooldown: 5.5, range: 8, radius: 5.5, damageMult: 2.0, damageType: 'elemental', color: '#a5f3fc', isAoe: true },
      { id: 'nav_3', key: '3', name: 'Niebla Curativa', description: 'Recupera 22% HP y activa escudo.', mpCost: 24, cooldown: 12.5, range: 0, radius: 0, damageMult: 0, damageType: 'elemental', color: '#2dd4bf', healPct: 0.22, buffType: 'escudo', buffDuration: 6 },
      { id: 'nav_4', key: '4', name: 'Nube de Tormenta', description: 'Truenos continuos alrededor.', mpCost: 26, cooldown: 8.5, range: 9, radius: 6.2, damageMult: 2.8, damageType: 'elemental', color: '#818cf8', isAoe: true },
      { id: 'nav_5', key: '5', name: 'Tempestad Suprema', description: 'Huracán de relámpagos devastador.', mpCost: 36, cooldown: 13, range: 11, radius: 7.5, damageMult: 3.6, damageType: 'elemental', color: '#06b6d4', isAoe: true },
    ],
  },
};

export const DEVIL_FRUITS: Record<DevilFruitId, DevilFruitDef> = {
  mera: {
    id: 'mera',
    name: 'Fruta Mera (Fuego)',
    category: 'Logia',
    description: 'Transforma tus ataques en llamas puras con enorme daño elemental.',
    color: '#ea580c',
    glowColor: '#fdba74',
    passiveBonus: '+6 Espíritu · +3 Fuerza',
    statBonus: { espiritu: 6, fuerza: 3 },
    skills: [
      { id: 'df_mera_q', key: 'Q', name: 'Puño de Fuego', description: 'Lanza una esfera ígnea explosiva.', mpCost: 18, cooldown: 4.5, range: 15, radius: 4.5, damageMult: 2.5, damageType: 'elemental', color: '#f97316', isProjectile: true, isAoe: true },
      { id: 'df_mera_e', key: 'E', name: 'Columna de Llamas', description: 'Pilar volcánico alrededor tuyo.', mpCost: 25, cooldown: 7.5, range: 0, radius: 6.5, damageMult: 2.9, damageType: 'elemental', color: '#ef4444', isAoe: true },
      { id: 'df_mera_r', key: 'R', name: 'Emperador Solar', description: 'Mini sol ardiente de destrucción masiva.', mpCost: 38, cooldown: 14, range: 10, radius: 8.5, damageMult: 4.2, damageType: 'elemental', color: '#facc15', isAoe: true },
    ],
  },
  gomu: {
    id: 'gomu',
    name: 'Fruta Gomu (Goma)',
    category: 'Paramecia',
    description: 'Vuelve tu cuerpo elástico para ataques de largo alcance y gran agilidad.',
    color: '#7c3aed',
    glowColor: '#c4b5fd',
    passiveBonus: '+5 Vitalidad · +4 Agilidad',
    statBonus: { vitalidad: 5, agilidad: 4 },
    skills: [
      { id: 'df_gomu_q', key: 'Q', name: 'Pistola Elástica', description: 'Puñetazo extendido de largo alcance.', mpCost: 14, cooldown: 4, range: 11, radius: 3.2, damageMult: 2.35, damageType: 'fisico', color: '#a78bfa', isProjectile: true },
      { id: 'df_gomu_e', key: 'E', name: 'Látigo de Goma', description: 'Barrido elástico que golpea a todos.', mpCost: 22, cooldown: 6.8, range: 0, radius: 6.8, damageMult: 2.65, damageType: 'fisico', color: '#c084fc', isAoe: true },
      { id: 'df_gomu_r', key: 'R', name: 'Ametralladora Gigante', description: 'Impulso con ráfaga devastadora.', mpCost: 35, cooldown: 13, range: 8, radius: 6.0, damageMult: 3.9, damageType: 'hibrido', color: '#e879f9', dashDist: 5, isAoe: true },
    ],
  },
  inu: {
    id: 'inu',
    name: 'Fruta Inu (Bestia)',
    category: 'Zoan',
    description: 'Despierta instinto salvaje, fuerza física extrema y regeneración.',
    color: '#059669',
    glowColor: '#6ee7b7',
    passiveBonus: '+6 Fuerza · +4 Vitalidad',
    statBonus: { fuerza: 6, vitalidad: 4 },
    skills: [
      { id: 'df_inu_q', key: 'Q', name: 'Garra Salvaje', description: 'Corte feral con alto crítico.', mpCost: 14, cooldown: 4, range: 5.5, radius: 4.0, damageMult: 2.45, damageType: 'fisico', color: '#34d399', dashDist: 4, isAoe: true },
      { id: 'df_inu_e', key: 'E', name: 'Aullido Alfa', description: 'Cura 24% HP y eleva tu ataque.', mpCost: 22, cooldown: 12, range: 0, radius: 5.5, damageMult: 1.5, damageType: 'hibrido', color: '#10b981', healPct: 0.24, buffType: 'ataque', buffDuration: 8, isAoe: true },
      { id: 'df_inu_r', key: 'R', name: 'Furia de la Bestia', description: 'Salto bestial con onda de choque.', mpCost: 34, cooldown: 13, range: 7, radius: 7.5, damageMult: 4.0, damageType: 'fisico', color: '#fbbf24', isAoe: true },
    ],
  },
};

export const PET_DEFS: Record<PetId, PetDef> = {
  loro_dorado: {
    id: 'loro_dorado',
    name: 'Loro Dorado',
    description: 'Vuela junto a ti y recoge Berries desde gran distancia.',
    primaryColor: '#eab308',
    accentColor: '#dc2626',
    lootRange: 10,
    priceBerries: 800,
    priceRubies: 0,
    statBonus: { agilidad: 3, espiritu: 2 },
    bonusLabel: '+3 Agilidad · +2 Espíritu',
  },
  cachorro_marino: {
    id: 'cachorro_marino',
    name: 'Cachorro Marino',
    description: 'Compañero fiel que fortalece tu vitalidad y defensa.',
    primaryColor: '#38bdf8',
    accentColor: '#f8fafc',
    lootRange: 11,
    priceBerries: 1800,
    priceRubies: 0,
    statBonus: { vitalidad: 5, fuerza: 2 },
    bonusLabel: '+5 Vitalidad · +2 Fuerza',
  },
  zorro_fuego: {
    id: 'zorro_fuego',
    name: 'Zorro Ígneo',
    description: 'Zorro místico que potencia tu daño elemental.',
    primaryColor: '#f97316',
    accentColor: '#fef08a',
    lootRange: 13,
    priceBerries: 0,
    priceRubies: 25,
    statBonus: { espiritu: 7, agilidad: 4 },
    bonusLabel: '+7 Espíritu · +4 Agilidad',
  },
  mini_kraken: {
    id: 'mini_kraken',
    name: 'Mini Kraken',
    description: 'Leyenda de los mares con bonificación total.',
    primaryColor: '#7c3aed',
    accentColor: '#38bdf8',
    lootRange: 16,
    priceBerries: 0,
    priceRubies: 45,
    statBonus: { fuerza: 6, agilidad: 6, vitalidad: 6, espiritu: 6 },
    bonusLabel: '+6 Todas las estadísticas',
  },
};

export const ISLAND_DEFS: IslandDef[] = [
  {
    id: 'villa_inicio',
    name: 'Isla Villa Inicio',
    subtitle: 'Puerto tranquilo de nuevos piratas',
    levelRange: 'Nv. 1 - 6',
    centerX: 0,
    centerZ: 0,
    radius: 56,
    maxHeight: 2.2,
    theme: 'villa',
    dockPos: { x: 0, z: 54, angle: 0 },
    boatSpawn: { x: 0, z: 68, angle: Math.PI },
    duelZone: { x: 26, z: -22, radius: 13 },
    bossTemplateId: 'boss_barbaroja',
    enemyTemplateIds: ['bandido_novato', 'pirata_aprendiz'],
  },
  {
    id: 'isla_arena',
    name: 'Isla Arena',
    subtitle: 'Desierto antiguo de tesoros ocultos',
    levelRange: 'Nv. 5 - 12',
    centerX: 165,
    centerZ: 120,
    radius: 62,
    maxHeight: 3.1,
    theme: 'arena',
    dockPos: { x: 118, z: 88, angle: -Math.PI * 0.65 },
    boatSpawn: { x: 105, z: 79, angle: Math.PI * 0.35 },
    duelZone: { x: 168, z: 100, radius: 13 },
    bossTemplateId: 'boss_escorpion',
    enemyTemplateIds: ['bandido_desierto', 'pirata_arenas'],
  },
  {
    id: 'isla_marina',
    name: 'Isla Marina',
    subtitle: 'Fortaleza naval de la justicia',
    levelRange: 'Nv. 10 - 20',
    centerX: -165,
    centerZ: 125,
    radius: 60,
    maxHeight: 2.8,
    theme: 'marina',
    dockPos: { x: -118, z: 92, angle: Math.PI * 0.65 },
    boatSpawn: { x: -105, z: 82, angle: -Math.PI * 0.35 },
    duelZone: { x: -160, z: 145, radius: 13 },
    bossTemplateId: 'boss_comodoro',
    enemyTemplateIds: ['soldado_marina', 'oficial_marina'],
  },
];

export const NPC_DEFS: NpcDef[] = [
  {
    id: 'npc_capitan_misiones',
    name: 'Capitán Morgan',
    title: 'Misiones',
    role: 'misiones',
    islandId: 'villa_inicio',
    x: -7,
    z: 20,
    angle: 0.4,
    color: '#1e3a8a',
    accentColor: '#fbbf24',
    greeting: '¡Bienvenido al Gran Mar! Completa misiones para ganar Berries y fama.',
  },
  {
    id: 'npc_herrero',
    name: 'Herrero Garp',
    title: 'Herrero (+1 a +10)',
    role: 'herrero',
    islandId: 'villa_inicio',
    x: 11,
    z: 18,
    angle: -0.5,
    color: '#7c2d12',
    accentColor: '#fb923c',
    greeting: 'Tráeme Berries y Piedras de Mejora. Haré brillar tu acero.',
  },
  {
    id: 'npc_mercader',
    name: 'Mercader Nami',
    title: 'Tienda y Frutas',
    role: 'mercader',
    islandId: 'villa_inicio',
    x: -14,
    z: 8,
    angle: 0.9,
    color: '#0f766e',
    accentColor: '#fde047',
    greeting: 'Pociones, equipo inicial y Frutas del Diablo recién pescadas.',
  },
  {
    id: 'npc_duelo',
    name: 'Árbitro Zoro',
    title: 'Arena PvP',
    role: 'duelo',
    islandId: 'villa_inicio',
    x: 20,
    z: -16,
    angle: 2.3,
    color: '#4c1d95',
    accentColor: '#e879f9',
    greeting: 'En el círculo de la arena puedes retar a duelo 1v1 a otros piratas.',
  },
  {
    id: 'npc_mercader_arena',
    name: 'Bazar Ahmed',
    title: 'Mercader del Desierto',
    role: 'mercader',
    islandId: 'isla_arena',
    x: 140,
    z: 108,
    angle: -2.2,
    color: '#b45309',
    accentColor: '#fde68a',
    greeting: 'El calor de Isla Arena agota rápido. ¡Lleva pociones!',
  },
  {
    id: 'npc_misiones_arena',
    name: 'Exploradora Vivi',
    title: 'Misiones',
    role: 'misiones',
    islandId: 'isla_arena',
    x: 148,
    z: 116,
    angle: -2.0,
    color: '#0284c7',
    accentColor: '#fef08a',
    greeting: 'El Sultán Escorpión terroriza las dunas. Ayúdanos a vencerlo.',
  },
  {
    id: 'npc_herrero_marina',
    name: 'Armero Smoker',
    title: 'Herrero Naval',
    role: 'herrero',
    islandId: 'isla_marina',
    x: -145,
    z: 112,
    angle: 2.1,
    color: '#334155',
    accentColor: '#38bdf8',
    greeting: 'Solo las armas mejoradas perforan la armadura del Comodoro.',
  },
  {
    id: 'npc_misiones_marina',
    name: 'Informante Tashigi',
    title: 'Misiones',
    role: 'misiones',
    islandId: 'isla_marina',
    x: -152,
    z: 104,
    angle: 1.9,
    color: '#1d4ed8',
    accentColor: '#f8fafc',
    greeting: 'Esta fortaleza protege el mayor botín del archipiélago.',
  },
];

export const ENEMY_TEMPLATES: Record<string, EnemyTemplate> = {
  bandido_novato: {
    id: 'bandido_novato',
    name: 'Bandido de la Costa',
    islandId: 'villa_inicio',
    isBoss: false,
    level: 2,
    maxHp: 110,
    atk: 11,
    def: 3,
    expReward: 48,
    berryReward: 75,
    bountyReward: 220,
    rubyChance: 0.08,
    stoneChance: 0.25,
    speed: 4.5,
    attackRange: 2.6,
    aggroRange: 13,
    color: '#7f1d1d',
    accentColor: '#f59e0b',
    scale: 1,
    respawnSec: 9,
  },
  pirata_aprendiz: {
    id: 'pirata_aprendiz',
    name: 'Pirata Novato',
    islandId: 'villa_inicio',
    isBoss: false,
    level: 3,
    maxHp: 145,
    atk: 14,
    def: 5,
    expReward: 65,
    berryReward: 95,
    bountyReward: 320,
    rubyChance: 0.12,
    stoneChance: 0.3,
    speed: 4.9,
    attackRange: 2.7,
    aggroRange: 14,
    color: '#1e293b',
    accentColor: '#ef4444',
    scale: 1.05,
    respawnSec: 10,
  },
  boss_barbaroja: {
    id: 'boss_barbaroja',
    name: 'Capitán Barba Roja',
    islandId: 'villa_inicio',
    isBoss: true,
    level: 6,
    maxHp: 680,
    atk: 26,
    def: 9,
    expReward: 340,
    berryReward: 620,
    bountyReward: 2800,
    rubyChance: 0.85,
    stoneChance: 1,
    speed: 4.4,
    attackRange: 3.6,
    aggroRange: 18,
    color: '#991b1b',
    accentColor: '#fbbf24',
    scale: 1.75,
    respawnSec: 28,
    aoeRadius: 7.5,
    aoeCooldown: 6.5,
    aoeColor: '#ef4444',
  },
  bandido_desierto: {
    id: 'bandido_desierto',
    name: 'Bandido de las Dunas',
    islandId: 'isla_arena',
    isBoss: false,
    level: 7,
    maxHp: 310,
    atk: 24,
    def: 9,
    expReward: 135,
    berryReward: 180,
    bountyReward: 650,
    rubyChance: 0.16,
    stoneChance: 0.4,
    speed: 5.3,
    attackRange: 2.8,
    aggroRange: 15,
    color: '#92400e',
    accentColor: '#fcd34d',
    scale: 1.1,
    respawnSec: 10,
  },
  pirata_arenas: {
    id: 'pirata_arenas',
    name: 'Corsario del Sol',
    islandId: 'isla_arena',
    isBoss: false,
    level: 9,
    maxHp: 420,
    atk: 30,
    def: 12,
    expReward: 185,
    berryReward: 240,
    bountyReward: 950,
    rubyChance: 0.2,
    stoneChance: 0.48,
    speed: 5.5,
    attackRange: 2.9,
    aggroRange: 15,
    color: '#c2410c',
    accentColor: '#fef08a',
    scale: 1.15,
    respawnSec: 11,
  },
  boss_escorpion: {
    id: 'boss_escorpion',
    name: 'Sultán Escorpión',
    islandId: 'isla_arena',
    isBoss: true,
    level: 12,
    maxHp: 1450,
    atk: 44,
    def: 16,
    expReward: 680,
    berryReward: 1250,
    bountyReward: 8500,
    rubyChance: 0.95,
    stoneChance: 1,
    speed: 5.0,
    attackRange: 4.0,
    aggroRange: 20,
    color: '#78350f',
    accentColor: '#f59e0b',
    scale: 1.9,
    respawnSec: 32,
    aoeRadius: 9.0,
    aoeCooldown: 5.8,
    aoeColor: '#f59e0b',
  },
  soldado_marina: {
    id: 'soldado_marina',
    name: 'Soldado de la Marina',
    islandId: 'isla_marina',
    isBoss: false,
    level: 12,
    maxHp: 560,
    atk: 38,
    def: 17,
    expReward: 260,
    berryReward: 340,
    bountyReward: 1400,
    rubyChance: 0.24,
    stoneChance: 0.55,
    speed: 5.2,
    attackRange: 3.1,
    aggroRange: 16,
    color: '#e2e8f0',
    accentColor: '#2563eb',
    scale: 1.12,
    respawnSec: 11,
  },
  oficial_marina: {
    id: 'oficial_marina',
    name: 'Oficial de la Marina',
    islandId: 'isla_marina',
    isBoss: false,
    level: 15,
    maxHp: 780,
    atk: 48,
    def: 22,
    expReward: 360,
    berryReward: 460,
    bountyReward: 2200,
    rubyChance: 0.3,
    stoneChance: 0.65,
    speed: 5.6,
    attackRange: 3.2,
    aggroRange: 17,
    color: '#1e3a8a',
    accentColor: '#fbbf24',
    scale: 1.2,
    respawnSec: 12,
  },
  boss_comodoro: {
    id: 'boss_comodoro',
    name: 'Comodoro Hierro',
    islandId: 'isla_marina',
    isBoss: true,
    level: 18,
    maxHp: 2650,
    atk: 64,
    def: 28,
    expReward: 1250,
    berryReward: 2600,
    bountyReward: 22000,
    rubyChance: 1,
    stoneChance: 1,
    speed: 4.9,
    attackRange: 4.4,
    aggroRange: 22,
    color: '#0f172a',
    accentColor: '#38bdf8',
    scale: 2.05,
    respawnSec: 36,
    aoeRadius: 10.5,
    aoeCooldown: 5.5,
    aoeColor: '#38bdf8',
  },
};

export interface EnemySpawnPoint {
  templateId: string;
  x: number;
  z: number;
}

export const ENEMY_SPAWNS: EnemySpawnPoint[] = [
  // Isla Villa Inicio
  { templateId: 'bandido_novato', x: -24, z: -14 },
  { templateId: 'bandido_novato', x: -16, z: -26 },
  { templateId: 'bandido_novato', x: -32, z: 2 },
  { templateId: 'pirata_aprendiz', x: 8, z: -26 },
  { templateId: 'pirata_aprendiz', x: 0, z: -34 },
  { templateId: 'boss_barbaroja', x: -2, z: -40 },
  // Isla Arena
  { templateId: 'bandido_desierto', x: 162, z: 138 },
  { templateId: 'bandido_desierto', x: 180, z: 128 },
  { templateId: 'bandido_desierto', x: 145, z: 148 },
  { templateId: 'pirata_arenas', x: 188, z: 145 },
  { templateId: 'pirata_arenas', x: 196, z: 118 },
  { templateId: 'boss_escorpion', x: 192, z: 132 },
  // Isla Marina
  { templateId: 'soldado_marina', x: -168, z: 112 },
  { templateId: 'soldado_marina', x: -182, z: 128 },
  { templateId: 'soldado_marina', x: -158, z: 136 },
  { templateId: 'oficial_marina', x: -186, z: 148 },
  { templateId: 'oficial_marina', x: -195, z: 124 },
  { templateId: 'boss_comodoro', x: -196, z: 138 },
];

export const ITEM_TEMPLATES: Record<string, Omit<EquipmentItem, 'uid' | 'qty'>> = {
  pocion_hp: {
    templateId: 'pocion_hp',
    name: 'Poción de Vida',
    kind: 'pocion_hp',
    rarity: 'comun',
    levelReq: 1,
    healAmount: 140,
    price: 45,
    description: 'Restaura 140 HP al instante.',
    color: '#ef4444',
  },
  pocion_mp: {
    templateId: 'pocion_mp',
    name: 'Poción de Energía',
    kind: 'pocion_mp',
    rarity: 'comun',
    levelReq: 1,
    healAmount: 90,
    price: 40,
    description: 'Restaura 90 MP al instante.',
    color: '#3b82f6',
  },
  piedra_mejora: {
    templateId: 'piedra_mejora',
    name: 'Piedra de Mejora',
    kind: 'piedra_mejora',
    rarity: 'raro',
    levelReq: 1,
    price: 180,
    description: 'Mineral para mejorar equipo en el Herrero (+1 a +10).',
    color: '#38bdf8',
  },
  fruta_mera: {
    templateId: 'fruta_mera',
    name: 'Fruta Mera (Fuego)',
    kind: 'fruta',
    rarity: 'legendario',
    fruitId: 'mera',
    levelReq: 1,
    price: 2200,
    description: 'Logia de fuego: 3 habilidades ígneas. Debilidad: aguas profundas.',
    color: '#ea580c',
  },
  fruta_gomu: {
    templateId: 'fruta_gomu',
    name: 'Fruta Gomu (Goma)',
    kind: 'fruta',
    rarity: 'epico',
    fruitId: 'gomu',
    levelReq: 1,
    price: 1800,
    description: 'Paramecia elástica: alcance largo y agilidad. Debilidad: aguas profundas.',
    color: '#7c3aed',
  },
  fruta_inu: {
    templateId: 'fruta_inu',
    name: 'Fruta Inu (Bestia)',
    kind: 'fruta',
    rarity: 'epico',
    fruitId: 'inu',
    levelReq: 1,
    price: 1950,
    description: 'Zoan salvaje: fuerza brutal y curación. Debilidad: aguas profundas.',
    color: '#059669',
  },
  arma_sable_madera: {
    templateId: 'arma_sable_madera',
    name: 'Sable de Aprendiz',
    kind: 'equipo',
    slot: 'arma',
    rarity: 'comun',
    levelReq: 1,
    upgradeLevel: 0,
    stats: { fuerza: 3, atk: 8 },
    color: '#cbd5e1',
    price: 120,
    description: 'Arma inicial equilibrada.',
  },
  arma_hoja_coral: {
    templateId: 'arma_hoja_coral',
    name: 'Filo de Coral',
    kind: 'equipo',
    slot: 'arma',
    rarity: 'raro',
    levelReq: 3,
    upgradeLevel: 0,
    stats: { fuerza: 6, agilidad: 3, atk: 16 },
    color: '#38bdf8',
    price: 480,
    description: 'Forjado con coral del arrecife.',
  },
  arma_sol_arena: {
    templateId: 'arma_sol_arena',
    name: 'Alfanje del Sol',
    kind: 'equipo',
    slot: 'arma',
    rarity: 'epico',
    levelReq: 6,
    upgradeLevel: 0,
    stats: { fuerza: 11, espiritu: 5, atk: 28 },
    color: '#c084fc',
    price: 1250,
    description: 'Desprende chispas doradas al atacar.',
  },
  arma_emperador: {
    templateId: 'arma_emperador',
    name: 'Reliquia del Emperador',
    kind: 'equipo',
    slot: 'arma',
    rarity: 'legendario',
    levelReq: 10,
    upgradeLevel: 0,
    stats: { fuerza: 18, agilidad: 8, espiritu: 8, atk: 45 },
    color: '#fbbf24',
    price: 3400,
    description: 'Arma legendaria de un Rey de los Mares.',
  },
  sombrero_paja: {
    templateId: 'sombrero_paja',
    name: 'Sombrero de Paja',
    kind: 'equipo',
    slot: 'sombrero',
    rarity: 'comun',
    levelReq: 1,
    upgradeLevel: 0,
    stats: { vitalidad: 2, def: 4 },
    color: '#eab308',
    price: 150,
    description: 'Clásico sombrero de navegante.',
  },
  sombrero_tricornio: {
    templateId: 'sombrero_tricornio',
    name: 'Tricornio de Capitán',
    kind: 'equipo',
    slot: 'sombrero',
    rarity: 'epico',
    levelReq: 5,
    upgradeLevel: 0,
    stats: { vitalidad: 5, espiritu: 5, def: 12 },
    color: '#1e293b',
    price: 920,
    description: 'Símbolo de respeto en todo el archipiélago.',
  },
  camisa_lino: {
    templateId: 'camisa_lino',
    name: 'Casaca de Lino',
    kind: 'equipo',
    slot: 'camisa',
    rarity: 'comun',
    levelReq: 1,
    upgradeLevel: 0,
    stats: { vitalidad: 3, def: 5 },
    color: '#f8fafc',
    price: 160,
    description: 'Ligera y fresca para el mar.',
  },
  camisa_corsario: {
    templateId: 'camisa_corsario',
    name: 'Abrigo de Corsario',
    kind: 'equipo',
    slot: 'camisa',
    rarity: 'raro',
    levelReq: 4,
    upgradeLevel: 0,
    stats: { vitalidad: 6, fuerza: 3, def: 12 },
    color: '#991b1b',
    price: 620,
    description: 'Abrigo reforzado con cuero salado.',
  },
  pantalon_marinero: {
    templateId: 'pantalon_marinero',
    name: 'Pantalón Marinero',
    kind: 'equipo',
    slot: 'pantalon',
    rarity: 'comun',
    levelReq: 1,
    upgradeLevel: 0,
    stats: { agilidad: 2, def: 4 },
    color: '#1e3a8a',
    price: 140,
    description: 'Cómodo para saltar entre barcos.',
  },
  botas_cuero: {
    templateId: 'botas_cuero',
    name: 'Botas de Cubierta',
    kind: 'equipo',
    slot: 'botas',
    rarity: 'comun',
    levelReq: 1,
    upgradeLevel: 0,
    stats: { agilidad: 3, def: 3 },
    color: '#78350f',
    price: 140,
    description: 'Agarre firme en muelles mojados.',
  },
  botas_viento: {
    templateId: 'botas_viento',
    name: 'Botas del Viento',
    kind: 'equipo',
    slot: 'botas',
    rarity: 'raro',
    levelReq: 4,
    upgradeLevel: 0,
    stats: { agilidad: 7, def: 7 },
    color: '#0e7490',
    price: 580,
    description: 'Aumenta tu agilidad en combate.',
  },
  accesorio_colgante: {
    templateId: 'accesorio_colgante',
    name: 'Colgante de Brújula',
    kind: 'equipo',
    slot: 'accesorio',
    rarity: 'raro',
    levelReq: 2,
    upgradeLevel: 0,
    stats: { espiritu: 5, vitalidad: 3 },
    color: '#f59e0b',
    price: 420,
    description: 'Amuletos que guían a través de tormentas.',
  },
  accesorio_anillo_mar: {
    templateId: 'accesorio_anillo_mar',
    name: 'Anillo de la Corona',
    kind: 'equipo',
    slot: 'accesorio',
    rarity: 'legendario',
    levelReq: 8,
    upgradeLevel: 0,
    stats: { fuerza: 6, agilidad: 6, vitalidad: 6, espiritu: 8 },
    color: '#fbbf24',
    price: 2600,
    description: 'Aumenta todas las estadísticas base.',
  },
};

export const SHOP_ITEM_IDS = [
  'pocion_hp',
  'pocion_mp',
  'piedra_mejora',
  'arma_hoja_coral',
  'arma_sol_arena',
  'sombrero_tricornio',
  'camisa_corsario',
  'botas_viento',
  'accesorio_colgante',
  'fruta_mera',
  'fruta_gomu',
  'fruta_inu',
];

export const QUEST_DEFS: QuestDef[] = [
  {
    id: 'q1_hablar_herrero',
    title: 'La Forja del Puerto',
    description: 'Habla con el Herrero Garp en Isla Villa Inicio.',
    islandId: 'villa_inicio',
    giverNpcId: 'npc_capitan_misiones',
    type: 'hablar',
    targetId: 'npc_herrero',
    required: 1,
    rewardExp: 60,
    rewardBerries: 180,
    rewardRubies: 2,
    rewardBounty: 250,
    rewardItemTemplateId: 'piedra_mejora',
    nextQuestId: 'q2_bandidos',
  },
  {
    id: 'q2_bandidos',
    title: 'Limpia la Costa',
    description: 'Derrota 4 Bandidos de la Costa en Villa Inicio.',
    islandId: 'villa_inicio',
    giverNpcId: 'npc_capitan_misiones',
    type: 'derrotar',
    targetId: 'bandido_novato',
    required: 4,
    rewardExp: 180,
    rewardBerries: 350,
    rewardRubies: 4,
    rewardBounty: 800,
    rewardItemTemplateId: 'arma_hoja_coral',
    nextQuestId: 'q3_jefe_barbaroja',
  },
  {
    id: 'q3_jefe_barbaroja',
    title: 'Caza al Capitán Barba Roja',
    description: 'Vence al Jefe de Isla Villa Inicio.',
    islandId: 'villa_inicio',
    giverNpcId: 'npc_capitan_misiones',
    type: 'jefe',
    targetId: 'boss_barbaroja',
    required: 1,
    rewardExp: 420,
    rewardBerries: 900,
    rewardRubies: 10,
    rewardBounty: 3000,
    rewardItemTemplateId: 'sombrero_tricornio',
    nextQuestId: 'q4_navegar_arena',
  },
  {
    id: 'q4_navegar_arena',
    title: 'Rumbo a Isla Arena',
    description: 'Invoca tu barco en el muelle y navega hasta Isla Arena.',
    islandId: 'isla_arena',
    giverNpcId: 'npc_misiones_arena',
    type: 'navegar',
    targetId: 'isla_arena',
    required: 1,
    rewardExp: 320,
    rewardBerries: 650,
    rewardRubies: 8,
    rewardBounty: 1800,
    nextQuestId: 'q5_sultan',
  },
  {
    id: 'q5_sultan',
    title: 'El Terror de las Dunas',
    description: 'Vence al Sultán Escorpión en Isla Arena.',
    islandId: 'isla_arena',
    giverNpcId: 'npc_misiones_arena',
    type: 'jefe',
    targetId: 'boss_escorpion',
    required: 1,
    rewardExp: 900,
    rewardBerries: 1800,
    rewardRubies: 18,
    rewardBounty: 10000,
    rewardItemTemplateId: 'arma_sol_arena',
    nextQuestId: 'q6_comodoro',
  },
  {
    id: 'q6_comodoro',
    title: 'Asalto a la Marina',
    description: 'Navega a Isla Marina y derrota al Comodoro Hierro.',
    islandId: 'isla_marina',
    giverNpcId: 'npc_misiones_marina',
    type: 'jefe',
    targetId: 'boss_comodoro',
    required: 1,
    rewardExp: 1800,
    rewardBerries: 3800,
    rewardRubies: 35,
    rewardBounty: 25000,
    rewardItemTemplateId: 'arma_emperador',
  },
];

let uidCounter = 1;
export function createItemInstance(templateId: string, qty = 1, upgradeLevel = 0): EquipmentItem {
  const tpl = ITEM_TEMPLATES[templateId];
  if (!tpl) {
    throw new Error(`Item template missing: ${templateId}`);
  }
  return {
    ...tpl,
    uid: `${templateId}_${Date.now()}_${uidCounter++}`,
    qty,
    upgradeLevel: tpl.kind === 'equipo' ? upgradeLevel : undefined,
  };
}

export function getUpgradeMultiplier(level = 0): number {
  return 1 + level * 0.14;
}

export function getTotalBaseStats(player: PlayerSave): BaseStats {
  const total: BaseStats = { ...player.baseStats };

  for (const slot of Object.keys(player.equipment) as EquipSlot[]) {
    const item = player.equipment[slot];
    if (!item || !item.stats) continue;
    const mult = getUpgradeMultiplier(item.upgradeLevel || 0);
    if (item.stats.fuerza) total.fuerza += Math.round(item.stats.fuerza * mult);
    if (item.stats.agilidad) total.agilidad += Math.round(item.stats.agilidad * mult);
    if (item.stats.vitalidad) total.vitalidad += Math.round(item.stats.vitalidad * mult);
    if (item.stats.espiritu) total.espiritu += Math.round(item.stats.espiritu * mult);
  }

  if (player.devilFruit) {
    const df = DEVIL_FRUITS[player.devilFruit];
    if (df.statBonus.fuerza) total.fuerza += df.statBonus.fuerza;
    if (df.statBonus.agilidad) total.agilidad += df.statBonus.agilidad;
    if (df.statBonus.vitalidad) total.vitalidad += df.statBonus.vitalidad;
    if (df.statBonus.espiritu) total.espiritu += df.statBonus.espiritu;
  }

  if (player.activePet && PET_DEFS[player.activePet]) {
    const p = PET_DEFS[player.activePet];
    if (p.statBonus.fuerza) total.fuerza += p.statBonus.fuerza;
    if (p.statBonus.agilidad) total.agilidad += p.statBonus.agilidad;
    if (p.statBonus.vitalidad) total.vitalidad += p.statBonus.vitalidad;
    if (p.statBonus.espiritu) total.espiritu += p.statBonus.espiritu;
  }

  return total;
}

export function computeDerivedStats(player: PlayerSave): DerivedStats {
  const s = getTotalBaseStats(player);
  const cls = CLASS_DEFS[player.classId];

  let gearAtk = 0;
  let gearDef = 0;
  let gearHp = 0;
  let gearMp = 0;
  for (const slot of Object.keys(player.equipment) as EquipSlot[]) {
    const item = player.equipment[slot];
    if (!item || !item.stats) continue;
    const mult = getUpgradeMultiplier(item.upgradeLevel || 0);
    if (item.stats.atk) gearAtk += Math.round(item.stats.atk * mult);
    if (item.stats.def) gearDef += Math.round(item.stats.def * mult);
    if (item.stats.hp) gearHp += Math.round(item.stats.hp * mult);
    if (item.stats.mp) gearMp += Math.round(item.stats.mp * mult);
  }

  return {
    maxHp: Math.round(140 + player.level * 22 + s.vitalidad * 14 + gearHp),
    maxMp: Math.round(70 + player.level * 10 + s.espiritu * 9 + gearMp),
    physAtk: Math.round(12 + player.level * 3 + s.fuerza * 2.6 + gearAtk),
    elemAtk: Math.round(10 + player.level * 3 + s.espiritu * 3.1 + gearAtk * 0.6),
    defense: Math.round(4 + player.level * 1.4 + s.vitalidad * 0.8 + gearDef),
    attackSpeed: Number((cls.attackSpeedBase + s.agilidad * 0.015).toFixed(2)),
    evasion: Math.min(0.45, Number((0.03 + s.agilidad * 0.008).toFixed(3))),
    critChance: Math.min(0.55, Number((0.08 + s.agilidad * 0.007 + s.fuerza * 0.003).toFixed(3))),
    moveSpeed: Math.min(16, 10.5 + s.agilidad * 0.12),
  };
}

export function expNeededForLevel(level: number): number {
  return Math.round(110 + level * level * 38);
}

/**
 * Shared deterministic height function for the entire archipelago.
 * Used identically by Three.js mesh generation, player grounding, NPCs, enemies, and water depth checks.
 */
export const WATER_LEVEL = 0;

export function getIslandAt(x: number, z: number): IslandDef | null {
  for (const isl of ISLAND_DEFS) {
    const dx = x - isl.centerX;
    const dz = z - isl.centerZ;
    if (dx * dx + dz * dz <= (isl.radius + 6) * (isl.radius + 6)) {
      return isl;
    }
  }
  return null;
}

export function getTerrainHeight(x: number, z: number): number {
  let maxY = -3.8;
  for (const isl of ISLAND_DEFS) {
    const dx = x - isl.centerX;
    const dz = z - isl.centerZ;
    const d = Math.hypot(dx, dz);
    if (d < isl.radius + 10) {
      const t = Math.max(0, 1 - d / isl.radius);
      // Smooth plateau with gentle organic dunes/hills
      const plateau = Math.min(1, Math.pow(t, 0.45) * 1.35);
      const ridge =
        (Math.sin(x * 0.08 + isl.centerX) * Math.cos(z * 0.07) * 0.35 +
          Math.sin((x + z) * 0.04) * 0.25) *
        t;
      const h = -2.2 + plateau * (isl.maxHeight + 2.2) + ridge;
      if (h > maxY) maxY = h;
    }
  }
  // Check wooden dock walkways so players walk smoothly onto docks over water
  for (const isl of ISLAND_DEFS) {
    const dx = x - isl.dockPos.x;
    const dz = z - isl.dockPos.z;
    const cos = Math.cos(-isl.dockPos.angle);
    const sin = Math.sin(-isl.dockPos.angle);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    if (Math.abs(lx) <= 4.2 && Math.abs(lz) <= 13.5) {
      if (1.1 > maxY) maxY = 1.1;
    }
  }
  return maxY;
}

export function isWaterDeep(x: number, z: number): boolean {
  return getTerrainHeight(x, z) < WATER_LEVEL - 0.55;
}

export function createInitialPlayer(name: string, classId: ClassId): PlayerSave {
  const cls = CLASS_DEFS[classId];
  const save: PlayerSave = {
    id: `pir_${Math.random().toString(36).slice(2, 10)}`,
    name: name.trim() || 'Pirata Libre',
    classId,
    level: 1,
    exp: 0,
    expToNext: expNeededForLevel(1),
    statPoints: 5,
    baseStats: { ...cls.baseStats },
    hp: 300,
    mp: 140,
    berries: 650,
    rubies: 15,
    bounty: 0,
    devilFruit: null,
    equipment: {
      arma: createItemInstance('arma_sable_madera', 1, 0),
      sombrero: createItemInstance('sombrero_paja', 1, 0),
      camisa: createItemInstance('camisa_lino', 1, 0),
      pantalon: createItemInstance('pantalon_marinero', 1, 0),
      botas: createItemInstance('botas_cuero', 1, 0),
    },
    inventory: [
      createItemInstance('pocion_hp', 6),
      createItemInstance('pocion_mp', 5),
      createItemInstance('piedra_mejora', 4),
      createItemInstance('fruta_mera', 1),
    ],
    ownedPets: [],
    activePet: null,
    ship: {
      level: 1,
      speedTier: 1,
      hullTier: 1,
      hp: 250,
      maxHp: 250,
      sailColor: cls.primaryColor,
    },
    activeQuestId: 'q1_hablar_herrero',
    questProgress: {
      q1_hablar_herrero: { questId: 'q1_hablar_herrero', progress: 0, completed: false, turnedIn: false },
    },
    crewId: null,
    pos: { x: 0, y: getTerrainHeight(0, 26), z: 26, angle: Math.PI },
    islandId: 'villa_inicio',
  };

  const d = computeDerivedStats(save);
  save.hp = d.maxHp;
  save.mp = d.maxMp;
  return save;
}

export function getPlayerAppearance(player: PlayerSave) {
  const cls = CLASS_DEFS[player.classId];
  const arma = player.equipment.arma;
  const sombrero = player.equipment.sombrero;
  const camisa = player.equipment.camisa;
  const pantalon = player.equipment.pantalon;
  const botas = player.equipment.botas;
  return {
    weaponColor: arma?.color || cls.accentColor,
    weaponUpgrade: arma?.upgradeLevel || 0,
    weaponRarity: arma?.rarity || 'comun',
    hatColor: sombrero ? sombrero.color || '#eab308' : null,
    shirtColor: camisa?.color || cls.primaryColor,
    pantsColor: pantalon?.color || '#1e3a8a',
    bootsColor: botas?.color || '#78350f',
    hasAccessory: Boolean(player.equipment.accesorio),
    fruitColor: player.devilFruit ? DEVIL_FRUITS[player.devilFruit].color : null,
    petId: player.activePet,
  };
}

export function formatBerries(value: number): string {
  return value.toLocaleString('es-ES');
}
