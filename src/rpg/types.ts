export type ClassId = 'espadachin' | 'pugilista' | 'tirador' | 'cocinero' | 'navegante';
export type AvatarStyleId =
  | 'sombrero_paja'
  | 'cazador_espadas'
  | 'pierna_negra'
  | 'navegante_ladrona'
  | 'tirador_valiente'
  | 'cirujano_muerte';
export type DevilFruitId =
  | 'gomu'
  | 'bara'
  | 'ope'
  | 'gura'
  | 'mera'
  | 'hie'
  | 'goro'
  | 'magu'
  | 'ushi'
  | 'tori'
  | 'suna';
export type Rarity =
  | 'comun'
  | 'poco_comun'
  | 'raro'
  | 'epico'
  | 'legendario'
  | 'mitico'
  | 'tesoro_sagrado';
export type EquipSlot = 'arma' | 'sombrero' | 'abrigo' | 'pantalon' | 'botas' | 'amuleto';
export type ItemKind =
  | 'equipo'
  | 'pocion_hp'
  | 'pocion_mp'
  | 'piedra_mejora'
  | 'piedra_mejora_2'
  | 'piedra_mejora_3'
  | 'polvo_protector'
  | 'plano_maxim'
  | 'piedra_despertar'
  | 'contrato_grumete'
  | 'contrato_legendario_d'
  | 'contrato_legendario_haki'
  | 'invocador_secreto'
  | 'brazalete_vinculo'
  | 'comida_grumete'
  | 'material_raid'
  | 'material_kraken'
  | 'fruta';
export type ZoneId =
  | 'puerto_molino'
  | 'isla_inicio'
  | 'ciudad_shell_puerto'
  | 'ciudad_shell'
  | 'villa_payaso_puerto'
  | 'villa_payaso'
  | 'baratie_puerto'
  | 'baratie'
  | 'alabasta_puerto'
  | 'alabasta'
  | 'skypiea_puerto'
  | 'skypiea'
  | 'marineford_puerto'
  | 'marineford'
  | 'mar_1'
  | 'mar_2'
  | 'mar_3'
  | 'mar_4'
  | 'mar_5'
  | 'mar_6'
  | 'mar_abierto'
  | 'raid_marineford';
export type ShipTier = 1 | 2 | 3 | 4; // 1 Bote Madera, 2 Carabela, 3 Bergantin Pirata, 4 Arca Maxim
export type PetId = 'mono' | 'loro' | 'mini_rey';
export type DiscipleClass = 'BRAWLER' | 'SWORDSMAN' | 'NAVIGATOR';
export type DiscipleTier = 'NORMAL' | 'LEGENDARY_MYTHIC' | 'LEGENDARY_BERSERKER';
export type DiscipleMode = 'FOLLOW' | 'PROTECT' | 'ATTACK' | 'HIDE';
export type DiscipleEquipSlot = 'arma' | 'sombrero' | 'abrigo' | 'botas' | 'accesorio';
export type NpcRole = 'misiones' | 'tablon' | 'herrero' | 'astillero' | 'tienda' | 'ray' | 'vegapunk' | 'raid';

export interface BaseStats {
  fuerza: number;
  agilidad: number;
  vitalidad: number;
  espiritu: number;
}

export interface DerivedStats {
  maxHp: number;
  maxMp: number;
  physAtk: number;
  magAtk: number;
  defense: number;
  attackSpeed: number;
  evasion: number;
  critChance: number;
  critDmgMult: number;
  hpRegen: number;
  skillDmgMult: number;
  moveSpeed: number;
}

export interface SkillProgress {
  level: number;
  xp: number;
}

export interface SkillDef {
  id: string;
  key: 'U' | 'I' | 'O' | 'P' | 'K' | 'L';
  name: string;
  desc: string;
  mpCost: number;
  cooldown: number;
  damageMult: number;
  range: number;
  color: string;
  isProjectile?: boolean;
  isAoe?: boolean;
  isFreeze?: boolean;
  isStretch?: boolean;
  isHeal?: boolean;
  isRoom?: boolean;
  isQuake?: boolean;
  isMeteors?: boolean;
  isSeparate?: boolean;
  dashX?: number;
  multiHit?: number;
  kind: 'fisico' | 'magico';
}

export interface ClassDef {
  id: ClassId;
  name: string;
  desc: string;
  color: string;
  accent: string;
  weaponShape: 'espada' | 'punos' | 'pistola' | 'pierna' | 'baston';
  attackRange: number;
  isRanged: boolean;
  baseStats: BaseStats;
  skills: SkillDef[];
}

export interface AwakeningDef {
  fruitId: DevilFruitId;
  tag: string;
  skillUpgradeDesc: string;
  zName: string;
  zDesc: string;
  zDuration: number; // 0 for instant massive attacks
  zCooldown: number;
  visualDesc: string;
  accentColor: string;
}

export type FruitDebuffKind =
  | 'quemadura'
  | 'congelado'
  | 'electrocutado'
  | 'desgarre'
  | 'vulnerable'
  | 'ceguera'
  | 'fractura';

export interface FruitBonusStats {
  hpPct?: number;
  mpPct?: number;
  atkPct?: number;
  magAtkPct?: number;
  defPct?: number;
  critPct?: number;
  critDmgPct?: number;
  speedPct?: number;
  evasionPct?: number;
  hpRegenFlat?: number;
}

export interface FruitDebuffMeta {
  kind: FruitDebuffKind;
  name: string;
  shortLabel: string;
  color: string;
  duration: number;
  desc: string;
}

export interface FruitDef {
  id: DevilFruitId;
  name: string;
  type: 'Paramecia' | 'Logia' | 'Zoan' | 'Zoan Mítica';
  rarity: Rarity;
  passive: string;
  desc: string;
  color: string;
  swirlColor: string;
  auraColor: string;
  stemShape: 'curl' | 'leaf' | 'crown' | 'flame';
  awakeningName: string;
  bonusStats?: FruitBonusStats;
  debuff?: FruitDebuffMeta;
  skills: SkillDef[];
}

export interface ItemInstance {
  uid: string;
  templateId: string;
  name: string;
  kind: ItemKind;
  rarity: Rarity;
  slot?: EquipSlot;
  classReq?: ClassId;
  levelReq: number;
  upgradeLevel?: number;
  atk?: number;
  def?: number;
  hp?: number;
  mp?: number;
  atkPct?: number;
  magAtkPct?: number;
  spiritPct?: number;
  speedPct?: number;
  strDefPct?: number;
  critPct?: number;
  poison?: boolean;
  stats?: Partial<BaseStats>;
  color?: string;
  shape?: 'paja' | 'tricornio' | 'casco' | 'capa' | 'chaleco' | 'curva' | 'katana' | 'rifle' | 'guante' | 'baston' | 'greba' | 'amuleto' | 'garfio' | 'nonosama' | 'tambores' | 'gorra_marina' | 'capa_justicia';
  fruitId?: DevilFruitId;
  healAmt?: number;
  staminaAmt?: number;
  qty: number;
  price: number;
  desc: string;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'tierra' | 'madera' | 'piedra' | 'lona' | 'barco' | 'arena' | 'nube' | 'hielo';
}

export interface PortalDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  targetZoneId: ZoneId;
  targetSpawnX: number;
  label: string;
  minLevel: number;
  color?: string;
  side?: 'left' | 'right';
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  levelRange: string;
  isSafeZone: boolean;
  isSeaZone?: boolean;
  isRaidZone?: boolean;
  theme: 'villa' | 'marina' | 'payaso' | 'baratie' | 'alabasta' | 'skypiea' | 'marineford' | 'mar';
  startX: number;
  endX: number;
  groundY: number;
  dockX: number;
  platforms: PlatformDef[];
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  npcs: string[];
  enemies: string[];
  bossId: string;
  enemyIds: string[];
  portals: PortalDef[];
  chestXs: number[];
  minLevel: number;
  minPower: number;
  lore: string;
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  zoneId: ZoneId;
  x: number;
  y: number;
  color: string;
  accent: string;
  hairColor: string;
  dialog: string;
}

export type RaceId =
  | 'humano'
  | 'gyojin'
  | 'mink'
  | 'skypiean'
  | 'gigante'
  | 'lunarian'
  | 'cyborg';

export interface EnemyDef {
  id: string;
  name: string;
  zoneId: ZoneId;
  level: number;
  isBoss: boolean;
  isElite?: boolean;
  isLogia?: boolean;
  hasObservation?: boolean;
  isRanged?: boolean;
  race?: RaceId;
  maxHp: number;
  atk: number;
  def: number;
  exp: number;
  berries: number;
  bounty: number;
  rubyChance: number;
  speed: number;
  width: number;
  height: number;
  color: string;
  accent: string;
  hairColor: string;
  hat?: 'bandana' | 'marina' | 'payaso' | 'armadura' | 'corona' | 'none' | 'crocodile' | 'enel' | 'akainu' | 'shandia' | 'sacerdote' | 'pacifista' | 'dugong' | 'baroque';
  weapon?: 'espada' | 'hacha' | 'cuchillo' | 'lanza' | 'none' | 'garfio' | 'nonosama' | 'laser' | 'puno_magma';
}

export interface DropTableEntry {
  templateId: string;
  qty?: number;
  chance: number; // 0..1 (1 = 100%)
  altTemplateId?: string; // e.g., Suna / Gomu
  label: string;
}

export interface BossDropTable {
  berries: number;
  rubies?: number;
  exp: number;
  bounty: number;
  entries: DropTableEntry[];
}

export interface DropHistoryEntry {
  id: string;
  bossName: string;
  itemName: string;
  rarity: Rarity;
  chancePct: number;
  isRare: boolean;
  timeLabel: string;
}

export interface QuestDef {
  id: string;
  zoneId: ZoneId;
  title: string;
  desc: string;
  type: 'matar' | 'cofres' | 'jefe' | 'buscar';
  targetId: string;
  required: number;
  questItemName?: string;
  questItemIcon?: string;
  dropChance?: number;
  exp: number;
  berries: number;
  rubies: number;
  bounty: number;
  rewardItem?: string;
  nextId?: string;
  isDaily?: boolean;
  lore?: string;
}

export interface QuestState {
  id: string;
  progress: number;
  done: boolean;
  claimed: boolean;
}

export interface DiscipleStats {
  maxHp: number;
  maxStamina: number;
  atk: number;
  def: number;
  crit: number; // % points (0..80)
}

export interface DiscipleSkillDef {
  slot: 1 | 2 | 3 | 4;
  id: string;
  name: string;
  desc: string;
  powerReq: number;
  staminaCost: number;
  cooldown: number;
  range: number;
  damageMult: number;
  color: string;
  isProjectile?: boolean;
  isAoe?: boolean;
  isHeal?: boolean;
  isTransform?: boolean;
}

export interface DiscipleState {
  id: string;
  name: string;
  classType: DiscipleClass;
  tier?: DiscipleTier;
  power: number;
  potential: number;
  hp: number;
  stamina: number;
  stats: DiscipleStats;
  mode: DiscipleMode;
  equipment: Partial<Record<DiscipleEquipSlot, ItemInstance>>;
  color: string;
  accent: string;
  hairColor: string;
  devilFruit?: DevilFruitId | null;
  autoStat?: boolean;
  lastAutoStatNote?: string;
  respawnUntil?: number;
  duoCooldownUntil?: number;
  duoActiveUntil?: number;
}

export interface PetDef {
  id: PetId;
  name: string;
  desc: string;
  color: string;
  accent: string;
  bonusLabel: string;
  xpBonus: number;
  critBonus: number;
  priceBerries: number;
  priceRubies: number;
}

export interface PlayerData {
  name: string;
  hairColor: string;
  avatarStyle?: AvatarStyleId;
  classId: ClassId;
  level: number;
  exp: number;
  expNext: number;
  statPoints: number;
  stats: BaseStats;
  hp: number;
  mp: number;
  will: number; // Haki bar 0..100
  fury: number; // Awakening bar 0..100
  berries: number;
  rubies: number;
  bounty: number;
  devilFruit: DevilFruitId | null;
  awakenedFruits?: DevilFruitId[];
  skills?: Record<string, SkillProgress>;
  hakiUnlocked: boolean;
  armaduraXp?: number;
  equipment: Partial<Record<EquipSlot, ItemInstance>>;
  inventory: ItemInstance[]; // max 30 slots
  shipTier: ShipTier;
  shipHp: number;
  maximUnlocked?: boolean;
  ownedPets: PetId[];
  activePet: PetId | null;
  disciple: DiscipleState | null;
  zoneId: ZoneId;
  lastSafeZoneId?: ZoneId;
  x: number;
  y: number;
  activeQuestId: string | null;
  dailyQuest: QuestDef | null;
  dailyProgress: number;
  dailyDone: boolean;
  questStates: Record<string, QuestState>;
  storyQuestVersion?: string;
  dailyRubyDate?: string;
  chestsOpened: string[];
  dropHistory?: DropHistoryEntry[];
}

export interface HudState {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  will: number;
  fury: number;
  onShip: boolean;
  pilotingShip?: boolean;
  onShipDeck?: boolean;
  inWater: boolean;
  nearDock: ZoneId | null;
  nearNpc: NpcDef | null;
  zoneName: string;
  zoneId: ZoneId;
  isSafeZone?: boolean;
  x: number;
  y: number;
  cooldowns: Record<string, number>;
  combo: number;
  armaduraActive: boolean;
  armaduraStage?: number;
  armaduraLevel?: number;
  observacionCharges: number;
  awakenedTime: number;
  fruitAwakened?: boolean;
  zCooldown: number;
  zMaxCooldown: number;
  zActiveTime: number;
  zName?: string;
  iceAgeActive?: boolean;
  seaKingActive: boolean;
  seaKingHp: number;
  seaKingMaxHp: number;
  seaKingTimerSec: number;
  seaKingZoneId?: ZoneId;
  seaKingZoneName?: string;
  krakenActive?: boolean;
  krakenHp?: number;
  krakenMaxHp?: number;
  krakenTimerSec?: number;
  krakenZoneId?: ZoneId;
  krakenZoneName?: string;
  seaStormActive?: boolean;
  bannerText: string | null;
  rareBanner: { title: string; subtitle: string; color: string } | null;
  bossBar: { name: string; hp: number; maxHp: number; level: number; phase2?: boolean; guarding?: boolean; dying?: boolean } | null;
  bgmMode: 'pueblo' | 'mar' | 'jefe';
  enemyBoatsAlive: number;
  sandstormActive?: boolean;
  onKnockUpStream?: boolean;
  playerPower?: number;
  zoneMinPower?: number;
  zoneMinLevel?: number;
  underpoweredZone?: boolean;
  underleveledZone?: boolean;
  wildFruitActive?: boolean;
  wildFruitZoneName?: string | null;
  wildFruitTimerSec?: number;
  castLock?: { name: string; color: string; progress: number; phase: 'windup' | 'release' } | null;
  disciple?: {
    name: string;
    classType: DiscipleClass;
    tier: DiscipleTier;
    hp: number;
    maxHp: number;
    stamina: number;
    maxStamina: number;
    power: number;
    potential: number;
    mode: DiscipleMode;
    effectiveMode: DiscipleMode;
    modeCd: number;
    hakiActive: boolean;
    furiaActive: boolean;
    furiaCdSec: number;
    hungry: boolean;
    duoActiveSec: number;
    duoCooldownSec: number;
    devilFruit?: DevilFruitId | null;
    respawnSec?: number;
    autoStat?: boolean;
    lastAutoStatNote?: string;
    phoenixActive?: boolean;
  } | null;
  raid?: {
    active: boolean;
    wave: number;
    maxWaves: number;
    enemiesLeft: number;
    nextWaveSec: number;
    cleared: boolean;
  } | null;
}

export interface MythicRecipeDef {
  id: string;
  resultTemplateId: string;
  berries: number;
  materials: { templateId: string; qty: number }[];
  desc: string;
}

export type ModalTab =
  | 'inventario'
  | 'stats'
  | 'habilidades'
  | 'despertar'
  | 'herrero'
  | 'misiones'
  | 'tienda'
  | 'astillero'
  | 'mascotas'
  | 'grumete'
  | 'raid'
  | 'mapa'
  | 'guardado';

export interface TouchInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  jump: boolean;
  attack: boolean;
  cannon: boolean;
}

export interface RemoteEquipVisual {
  slot: EquipSlot;
  templateId?: string;
  color?: string;
  shape?: ItemInstance['shape'];
  rarity: Rarity;
  upgradeLevel?: number;
}

export interface RemoteDiscipleState {
  name: string;
  discipleClass: DiscipleClass;
  tier: DiscipleTier;
  mode: DiscipleMode;
  x: number;
  y: number;
  facing: 'left' | 'right';
  animState: 'idle' | 'walk' | 'attack';
  hpRatio: number; // 0..1
  isFused: boolean;
  devilFruit?: DevilFruitId | null;
  equipment?: Partial<Record<DiscipleEquipSlot, RemoteEquipVisual>>;
  phoenixActive?: boolean;
}

export interface RemoteSkillEvent {
  playerId: string;
  playerName: string;
  zoneId: ZoneId;
  skillId: string;
  kind: string;
  x: number;
  y: number;
  facing: 1 | -1;
  color: string;
  secondaryColor?: string;
  accentColor?: string;
  radius: number;
  label?: string;
  masteryLevel?: number;
  isAwk?: boolean;
  isProjectile?: boolean;
  multiHit?: number;
  isRoom?: boolean;
  isMeteors?: boolean;
  isAoe?: boolean;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  classId: ClassId;
  level: number;
  bounty: number;
  hp: number;
  maxHp: number;
  zoneId: ZoneId;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  swinging: boolean;
  onShip: boolean;
  shipTier?: number;
  shipColor: string;
  avatarStyle?: AvatarStyleId;
  hairColor: string;
  devilFruit: DevilFruitId | null;
  equipment: Partial<Record<EquipSlot, RemoteEquipVisual>>;
  disciple?: RemoteDiscipleState | null;
  isFused?: boolean;
  fusedTier?: DiscipleTier;
  armaduraActive?: boolean;
  armaduraStage?: number;
  observacionActive?: boolean;
  awakened?: boolean;
  fruitAwakened?: boolean;
  zActiveFruit?: DevilFruitId | null;
  phoenixActive?: boolean;
  crewId: string | null;
  crewName: string | null;
  partyId: string | null;
  emote: string | null;
  emoteUntil: number;
  inDuelWith: string | null;
  lastSeen: number;
}

export type WorldEventKind = 'world_boss' | 'expedition' | 'excursion';

export interface WorldEventState {
  id: string;
  kind: WorldEventKind;
  title: string;
  subtitle: string;
  zoneId: ZoneId;
  zoneName: string;
  x: number;
  hp: number;
  maxHp: number;
  endsAt: number;
  active: boolean;
  color: string;
  accent: string;
  level: number;
  participantsCount: number;
  rewardBerries: number;
  rewardRubies: number;
  rewardExp: number;
  claimedIds?: string[];
  bossKey?: string;
}

export interface NextWorldBossInfo {
  bossKey: string;
  title: string;
  spawnsAt: number;
}

export type ChatChannel = 'global' | 'zona' | 'grupo';

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  senderId: string;
  senderName: string;
  senderClass: string;
  senderLevel: number;
  zoneId?: ZoneId;
  text: string;
  ts: number;
}

export interface PartyMember {
  id: string;
  name: string;
  classId: ClassId;
  level: number;
  zoneId: ZoneId;
  hp: number;
  maxHp: number;
}

export interface PartyState {
  id: string;
  leaderId: string;
  members: PartyMember[];
}

export interface CrewSummary {
  id: string;
  name: string;
  motto: string;
  emblem: { bg: string; symbol: string; border: string };
  captainName: string;
  memberCount: number;
  treasuryBerries: number;
  treasuryRubies: number;
}

export interface CrewFull {
  id: string;
  name: string;
  motto: string;
  emblem: { bg: string; symbol: string; border: string };
  captainId: string;
  captainName: string;
  members: {
    id: string;
    name: string;
    classId: string;
    level: number;
    bounty: number;
    rank: 'Capitán' | 'Oficial' | 'Tripulante';
  }[];
  treasuryBerries: number;
  treasuryRubies: number;
  messages: { id: string; senderName: string; text: string; ts: number }[];
}

export interface TradeOfferPayload {
  berries: number;
  items: ItemInstance[];
  locked: boolean;
  confirmed: boolean;
}

