export type ClassId = 'espadachin' | 'pugilista' | 'tirador' | 'cocinero' | 'navegante';

export type DevilFruitId = 'mera' | 'gomu' | 'inu';
export type DevilFruitCategory = 'Logia' | 'Paramecia' | 'Zoan';

export type Rarity = 'comun' | 'raro' | 'epico' | 'legendario';
export type EquipSlot = 'arma' | 'sombrero' | 'camisa' | 'pantalon' | 'botas' | 'accesorio';
export type ItemKind = 'equipo' | 'pocion_hp' | 'pocion_mp' | 'piedra_mejora' | 'fruta';

export type IslandId = 'villa_inicio' | 'isla_arena' | 'isla_marina';
export type NpcRole = 'herrero' | 'mercader' | 'misiones' | 'duelo';

export type PetId = 'loro_dorado' | 'cachorro_marino' | 'mini_kraken' | 'zorro_fuego';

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
  elemAtk: number;
  defense: number;
  attackSpeed: number;
  evasion: number;
  critChance: number;
  moveSpeed: number;
}

export interface SkillDef {
  id: string;
  key: string; // '1'..'5' or 'Q'|'E'|'R'
  name: string;
  description: string;
  mpCost: number;
  cooldown: number;
  range: number;
  radius: number;
  damageMult: number;
  damageType: 'fisico' | 'elemental' | 'hibrido';
  color: string;
  healPct?: number;
  dashDist?: number;
  buffType?: 'velocidad' | 'ataque' | 'escudo';
  buffDuration?: number;
  isProjectile?: boolean;
  isAoe?: boolean;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  weaponLabel: string;
  primaryColor: string;
  accentColor: string;
  attackRange: number;
  attackSpeedBase: number;
  isRanged: boolean;
  baseStats: BaseStats;
  skills: SkillDef[];
}

export interface DevilFruitDef {
  id: DevilFruitId;
  name: string;
  category: DevilFruitCategory;
  description: string;
  color: string;
  glowColor: string;
  passiveBonus: string;
  statBonus: Partial<BaseStats>;
  skills: SkillDef[];
}

export interface EquipmentItem {
  uid: string;
  templateId: string;
  name: string;
  kind: ItemKind;
  rarity: Rarity;
  slot?: EquipSlot;
  levelReq: number;
  upgradeLevel?: number; // 0..10 for equipment
  stats?: Partial<BaseStats> & { hp?: number; mp?: number; atk?: number; def?: number };
  color?: string;
  fruitId?: DevilFruitId;
  healAmount?: number;
  qty: number;
  price: number;
  description: string;
}

export interface PetDef {
  id: PetId;
  name: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  lootRange: number;
  priceBerries: number;
  priceRubies: number;
  statBonus: Partial<BaseStats>;
  bonusLabel: string;
}

export interface BountyRank {
  minBounty: number;
  title: string;
  color: string;
}

export interface IslandDef {
  id: IslandId;
  name: string;
  subtitle: string;
  levelRange: string;
  centerX: number;
  centerZ: number;
  radius: number;
  maxHeight: number;
  theme: 'villa' | 'arena' | 'marina';
  dockPos: { x: number; z: number; angle: number };
  boatSpawn: { x: number; z: number; angle: number };
  duelZone?: { x: number; z: number; radius: number };
  bossTemplateId: string;
  enemyTemplateIds: string[];
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  islandId: IslandId;
  x: number;
  z: number;
  angle: number;
  color: string;
  accentColor: string;
  greeting: string;
}

export interface EnemyTemplate {
  id: string;
  name: string;
  islandId: IslandId;
  isBoss: boolean;
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  expReward: number;
  berryReward: number;
  bountyReward: number;
  rubyChance: number;
  stoneChance: number;
  speed: number;
  attackRange: number;
  aggroRange: number;
  color: string;
  accentColor: string;
  scale: number;
  respawnSec: number;
  aoeRadius?: number;
  aoeCooldown?: number;
  aoeColor?: string;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  islandId: IslandId;
  giverNpcId: string;
  type: 'hablar' | 'derrotar' | 'jefe' | 'mejorar' | 'navegar';
  targetId: string; // npcId, enemyTemplateId, or islandId
  required: number;
  rewardExp: number;
  rewardBerries: number;
  rewardRubies: number;
  rewardBounty: number;
  rewardItemTemplateId?: string;
  nextQuestId?: string;
}

export interface QuestProgress {
  questId: string;
  progress: number;
  completed: boolean;
  turnedIn: boolean;
}

export interface ShipState {
  level: number;
  speedTier: number;
  hullTier: number;
  hp: number;
  maxHp: number;
  sailColor: string;
}

export interface PlayerAppearance {
  weaponColor: string;
  weaponUpgrade: number;
  weaponRarity: Rarity;
  hatColor: string | null;
  shirtColor: string;
  pantsColor: string;
  bootsColor: string;
  hasAccessory: boolean;
  fruitColor: string | null;
  petId: PetId | null;
}

export interface PlayerSave {
  id: string;
  name: string;
  classId: ClassId;
  level: number;
  exp: number;
  expToNext: number;
  statPoints: number;
  baseStats: BaseStats;
  hp: number;
  mp: number;
  berries: number;
  rubies: number;
  bounty: number;
  devilFruit: DevilFruitId | null;
  equipment: Partial<Record<EquipSlot, EquipmentItem>>;
  inventory: EquipmentItem[];
  ownedPets: PetId[];
  activePet: PetId | null;
  ship: ShipState;
  activeQuestId: string | null;
  questProgress: Record<string, QuestProgress>;
  crewId: string | null;
  pos: { x: number; y: number; z: number; angle: number };
  islandId: IslandId | 'mar';
}

export interface CrewEmblem {
  bg: string;
  symbol: 'calavera' | 'ancla' | 'espadas' | 'sol' | 'corona';
  border: string;
}

export interface CrewChatMsg {
  id: string;
  senderName: string;
  text: string;
  ts: number;
}

export interface CrewData {
  id: string;
  name: string;
  motto: string;
  emblem: CrewEmblem;
  captainId: string;
  captainName: string;
  members: { id: string; name: string; classId: ClassId; level: number; bounty: number; rank: 'Capitán' | 'Oficial' | 'Tripulante' }[];
  treasuryBerries: number;
  treasuryRubies: number;
  messages: CrewChatMsg[];
}

export interface RemotePlayer {
  id: string;
  name: string;
  classId: ClassId;
  level: number;
  bounty: number;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  z: number;
  angle: number;
  onShip: boolean;
  shipColor: string;
  crewId: string | null;
  crewName: string | null;
  appearance: PlayerAppearance;
  inDuelWith: string | null;
  lastSeen: number;
}

export interface FloatingDamage {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  isCrit: boolean;
  ts: number;
}

export interface EnemyBarHud {
  id: string;
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  x: number;
  y: number;
  inRange: boolean;
}

export interface TradeOffer {
  berries: number;
  items: EquipmentItem[];
  locked: boolean;
  confirmed: boolean;
}

export interface TradeSession {
  id: string;
  partnerId: string;
  partnerName: string;
  myOffer: TradeOffer;
  partnerOffer: TradeOffer;
  status: 'abierto' | 'completado' | 'cancelado';
}

export interface DuelState {
  opponentId: string;
  opponentName: string;
  opponentHp: number;
  opponentMaxHp: number;
  active: boolean;
}

export type DockTab =
  | 'stats'
  | 'inventario'
  | 'frutas'
  | 'herrero'
  | 'tienda'
  | 'misiones'
  | 'tripulacion'
  | 'mascotas'
  | 'barco'
  | 'social'
  | 'mapa';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  inDeepWater: boolean;
  onShip: boolean;
  nearDock: IslandId | null;
  nearNpc: NpcDef | null;
  currentZoneName: string;
  cooldowns: Record<string, number>;
  comboStep: number;
  activeBuff: string | null;
  bossWarning: string | null;
  damageTexts: FloatingDamage[];
  enemyBars: EnemyBarHud[];
  playerPos: { x: number; z: number; angle: number };
  shipPos: { x: number; z: number; visible: boolean };
  toast: string | null;
}
