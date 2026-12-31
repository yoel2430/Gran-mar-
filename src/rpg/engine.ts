import { retroAudio } from './audio';
import {
  AWAKENINGS,
  BOSS_DROP_TABLES,
  CLASSES,
  COMBAT_ZONES,
  DEVIL_FRUITS,
  DISCIPLE_CLASSES,
  DISCIPLE_RESPAWN_MS,
  DISCIPLE_SKILLS,
  DISCIPLE_TIER_META,
  ENEMIES,
  FRUIT_ORDER,
  ITEM_TEMPLATES,
  KRAKEN_MATERIAL_IDS,
  NPCS,
  QUESTS,
  RACE_META,
  RARITY_COLORS,
  SEA_MUELLE_LEFT_END,
  SEA_MUELLE_RIGHT_START,
  SEA_Y,
  SEA_ZONES,
  SHIP_TIERS,
  ZONES,
  ZONE_MAP,
  chooseDiscipleAutoStat,
  computeDerived,
  computeDiscipleDerived,
  computePower,
  getArmaduraProgress,
  getSafeZoneFor,
  getSkillMultipliers,
  getSkillProgress,
  getZoneUnlockStatus,
  isSeaZoneId,
  makeItem,
  pickRaceForZone,
  pickRandomDevilFruitTemplate,
  rollBalancedBossGearDrop,
} from './data';
import { DEFAULT_SETTINGS, GameSettings } from './settings';
import {
  drawChibiPlayer,
  drawDevilFruitIcon,
  drawEnemySprite,
  drawIslandBackdrop,
  drawKnockUpStream,
  drawKraken,
  drawLootDrop,
  drawNpcSprite,
  drawPetSprite,
  drawSeaCrate,
  drawSeaKing,
  drawShipSprite,
  drawWildFruitTree,
} from './sprites';
import { drawDiscipleSprite, drawFusionAura, type BossSkillKind } from './pixelSprites';
import {
  ActiveSkillVfx,
  SkillVfxKind,
  classifySkillVfx,
  drawCastOverlay,
  drawSkillVfx,
  getMasteryVisualPalette,
} from './skillVfx';
import {
  DevilFruitId,
  DiscipleEquipSlot,
  DiscipleMode,
  DiscipleStats,
  DiscipleTier,
  DropHistoryEntry,
  EquipSlot,
  HudState,
  ItemInstance,
  NpcDef,
  PlayerData,
  RemoteDiscipleState,
  PortalDef,
  RaceId,
  RemoteEquipVisual,
  RemotePlayerState,
  RemoteSkillEvent,
  ShipTier,
  SkillDef,
  TouchInputState,
  WorldEventState,
  ZoneDef,
  ZoneId,
} from './types';

interface EnemyInst {
  id: string;
  defId: string;
  homeX: number;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawn: number;
  atkCd: number;
  walkPhase: number;
  frozen: number;
  hitFlash: number;
  specialCd: number;
  obsCd: number;
  poisonTimer: number;
  poisonTick: number;
  poisonDmg: number;
  burnTimer?: number;
  burnTick?: number;
  burnDmg?: number;
  burnColor?: string;
  burnLabel?: string;
  bleedTimer?: number;
  bleedTick?: number;
  bleedDmg?: number;
  vulnTimer?: number;
  vulnMult?: number;
  blindTimer?: number;
  shockTimer?: number;
  armorBreakTimer?: number;
  defZeroTimer?: number;
  idleTime?: number;
  hitRecoil?: number;
  attackAnim?: number;
  skillAnim?: number;
  skillMax?: number;
  skillKind?: BossSkillKind;
  obsFlash?: number;
  logiaFlash?: number;
  guardTimer?: number;
  guardMax?: number;
  guardHp?: number;
  guardCd?: number;
  dodgeCd?: number;
  phase2?: boolean;
  dyingTimer?: number;
  dyingMax?: number;
  deathSmokeCd?: number;
  isBoarder?: boolean;
  isRaidEnemy?: boolean;
  isRaidBoss?: boolean;
  race?: RaceId;
  boatId?: string;
  boatOffsetX?: number;
  isSwimming?: boolean;
  swimPhase?: number;
  vy?: number;
  onPlayerShip?: boolean;
  seaPatrol?: boolean;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  dmg: number;
  crit: boolean;
  isAoe: boolean;
  isFreeze: boolean;
  isCannon: boolean;
  life: number;
  fromEnemy?: boolean;
  enemySource?: string;
  isBossProj?: boolean;
  skillId?: string;
  visualOnly?: boolean;
  kind?: 'sand_wave' | 'magma_fist' | 'laser' | 'slash_wave' | 'knife' | 'normal';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape?: 'square' | 'circle' | 'spark' | 'star' | 'shard' | 'smoke' | 'ring';
  gravity?: number;
  drag?: number;
  rot?: number;
  vRot?: number;
}

interface FloatText {
  text: string;
  x: number;
  y: number;
  color: string;
  crit: boolean;
  life: number;
}

interface DropItem {
  id: string;
  x: number;
  y: number;
  vy: number;
  kind: 'berry' | 'ruby' | 'item' | 'quest';
  amount?: number;
  qty?: number;
  templateId?: string;
  item?: ItemInstance;
  questId?: string;
  questItemName?: string;
  questItemIcon?: string;
  visual?: 'bag' | 'chest';
  color: string;
  life: number;
}

interface GroundHazard {
  kind: 'lava' | 'tornado' | 'raigo_warn' | 'meteor_warn' | 'player_magma' | 'boss_aoe_warn';
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  dmg: number;
  tick: number;
  source: string;
  color?: string;
  label?: string;
  knockback?: boolean;
}

interface EnemyBoat {
  id: string;
  x: number;
  hp: number;
  maxHp: number;
  dir: 1 | -1;
  minX: number;
  maxX: number;
  atkCd: number;
  respawn: number;
  crewOnDeck: number;
  maxCrew: number;
  boarderCd: number;
  boardingTimer: number;
  muzzleFlash: number;
  isGhost?: boolean;
}

interface SeaCrate {
  id: string;
  x: number;
  hp: number;
  kind: 'barrel' | 'chest';
  bobSeed: number;
}

interface Afterimage {
  x: number;
  y: number;
  life: number;
}

type EventSkillKind =
  | 'none'
  | 'haki_conq'
  | 'storm_raigo'
  | 'storm_dash'
  | 'kraken_wave'
  | 'kraken_slam'
  | 'ghost_slash'
  | 'ghost_tp'
  | 'phoenix_meteor'
  | 'phoenix_wave'
  | 'poneglyph_wave'
  | 'poneglyph_rune'
  | 'admiral_magma'
  | 'admiral_meteor'
  | 'slam';

interface WorldEventRuntime {
  id: string;
  x: number;
  homeX: number;
  facing: 1 | -1;
  walkPhase: number;
  hitRecoil: number;
  hitFlash: number;
  attackAnim: number;
  skillAnim: number;
  skillMax: number;
  skillKind: EventSkillKind;
  skillLabel: string;
  skillLabelTimer: number;
  atkCd: number;
  specialCd: number;
  obsCd: number;
  obsFlash: number;
  dashVx: number;
  dashTimer: number;
  aggro: boolean;
  enraged: boolean;
  announcedEnrage: boolean;
  pendingSkill: {
    kind: EventSkillKind;
    timer: number;
  } | null;
}

interface SlashTrail {
  x: number;
  y: number;
  facing: 1 | -1;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  comboStep?: 1 | 2 | 3;
}

export interface EngineCallbacks {
  onHud: (h: HudState) => void;
  onGainReward: (r: { exp?: number; berries?: number; rubies?: number; bounty?: number; itemTemplateId?: string; item?: ItemInstance; enemyKilledId?: string; chestId?: string; questItemId?: string }) => void;
  onGainSkillMastery?: (skillId: string, amount: number) => void;
  onGainArmaduraXp?: (amount: number) => void;
  onDropHistory?: (entry: DropHistoryEntry) => void;
  onHpMpWillFury: (v: { hp: number; mp: number; will: number; fury: number }) => void;
  onInteractNpc: (npc: NpcDef) => void;
  onOpenModal: (tab: 'inventario' | 'mapa' | 'stats' | 'habilidades') => void;
  onPlayerDied: () => void;
  onZoneChanged?: (info: { zoneId: ZoneId; zoneName: string; isSafeZone: boolean; lastSafeZoneId: ZoneId; x: number; y: number }) => void;
  onZoneTransition?: (active: boolean) => void;
  onSyncState?: (state: {
    zoneId: ZoneId;
    x: number;
    y: number;
    facing: 1 | -1;
    moving: boolean;
    swinging: boolean;
    onShip: boolean;
    shipTier?: number;
    hp: number;
    maxHp: number;
    level: number;
    bounty: number;
    classId: PlayerData['classId'];
    name: string;
    avatarStyle?: PlayerData['avatarStyle'];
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
  }) => void;
  onCastSkill?: (skill: Omit<RemoteSkillEvent, 'playerId' | 'playerName' | 'zoneId'>) => void;
  onDuelHit?: (damage: number, skillLabel?: string) => void;
  onDuelDefeat?: () => void;
  onDiscipleGain?: (powerGain: number, potentialGain: number) => void;
  onDiscipleHpStamina?: (hp: number, stamina: number, forceMode?: DiscipleMode) => void;
  onDiscipleModeChange?: (mode: DiscipleMode) => void;
  onDiscipleAutoStat?: (stat: keyof DiscipleStats, cost: number, gain: number, label: string) => void;
  onDiscipleDied?: (respawnUntil: number) => void;
  onDiscipleRespawned?: (maxHp: number, maxStamina: number) => void;
  onHitWorldEvent?: (eventId: string, damage: number) => void;
  onClaimWorldEvent?: (eventId: string) => void;
}

export class GranLineaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: EngineCallbacks;
  private player: PlayerData;

  private px = 180;
  private py = 440;
  private vx = 0;
  private vy = 0;
  private facing: 1 | -1 = 1;
  private grounded = false;
  private jumpsLeft = 2;
  private walkPhase = 0;
  private swingTimer = 0;
  private swingDuration = 0.24;
  private combo = 0;
  private raid = {
    active: false,
    wave: 0,
    maxWaves: 5,
    nextWaveTimer: 0,
    cleared: false,
  };
  private comboReset = 0;
  private atkCd = 0;
  private invuln = 0;
  private waterTick = 0;
  private onShip = false;
  private stretchVisual = 0;
  private separateTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private toriRegenTick = 0;
  private phoenixFormTimer = 0;
  private phoenixTrailTick = 0;
  private phoenixAuraTick = 0;
  private fruitAuraTick = 0;
  private roomEffect: { x: number; y: number; r: number; life: number; maxLife: number } | null = null;
  private meteors: { x: number; y: number; vy: number; r: number; dmg: number; crit: boolean; color: string; skillId?: string; visualOnly?: boolean }[] = [];

  private armaduraActive = false;
  private armaduraDefXpCd = 0;
  private observacionCharges = 0;
  private awakenedTime = 0;
  private cooldowns = new Map<string, number>();

  private camX = 0;
  private time = 0;
  private raf = 0;
  private lastTs = 0;
  private hudTimer = 0;
  private stopped = false;
  private modalOpen = false;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private rareBanner: { title: string; subtitle: string; color: string } | null = null;
  private rareBannerTimer = 0;
  private sandstormTimer = 0;
  private sandstormActive = false;
  private knockUpActive = false;
  private knockUpY = SEA_Y;
  // Awakening & Z Ultimate state + animation juice
  private zCooldown = 0;
  private zMaxCooldown = 30;
  private zActiveTimer = 0;
  private zActiveFruit: DevilFruitId | null = null;
  private iceAgeTimer = 0;
  private worldTiltTimer = 0;
  private enkaiTimer = 0;
  private enkaiTick = 0;
  private punctureTimer = 0;
  private volcanoes: { x: number; y: number; life: number; maxLife: number }[] = [];
  private ritualTimer = 0;
  private levelUpTimer = 0;
  private hitStopTimer = 0;
  private hpRegenTick = 0;
  private combatRegenDelay = 0;
  private ambientTick = 0;
  private slashTrails: SlashTrail[] = [];
  private squashX = 1;
  private squashY = 1;
  private dustTick = 0;
  private vfxIdSeq = 1;
  private activeVfx: ActiveSkillVfx[] = [];
  private flashTimer = 0;
  private flashMax = 0.16;
  private flashColor = '#ffffff';
  private castState: {
    kind: 'skill' | 'z_ultimate';
    skill?: SkillDef;
    fruitId?: DevilFruitId;
    name: string;
    color: string;
    secondary: string;
    accent: string;
    masteryLevel: number;
    vfxKind: SkillVfxKind;
    isHeavy: boolean;
    windup: number;
    release: number;
    elapsed: number;
    released: boolean;
    radius: number;
    dashX?: number;
  } | null = null;
  private castParticleTick = 0;
  private masteryFlourishTimer = 0;

  private keys = new Set<string>();
  private touch: TouchInputState = { left: false, right: false, up: false, jump: false, attack: false, cannon: false };

  private enemies: EnemyInst[] = [];
  private npcs: NpcDef[] = [];
  private boats: EnemyBoat[] = [];
  private projectiles: Projectile[] = [];
  private hazards: GroundHazard[] = [];
  private particles: Particle[] = [];
  private texts: FloatText[] = [];
  private drops: DropItem[] = [];
  private afterimages: Afterimage[] = [];
  private petPos = { x: 140, y: 460 };
  // Disciple / Grumete runtime state
  private discX = 140;
  private discY = 460;
  private discFacing: 1 | -1 = 1;
  private discMoving = false;
  private discSwingTimer = 0;
  private discSwingMax = 0.34;
  private discHurtTimer = 0;
  private discPhoenixTimer = 0;
  private discAutoStatCd = 1.2;
  private discFruitParticleCd = 0;
  private discAiTimer = 0;
  private discTargetId: string | null = null;
  private discLastAttackerId: string | null = null;
  private discModeCd = 0;
  private discRegenTimer = 0;
  private discHakiTimer = 0;
  private discFuriaTimer = 0;
  private discFuriaCd = 0;
  private discSkillCds = [0, 0, 0, 0];
  private discHungryWarnCd = 0;
  private discPendingPower = 0;
  private discPendingPot = 0;
  private discRewardFlush = 0;
  private discSyncCd = 0;
  private secretBossTimer = 720; // 12 min periodic Secret Boss spawn
  private remoteDisciplePos = new Map<string, { x: number; y: number; atkVfxCd: number; swingPhase: number }>();
  private remotePlayerPos = new Map<string, { x: number; y: number; swingTimer: number }>();
  private duelOpponentId: string | null = null;
  private duelHitCd = 0;
  private myPartyId: string | null = null;
  private currentZone: ZoneDef = ZONES[0];
  private portalCooldown = 0;
  private portalWarnCooldown = 0;
  private safeWarnCooldown = 0;
  private transitioning = false;
  private transitionTimers: number[] = [];

  // World Boss Rey Marino (spawns every 300s = 5 min; passive until hit!)
  private seaKing = {
    active: false,
    zoneId: 'isla_inicio' as ZoneId,
    x: 1380,
    homeX: 1380,
    hp: 18500,
    maxHp: 18500,
    timerSec: 300,
    atkCd: 1.6,
    aggro: false,
    hitFlash: 0,
    atkCount: 0,
    dir: 1,
    attackAnim: 'idle' as 'idle' | 'roar' | 'bite' | 'wave',
    animTimer: 0,
  };
  // World Boss Kraken Abisal (spawns on sea routes every 1 hour = 3600s; colossal endgame boss!)
  private kraken = {
    active: false,
    zoneId: 'mar_1' as ZoneId,
    x: 2400,
    homeX: 2400,
    hp: 230000,
    maxHp: 230000,
    timerSec: 3600,
    atkCd: 1.75,
    aggro: false,
    hitFlash: 0,
    atkCount: 0,
    phase: 1 as 1 | 2 | 3,
    dir: 1,
    attackAnim: 'idle' as 'idle' | 'slam' | 'ink' | 'whirlpool',
    animTimer: 0,
  };
  private seaCrates: SeaCrate[] = [];
  private seaStorm = {
    active: false,
    timerSec: 55,
    duration: 0,
    dir: 1 as 1 | -1,
  };
  // Wild Devil Fruit Tree event (spawns every 600s = 10 min)
  private wildFruit = { active: false, fruitId: 'gomu' as DevilFruitId, zoneId: 'isla_inicio' as ZoneId, x: 1100, y: 500, timerSec: 600 };
  private lastZoneId: ZoneId | null = null;
  private remotePlayers: RemotePlayerState[] = [];
  private worldEvents: WorldEventState[] = [];
  private localEmote: string | null = null;
  private localEmoteUntil = 0;
  private syncTimer = 0;
  private eventClaimCooldowns = new Map<string, number>();
  private readonly chestRespawnSec = 18;
  private chestRespawnTimers = new Map<string, number>();
  private eventHitFlash = new Map<string, number>();
  private eventRuntime = new Map<string, WorldEventRuntime>();
  private settings: GameSettings = DEFAULT_SETTINGS;

  // Physical Ship & Water Mechanics (Sea Zones mar_1..mar_6)
  private shipX = 320;
  private shipVx = 0;
  private lastShipDeltaX = 0;
  private shipDir: 1 | -1 = 1;
  private pilotingShip = false;
  private onShipDeck = false;
  private inWater = false;
  private waterDmgTimer = 0.55;

  private getShipDeckHalfW(): number {
    return 52 + this.player.shipTier * 11;
  }

  constructor(canvas: HTMLCanvasElement, initialPlayer: PlayerData, cb: EngineCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.cb = cb;
    this.player = initialPlayer;
    this.bindEvents();
    this.resize();
    this.loadZone(initialPlayer.zoneId, { x: initialPlayer.x, y: initialPlayer.y }, true);
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  public setPlayer(p: PlayerData) {
    this.player = p;
  }

  public setDiscipleMode(mode: DiscipleMode): boolean {
    if (!this.player.disciple) return false;
    if (this.discModeCd > 0) {
      this.showBanner(`Espera ${this.discModeCd.toFixed(1)}s para cambiar la orden del Grumete.`, 1.6);
      return false;
    }
    this.discModeCd = 3.0;
    this.discTargetId = null;
    this.cb.onDiscipleModeChange?.(mode);
    const label =
      mode === 'FOLLOW'
        ? 'Seguir'
        : mode === 'PROTECT'
          ? 'Proteger'
          : mode === 'ATTACK'
            ? 'Atacar'
            : 'En el Barco';
    this.addText(`Orden: ${label}`, this.discX, this.discY - 68, '#bae6fd', false);
    return true;
  }

  public summonSecretBossNow(_fromItem = false): boolean {
    this.showBanner('Los Jefes Especiales ya no se invocan: aparecen cada 20 min en cualquier zona de combate.', 3.8);
    return false;
  }

  public notifyDiscipleRecruited(name: string, tier: DiscipleTier) {
    const meta = DISCIPLE_TIER_META[tier];
    retroAudio.levelUp();
    this.triggerShake(0.35, 7);
    this.discX = this.px - this.facing * 52;
    this.discY = this.py;
    this.discTargetId = null;
    this.spawnRichBurst(this.discX, this.discY - 28, meta.auraPrimary, meta.auraSecondary, 30, 220);
    if (tier !== 'NORMAL') {
      this.rareBanner = {
        title: `¡GRUMETE LEGENDARIO RECLUTADO!`,
        subtitle: `${name} · ${meta.title} (+25% EXP)`,
        color: meta.auraPrimary,
      };
      this.rareBannerTimer = 6.5;
    } else {
      this.showBanner(`¡${name} se unió como tu Grumete Aprendiz!`, 4.0);
    }
  }

  public notifyDiscipleFruitFed(name: string, fruitId: DevilFruitId) {
    const df = DEVIL_FRUITS[fruitId];
    retroAudio.haki();
    this.triggerShake(0.28, 6);
    if (fruitId === 'tori') this.discPhoenixTimer = 8;
    this.spawnRichBurst(this.discX, this.discY - 28, df.auraColor, df.swirlColor, 28, 220);
    this.addText(`¡${df.name}!`, this.discX, this.discY - 78, df.auraColor, true);
    this.showBanner(`¡${name} comió la ${df.name}! Ganó sus stats, aura y debuff (${df.debuff?.name || 'Especial'}).`, 4.4);
  }

  public triggerDuoFusionVisual(tier: DiscipleTier) {
    const meta = DISCIPLE_TIER_META[tier];
    retroAudio.haki();
    this.triggerShake(0.38, 8);
    this.spawnRichBurst(this.px, this.py - 32, meta.auraPrimary, meta.auraSecondary, 36, 260);
    this.activeVfx.push({
      id: this.vfxIdSeq++,
      kind: 'z_ultimate',
      x: this.px,
      y: this.py - 30,
      facing: this.facing,
      color: meta.auraPrimary,
      secondaryColor: meta.auraSecondary,
      radius: 130,
      life: 0.9,
      maxLife: 0.9,
      isAwk: tier !== 'NORMAL',
      label: tier === 'NORMAL' ? '¡FORMACIÓN DÚO +30%!' : '¡FUSIÓN LEGENDARIA +45%!',
    });
    this.showBanner(
      tier === 'NORMAL'
        ? '¡Formación Dúo activada! +30% de stats de tu Grumete durante 5 min.'
        : `¡Fusión Legendaria (${meta.label}) activada! +45% de stats durante 5 min.`,
      4.5,
    );
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
  }

  public setTouch(t: TouchInputState) {
    if (t.jump && !this.touch.jump) this.doJump();
    if (t.attack && !this.touch.attack) this.basicAttack();
    if (t.cannon && !this.touch.cannon) this.fireCannon();
    this.touch = t;
  }

  public setRemotePlayers(players: RemotePlayerState[]) {
    this.remotePlayers = players;
    const aliveIds = new Set(players.map((p) => p.id));
    for (const id of this.remotePlayerPos.keys()) {
      if (!aliveIds.has(id)) this.remotePlayerPos.delete(id);
    }
    for (const id of this.remoteDisciplePos.keys()) {
      if (!aliveIds.has(id)) this.remoteDisciplePos.delete(id);
    }
  }

  public setDuelOpponent(opponentId: string | null) {
    this.duelOpponentId = opponentId;
    this.duelHitCd = 0;
  }

  public setMyPartyId(partyId: string | null) {
    this.myPartyId = partyId;
  }

  public receiveDuelDamage(amount: number, fromName: string, skillLabel?: string) {
    if (!this.duelOpponentId || this.invuln > 0) return;
    if (this.observacionCharges > 0) {
      this.observacionCharges--;
      this.afterimages.push({ x: this.px, y: this.py, life: 0.4 });
      this.addText('Esquiva (Haki)', this.px, this.py - 60, '#38bdf8', false);
      return;
    }
    const d = computeDerived(this.player);
    const dmg = Math.max(1, Math.round(amount));
    this.invuln = 0.28;
    this.combatRegenDelay = 3.5;
    this.triggerShake(0.16, 5);
    this.spawnBurst(this.px, this.py - 28, '#ef4444', 10, 160);
    this.addText(`-${dmg}${skillLabel ? ` (${skillLabel})` : ''}`, this.px, this.py - 62, '#f87171', true);
    const nhp = Math.max(0, this.player.hp - dmg);
    if (nhp <= 0) {
      // Friendly PvP duel defeat: keep alive with 35% HP & notify server!
      const safeHp = Math.max(1, Math.round(d.maxHp * 0.35));
      this.cb.onHpMpWillFury({ hp: safeHp, mp: this.player.mp, will: this.player.will, fury: this.player.fury });
      this.showBanner(`Duelo finalizado — ${fromName} te venció.`, 3.8);
      this.duelOpponentId = null;
      this.cb.onDuelDefeat?.();
    } else {
      this.cb.onHpMpWillFury({ hp: nhp, mp: this.player.mp, will: this.player.will, fury: this.player.fury });
    }
  }

  public spawnRemoteSkillVfx(ev: RemoteSkillEvent) {
    if (ev.zoneId !== this.currentZone.id || !this.settings.showOtherPlayers) return;
    if (ev.x < this.camX - 420 || ev.x > this.camX + this.canvas.width + 420) return;

    const rPos = this.remotePlayerPos.get(ev.playerId);
    if (rPos) rPos.swingTimer = 0.34;

    this.activeVfx.push({
      id: this.vfxIdSeq++,
      kind: (ev.kind || 'air_slash') as SkillVfxKind,
      x: ev.x,
      y: ev.y,
      facing: ev.facing,
      color: ev.color,
      secondaryColor: ev.secondaryColor || ev.color,
      accentColor: ev.accentColor || '#ffffff',
      masteryLevel: ev.masteryLevel || 1,
      radius: ev.radius || 110,
      life: ev.kind === 'z_ultimate' ? 0.92 : 0.48,
      maxLife: ev.kind === 'z_ultimate' ? 0.92 : 0.48,
      isAwk: Boolean(ev.isAwk),
    });

    const burstX = ev.x + (ev.isAoe ? 0 : ev.facing * 40);
    this.spawnRichBurst(burstX, ev.y - 28, ev.color, ev.secondaryColor || '#ffffff', ev.kind === 'z_ultimate' ? 32 : 16, 220);

    if (ev.label) {
      this.addText(ev.label, ev.x, ev.y - 90, ev.color, true);
    }

    if (ev.kind !== 'haki_armadura' && ev.kind !== 'haki_observacion') {
      this.slashTrails.push({
        x: ev.x + ev.facing * 14,
        y: ev.y - 26,
        facing: ev.facing,
        r: Math.min(82, (ev.radius || 90) * 0.45),
        color: ev.color,
        life: 0.32,
        maxLife: 0.32,
      });
    }

    if (ev.isRoom) {
      this.roomEffect = { x: ev.x, y: ev.y - 24, r: Math.min(340, ev.radius || 220), life: 2.6, maxLife: 2.6 };
    }
    if (ev.isMeteors) {
      for (let i = 0; i < 4; i++) {
        this.meteors.push({
          x: ev.x + ev.facing * (48 + i * 52),
          y: ev.y - 280 - i * 40,
          vy: 560,
          r: 18,
          dmg: 0,
          crit: false,
          color: ev.color,
          visualOnly: true,
        });
      }
    }
    if (ev.isProjectile) {
      const count = Math.min(3, ev.multiHit || 1);
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          x: ev.x + ev.facing * (28 + i * 24),
          y: ev.y - 28 + (count > 1 ? (i - 1) * 14 : 0),
          vx: ev.facing * 600,
          vy: 0,
          r: ev.isAoe ? 16 : 10,
          color: ev.color,
          dmg: 0,
          crit: false,
          isAoe: Boolean(ev.isAoe),
          isFreeze: false,
          isCannon: false,
          life: 0.8,
          visualOnly: true,
        });
      }
    }
  }

  public setWorldEvents(events: WorldEventState[]) {
    this.worldEvents = events;
  }

  public setLocalEmote(emote: string) {
    this.localEmote = emote;
    this.localEmoteUntil = this.time + 2.8;
  }

  public setSettings(s: GameSettings) {
    this.settings = s;
  }

  public travelToEvent(zoneId: ZoneId, spawnX: number) {
    if (!ZONE_MAP[zoneId]) return;
    const unlock = getZoneUnlockStatus(this.player, zoneId);
    if (!unlock.unlocked) {
      this.showBanner(`🔒 ${unlock.message}`, 3.4);
      return;
    }
    this.triggerZoneTransition(zoneId, Math.max(220, spawnX - 180), true);
  }

  public showBanner(msg: string, sec = 3.2) {
    this.bannerText = msg;
    this.bannerTimer = sec;
  }

  public triggerLevelUpEffect(newLevel: number) {
    this.levelUpTimer = 2.2;
    this.triggerShake(0.32, 6);
    this.spawnBurst(this.px, this.py - 32, '#fde047', 28, 220);
    this.addText('LEVEL UP!', this.px, this.py - 84, '#fde047', true);
    this.showBanner(`¡LEVEL UP! Nivel ${newLevel} · +5 Puntos de Stat (Tecla C)`, 3.5);
  }

  public triggerArmaduraEvolution(
    roman: string,
    name: string,
    coverage: string,
    color: string,
    secondary: string,
  ) {
    this.triggerShake(0.45, 9);
    this.spawnRichBurst(this.px, this.py - 32, color, secondary, 38, 290);
    this.triggerFlash(secondary, 0.22);
    retroAudio.haki();
    retroAudio.levelUp();
    this.addText(`¡HAKI ${roman}!`, this.px, this.py - 90, secondary, true);
    this.showBanner(`¡EVOLUCIÓN DE HAKI! Etapa ${roman}: ${name} (${coverage})`, 4.8);
  }

  /**
   * Destroys all entities from the previous zone and loads only the NPCs (if safe zone)
   * or enemies/boss (if combat zone) belonging to the destination zone.
   */
  public loadZone(zoneId: ZoneId, spawnPoint?: { x: number; y?: number }, silent = false) {
    const resolvedId: ZoneId = zoneId === 'mar_abierto' ? 'mar_1' : zoneId;
    const z = ZONE_MAP[resolvedId] || ZONES[0];

    // 1. Destroy & wipe every previous-scene entity array to avoid ghost collisions or FPS drops
    this.enemies = [];
    this.npcs = [];
    this.boats = [];
    this.seaCrates = [];
    this.projectiles = [];
    this.hazards = [];
    this.meteors = [];
    this.drops = [];
    this.particles = [];
    this.texts = [];
    this.afterimages = [];
    this.slashTrails = [];
    this.activeVfx = [];
    this.volcanoes = [];
    this.roomEffect = null;
    this.castState = null;
    this.eventRuntime.clear();
    // Reset Sea King / Kraken aggro when switching zones so returning feels fair
    if (this.seaKing.zoneId !== z.id) {
      this.seaKing.aggro = false;
    }
    if (this.kraken.zoneId !== z.id) {
      this.kraken.aggro = false;
    }
    this.knockUpActive = false;
    this.sandstormActive = false;

    // 2. Activate new zone and place player at a valid spawn point
    this.currentZone = z;
    this.lastZoneId = z.id;
    const defaultSpawnX = z.isSafeZone
      ? Math.round((z.startX + z.endX) / 2)
      : Math.min(z.endX - 240, z.startX + 250);
    const rawX = spawnPoint?.x ?? defaultSpawnX;
    this.px = Math.max(z.startX + 52, Math.min(z.endX - 52, rawX));
    this.py = spawnPoint?.y !== undefined ? Math.min(z.groundY, spawnPoint.y) : z.groundY;
    this.vx = 0;
    this.vy = 0;
    this.grounded = this.py >= z.groundY - 2;
    this.jumpsLeft = 2;
    this.inWater = false;
    this.waterDmgTimer = 0.55;

    if (z.isSeaZone) {
      const fromRight = this.px > z.endX / 2;
      const deckHW = this.getShipDeckHalfW();
      this.shipDir = fromRight ? -1 : 1;
      this.shipX = fromRight ? SEA_MUELLE_RIGHT_START - deckHW - 12 : SEA_MUELLE_LEFT_END + deckHW + 12;
      this.shipVx = 0;
      this.pilotingShip = true;
      this.onShip = true;
      this.onShipDeck = true;
      this.px = this.shipX - this.shipDir * 12;
      this.py = SEA_Y - 14;
      this.grounded = true;
    } else {
      this.pilotingShip = false;
      this.onShip = false;
      this.onShipDeck = false;
      this.shipVx = 0;
    }

    this.petPos = { x: this.px - 42, y: this.py - 20 };
    // Reposition Disciple next to Captain & clear orphan targetId on zone change
    this.discX = this.px - this.facing * 52;
    this.discY = this.py;
    this.discTargetId = null;
    this.discLastAttackerId = null;
    this.discMoving = false;
    this.remoteDisciplePos.clear();

    if (!z.isRaidZone && this.raid.active) {
      this.raid.active = false;
      this.raid.cleared = false;
      this.raid.wave = 0;
      this.raid.nextWaveTimer = 0;
    }

    // 3. Strict separation: Safe Zone = NPCs only | Sea Zone = Ships/Sea King | Raid Zone = Waves | Combat Zone = Enemies only
    if (z.isSafeZone) {
      this.npcs = NPCS.filter((n) => n.zoneId === z.id);
      this.enemies = [];
      this.player.lastSafeZoneId = z.id;
      this.armaduraActive = false;
      this.observacionCharges = 0;
    } else if (z.isSeaZone) {
      this.npcs = [];
      this.enemies = [];
      const seaIdx = Math.max(1, Number(z.id.replace('mar_', '')) || 1);
      const baseHp = 340 + seaIdx * 210;
      const boatCount = seaIdx >= 3 ? 5 : 4;
      const usableSpan = Math.max(1200, z.endX - 960);
      this.boats = Array.from({ length: boatCount }, (_, i) => {
        const segW = usableSpan / boatCount;
        const minX = Math.round(460 + i * segW);
        const maxX = Math.round(minX + segW - 110);
        const isGhost = seaIdx >= 2 && i === Math.floor(boatCount / 2);
        const hp = Math.round(baseHp * (isGhost ? 1.55 : 0.95 + i * 0.14));
        const maxCrew = isGhost ? 3 : 2;
        return {
          id: `${z.id}_b${i + 1}`,
          x: Math.round((minX + maxX) * 0.5),
          hp,
          maxHp: hp,
          dir: (i % 2 === 0 ? 1 : -1) as 1 | -1,
          minX,
          maxX,
          atkCd: 2.0 + (i % 3) * 0.45,
          respawn: 0,
          crewOnDeck: maxCrew,
          maxCrew,
          boarderCd: 1.5,
          boardingTimer: 0,
          muzzleFlash: 0,
          isGhost,
        };
      });
      // Mount REAL animated One Piece race crews onto every enemy galleon deck!
      for (const b of this.boats) {
        this.spawnCrewOnBoat(b);
      }
      // Spawn wild swimming One Piece sea raiders (mostly Gyojin & Minks!) patrolling open sea
      const swimmerCount = seaIdx >= 3 ? 4 : 3;
      for (let i = 0; i < swimmerCount; i++) {
        const sx = Math.round(700 + (i + 0.5) * ((z.endX - 1400) / swimmerCount) + (Math.random() - 0.5) * 180);
        this.spawnSeaSwimmer(sx);
      }
      // Spawn floating shipwreck treasure barrels & golden chests along the wide sea route
      const crateCount = 8;
      this.seaCrates = Array.from({ length: crateCount }, (_, i) => {
        const cx = Math.round(520 + (i + 0.5) * ((z.endX - 1040) / crateCount) + (Math.random() - 0.5) * 140);
        const isChest = i === 2 || i === 5 || Math.random() < 0.28;
        return {
          id: `${z.id}_crate_${i}`,
          x: cx,
          hp: isChest ? 60 : 30,
          kind: isChest ? 'chest' : 'barrel',
          bobSeed: i * 1.7 + Math.random() * 2,
        };
      });
    } else if (z.isRaidZone) {
      this.npcs = [];
      this.enemies = [];
      this.armaduraActive = false;
    } else {
      this.npcs = [];
      this.spawnZoneEnemies(z);
    }

    // 4. Snap camera cleanly inside room limits
    this.camX = Math.max(
      z.startX,
      Math.min(Math.max(z.startX, z.endX - this.canvas.width), this.px - this.canvas.width * 0.42),
    );

    // 5. Notify HUD / React state & display entry banner
    const safeId = z.isSafeZone
      ? z.id
      : this.player.lastSafeZoneId && ZONE_MAP[this.player.lastSafeZoneId]?.isSafeZone
        ? this.player.lastSafeZoneId
        : getSafeZoneFor(z.id);

    this.player.zoneId = z.id;
    this.player.x = this.px;
    this.player.y = this.py;
    this.cb.onZoneChanged?.({
      zoneId: z.id,
      zoneName: z.name,
      isSafeZone: z.isSafeZone,
      lastSafeZoneId: safeId,
      x: Math.round(this.px),
      y: Math.round(this.py),
    });

    if (!silent) {
      const pwr = computePower(this.player);
      if (z.isSafeZone) {
        this.showBanner(`${z.name} · Zona Segura (Combate desactivado)`, 3.0);
      } else if (z.minLevel - this.player.level >= 8) {
        this.showBanner(`⚠ Nivel Insuficiente para ${z.name} (Rec. Nv.${z.minLevel} · Tú Nv.${this.player.level}). Enemigos x2.5 daño y -70% daño recibido.`, 5.0);
      } else if (z.minPower > 0 && pwr < z.minPower) {
        this.showBanner(`⚠ ${z.name} (${z.levelRange}) · Poder recomendado: ${z.minPower.toLocaleString('es-ES')}`, 4.2);
      } else {
        this.showBanner(`${z.name} (${z.levelRange}) · ¡Zona de Combate!`, 3.0);
      }
    }
  }

  public triggerZoneTransition(zoneId: ZoneId, spawnX?: number, checkLevel = true) {
    if (this.transitioning) return;
    const target = ZONE_MAP[zoneId];
    if (!target) return;
    if (checkLevel && this.player.level < target.minLevel) {
      if (this.portalWarnCooldown <= 0) {
        this.portalWarnCooldown = 1.5;
        this.addText('Nivel insuficiente', this.px, this.py - 68, '#f87171', true);
        this.showBanner(`Nivel insuficiente para ${target.name} (Requiere Nv.${target.minLevel}).`, 2.6);
      }
      return;
    }
    this.transitioning = true;
    this.portalCooldown = 1.6;
    this.vx = 0;
    this.vy = 0;
    this.cb.onZoneTransition?.(true);

    const t1 = window.setTimeout(() => {
      if (this.stopped) return;
      this.loadZone(target.id, spawnX !== undefined ? { x: spawnX, y: target.groundY } : undefined);
      const t2 = window.setTimeout(() => {
        if (this.stopped) return;
        this.transitioning = false;
        this.cb.onZoneTransition?.(false);
      }, 220);
      this.transitionTimers.push(t2);
    }, 220);
    this.transitionTimers.push(t1);
  }

  public teleportToZone(zoneId: ZoneId) {
    const unlock = getZoneUnlockStatus(this.player, zoneId);
    if (!unlock.unlocked) {
      this.showBanner(`🔒 ${unlock.message}`, 3.4);
      return;
    }
    this.triggerZoneTransition(zoneId, undefined, true);
  }

  private guardCombatAllowed(): boolean {
    if (this.currentZone.isSafeZone && !this.duelOpponentId) {
      if (this.safeWarnCooldown <= 0) {
        this.safeWarnCooldown = 1.4;
        this.addText('Zona Segura', this.px, this.py - 64, '#4ade80', false);
        this.showBanner('Zona Segura — Ataques y habilidades desactivados (acepta un Duelo para pelear).', 2.2);
      }
      return false;
    }
    return true;
  }

  public enterRaidMarineford() {
    this.raid = {
      active: true,
      wave: 0,
      maxWaves: 5,
      nextWaveTimer: 1.5,
      cleared: false,
    };
    this.loadZone('raid_marineford', { x: 260, y: 500 }, true);
    this.raid.active = true;
    this.showBanner('¡RAID DE MARINEFORD! Prepárate: Oleada 1/5 en breve...', 3.8);
    retroAudio.boom();
  }

  public leaveRaidMarineford() {
    this.raid.active = false;
    this.raid.cleared = false;
    this.loadZone('marineford_puerto', { x: 1080, y: 500 }, false);
  }

  private spawnRaidWave(wave: number) {
    const z = this.currentZone;
    const plan: { defId: string; isBoss?: boolean }[] =
      wave === 1
        ? [
            { defId: 'vicealmirante' },
            { defId: 'vicealmirante' },
            { defId: 'vicealmirante' },
            { defId: 'vicealmirante' },
          ]
        : wave === 2
          ? [
              { defId: 'vicealmirante' },
              { defId: 'vicealmirante' },
              { defId: 'pacifista' },
              { defId: 'pacifista' },
              { defId: 'vicealmirante' },
            ]
          : wave === 3
            ? [
                { defId: 'pacifista' },
                { defId: 'pacifista' },
                { defId: 'pacifista' },
                { defId: 'vicealmirante' },
                { defId: 'vicealmirante' },
                { defId: 'pacifista' },
              ]
            : wave === 4
              ? [
                  { defId: 'vicealmirante' },
                  { defId: 'vicealmirante' },
                  { defId: 'pacifista' },
                  { defId: 'pacifista' },
                  { defId: 'vicealmirante' },
                  { defId: 'pacifista' },
                  { defId: 'vicealmirante' },
                ]
              : [
                  { defId: 'vicealmirante' },
                  { defId: 'pacifista' },
                  { defId: 'boss_akainu', isBoss: true },
                  { defId: 'pacifista' },
                  { defId: 'vicealmirante' },
                ];

    this.enemies = [];
    plan.forEach((entry, i) => {
      const def = ENEMIES[entry.defId];
      if (!def) return;
      const sx = Math.round(380 + (i / Math.max(1, plan.length - 1)) * (z.endX - 660));
      const hpScale = entry.isBoss ? 1.15 : 0.85 + wave * 0.14;
      const hp = Math.round(def.maxHp * hpScale);
      this.enemies.push({
        id: `raid_w${wave}_${i}_${Date.now()}`,
        defId: def.id,
        homeX: sx,
        x: sx,
        y: z.groundY,
        vx: 0,
        facing: sx > this.px ? -1 : 1,
        hp,
        maxHp: hp,
        alive: true,
        respawn: 99999,
        atkCd: 1.0 + Math.random() * 0.6,
        walkPhase: Math.random() * 6,
        frozen: 0,
        hitFlash: 0,
        specialCd: 2.2 + Math.random() * 1.4,
        obsCd: 0,
        poisonTimer: 0,
        poisonTick: 0,
        poisonDmg: 0,
        isRaidEnemy: true,
        isRaidBoss: Boolean(entry.isBoss),
        race: entry.isBoss ? 'humano' : pickRaceForZone(z.id, 'island'),
      });
      this.spawnBurst(sx, z.groundY - 26, entry.isBoss ? '#ef4444' : '#fb923c', 14, 160);
    });
    retroAudio.boom();
    this.triggerShake(0.32, 7);
    this.showBanner(
      wave === this.raid.maxWaves
        ? `¡OLEADA FINAL ${wave}/${this.raid.maxWaves}! Derrota al Comandante y su élite.`
        : `¡OLEADA ${wave}/${this.raid.maxWaves}! ¡Enemigos entrando a la arena!`,
      3.5,
    );
  }

  private updateRaid(dt: number) {
    if (!this.currentZone.isRaidZone || !this.raid.active || this.raid.cleared) return;
    const alive = this.enemies.filter((e) => e.alive || (e.dyingTimer && e.dyingTimer > 0)).length;
    if (alive > 0) return;

    if (this.raid.nextWaveTimer > 0) {
      this.raid.nextWaveTimer -= dt;
      return;
    }

    if (this.raid.wave >= this.raid.maxWaves) {
      this.raid.cleared = true;
      retroAudio.levelUp();
      this.triggerShake(0.45, 9);
      this.spawnRichBurst(this.px, this.py - 32, '#fb7185', '#fde047', 42, 300);
      this.drops.push(
        {
          id: `raid_c_el_${Date.now()}`,
          x: this.px - 28,
          y: this.py - 20,
          vy: -220,
          kind: 'item',
          templateId: 'esencia_llamas',
          qty: 3,
          visual: 'chest',
          color: RARITY_COLORS.epico,
          life: 60,
        },
        {
          id: `raid_c_ng_${Date.now()}`,
          x: this.px,
          y: this.py - 24,
          vy: -240,
          kind: 'item',
          templateId: 'nucleo_guerra',
          qty: 2,
          visual: 'chest',
          color: RARITY_COLORS.legendario,
          life: 60,
        },
        {
          id: `raid_c_fm_${Date.now()}`,
          x: this.px + 28,
          y: this.py - 22,
          vy: -260,
          kind: 'item',
          templateId: 'fragmento_mitico',
          qty: 2,
          visual: 'chest',
          color: RARITY_COLORS.mitico,
          life: 60,
        },
      );
      this.cb.onGainReward({
        berries: 28000,
        exp: 72000,
        bounty: 2500000,
      });
      this.showBanner('¡RAID COMPLETADA! Recoge tus materiales Míticos y sal por el portal izquierdo.', 6.0);
      return;
    }

    this.raid.wave += 1;
    this.spawnRaidWave(this.raid.wave);
  }

  public spawnSeaKingNow() {
    // Sea Kings spawn ONLY in progressive sea zones (mar_1..mar_6), preferring unlocked seas!
    const unlockedSeas = SEA_ZONES.filter((sz) => getZoneUnlockStatus(this.player, sz.id).unlocked);
    const targetSea = this.currentZone.isSeaZone
      ? this.currentZone
      : unlockedSeas[unlockedSeas.length - 1] || SEA_ZONES[0];
    const center = Math.round(targetSea.endX * 0.5);
    this.seaKing.active = true;
    this.seaKing.zoneId = targetSea.id;
    this.seaKing.hp = this.seaKing.maxHp;
    this.seaKing.homeX = center;
    this.seaKing.x = center;
    this.seaKing.timerSec = 300;
    this.seaKing.aggro = false;
    this.seaKing.atkCd = 1.6;
    this.seaKing.atkCount = 0;
    this.seaKing.hitFlash = 0;
    this.seaKing.dir = 1;
    this.seaKing.attackAnim = 'idle';
    this.seaKing.animTimer = 0;
    this.showBanner(
      `¡ALERTA MUNDIAL! Un Rey Marino apareció en ${targetSea.name}. ¡Pacífico hasta que lo ataques!`,
      5.5
    );
    retroAudio.boom();
  }

  public spawnKrakenNow() {
    const unlockedSeas = SEA_ZONES.filter((sz) => getZoneUnlockStatus(this.player, sz.id).unlocked);
    const targetSea = this.currentZone.isSeaZone
      ? this.currentZone
      : unlockedSeas[unlockedSeas.length - 1] || SEA_ZONES[0];
    // Place Kraken off-center from the Sea King so both colossal bosses have room!
    const offset = this.seaKing.active && this.seaKing.zoneId === targetSea.id ? 920 : 0;
    const center = Math.min(targetSea.endX - 640, Math.round(targetSea.endX * 0.5 + offset));
    const seaIdx = Math.max(1, Number(targetSea.id.replace('mar_', '')) || 1);
    const maxHp = 185000 + seaIdx * 45000;
    this.kraken.active = true;
    this.kraken.zoneId = targetSea.id;
    this.kraken.maxHp = maxHp;
    this.kraken.hp = maxHp;
    this.kraken.homeX = center;
    this.kraken.x = center;
    this.kraken.timerSec = 3600;
    this.kraken.aggro = false;
    this.kraken.atkCd = 1.75;
    this.kraken.atkCount = 0;
    this.kraken.phase = 1;
    this.kraken.hitFlash = 0;
    this.kraken.dir = 1;
    this.kraken.attackAnim = 'idle';
    this.kraken.animTimer = 0;
    this.showBanner(
      `¡COLOSO EN ${targetSea.name.toUpperCase()}! El Kraken Abisal ha emergido · Suelta los 8 materiales del Tesoro Sagrado.`,
      6.5
    );
    retroAudio.boom();
  }

  public spawnWildFruitNow() {
    const z = COMBAT_ZONES[Math.floor(Math.random() * COMBAT_ZONES.length)];
    const minX = z.startX + 360;
    const maxX = Math.max(minX + 60, z.endX - 420);
    const fx = Math.round(minX + Math.random() * (maxX - minX));
    const fruitId = FRUIT_ORDER[Math.floor(Math.random() * FRUIT_ORDER.length)];
    this.wildFruit = {
      active: true,
      fruitId,
      zoneId: z.id,
      x: fx,
      y: z.groundY,
      timerSec: 600,
    };
    retroAudio.haki();
    this.showBanner(`¡Una misteriosa fruta ha brotado en ${z.name}!`, 5.5);
  }

  public toggleShip() {
    if (this.castState) return;

    // Inside a sea channel: toggle between driving the ship and fighting freely on top of the deck!
    if (this.currentZone.isSeaZone) {
      if (this.pilotingShip) {
        this.pilotingShip = false;
        this.onShipDeck = true;
        this.inWater = false;
        this.px = this.shipX - this.shipDir * 12;
        this.py = SEA_Y - 14;
        this.vy = 0;
        this.grounded = true;
        this.jumpsLeft = 2;
        this.showBanner('Soltaste el timón: ahora puedes moverte y combatir sobre el barco. [E] Manejar', 3.0);
        return;
      }
      const deckHW = this.getShipDeckHalfW();
      if (Math.abs(this.px - this.shipX) <= deckHW + 58) {
        this.pilotingShip = true;
        this.onShip = true;
        this.onShipDeck = true;
        this.inWater = false;
        this.px = this.shipX - this.shipDir * 12;
        this.py = SEA_Y - 14;
        this.vx = this.shipVx;
        this.vy = 0;
        this.grounded = true;
        this.showBanner('Tomaste el timón del barco. [A/D] Navegar · [Space] Cañones · [E] Soltar timón', 3.0);
      } else {
        this.showBanner('¡Acércate al barco para subir y manejarlo [E]!', 2.4);
      }
      return;
    }

    // On land islands: you can ONLY sail from a Muelle connecting to the next/previous sea zone!
    const seaPortal = this.currentZone.portals.find(
      (p) => isSeaZoneId(p.targetZoneId) && Math.abs(this.px - p.x) < 175
    );
    if (seaPortal) {
      if (this.player.level < seaPortal.minLevel) {
        this.showBanner(`Nivel insuficiente para zarpar (Requiere Nv.${seaPortal.minLevel}).`, 2.6);
        return;
      }
      this.triggerZoneTransition(seaPortal.targetZoneId, seaPortal.targetSpawnX, true);
      this.showBanner(`Zarpando hacia ${seaPortal.label}... ¡No caigas al agua!`, 3.2);
      return;
    }

    this.showBanner('Solo puedes sacar el barco en el Muelle al final de la isla.', 2.8);
  }

  public activateArmadura() {
    if (this.castState || !this.guardCombatAllowed()) return;
    if (!this.player.hakiUnlocked) {
      this.showBanner('Habla con Maestro Ray en Villa Payaso · Puerto al Nv.25 para desbloquear Haki.');
      return;
    }
    if (!this.armaduraActive && this.player.will < 15) {
      this.showBanner('Voluntad insuficiente.');
      return;
    }
    this.armaduraActive = !this.armaduraActive;
    const hProg = getArmaduraProgress(this.player.armaduraXp);
    const hDef = hProg.stageDef;
    retroAudio.haki();
    this.spawnRichBurst(this.px, this.py - 28, hDef.auraColor, hDef.auraSecondary, 18 + hDef.stage * 5, 185 + hDef.stage * 18);
    if (this.armaduraActive) {
      this.cb.onCastSkill?.({
        skillId: 'haki_armadura',
        kind: 'shockwave',
        x: Math.round(this.px),
        y: Math.round(this.py),
        facing: this.facing,
        color: hDef.auraColor,
        secondaryColor: hDef.auraSecondary,
        radius: 80 + hDef.stage * 12,
        label: `Haki Armadura ${hDef.roman}`,
        isAoe: true,
      });
    }
    const dmgPct = Math.round((hDef.dmgMult - 1) * 100);
    const defPct = Math.round(hDef.dmgReduction * 100);
    this.showBanner(
      this.armaduraActive
        ? `Haki de Armadura ${hDef.roman} (${hDef.coverageLabel}) · +${dmgPct}% Daño · -${defPct}% Daño rec. · Golpea Logias`
        : 'Haki de Armadura desactivado',
      2.6,
    );
  }

  public activateObservacion() {
    if (this.castState || !this.guardCombatAllowed()) return;
    if (!this.player.hakiUnlocked) {
      this.showBanner('Habla con Maestro Ray en Villa Payaso · Puerto al Nv.25 para desbloquear Haki.');
      return;
    }
    if (this.player.will < 25) {
      this.showBanner('Voluntad insuficiente (necesitas 25).');
      return;
    }
    this.observacionCharges = 3;
    this.cb.onHpMpWillFury({ hp: this.player.hp, mp: this.player.mp, will: this.player.will - 25, fury: this.player.fury });
    retroAudio.haki();
    this.spawnRichBurst(this.px, this.py - 28, '#38bdf8', '#e0f2fe', 20, 190);
    this.cb.onCastSkill?.({
      skillId: 'haki_observacion',
      kind: 'shockwave',
      x: Math.round(this.px),
      y: Math.round(this.py),
      facing: this.facing,
      color: '#38bdf8',
      secondaryColor: '#e0f2fe',
      radius: 95,
      label: 'Haki Observación',
      isAoe: true,
    });
    this.showBanner('Haki de Observación: esquivarás los próximos 3 ataques.', 2.6);
  }

  private isFruitAwakened(): boolean {
    return Boolean(this.player.devilFruit && this.player.awakenedFruits?.includes(this.player.devilFruit));
  }

  public triggerAwakeningRitual() {
    this.ritualTimer = 2.8;
    this.triggerShake(0.65, 11);
    retroAudio.haki();
    retroAudio.levelUp();
    this.spawnBurst(this.px, this.py - 32, '#fde047', 36, 300);
    this.spawnBurst(this.px, this.py - 32, '#38bdf8', 28, 260);
    if (this.player.devilFruit) {
      const df = DEVIL_FRUITS[this.player.devilFruit];
      const awk = AWAKENINGS[this.player.devilFruit];
      this.rareBanner = {
        title: `¡DESPERTAR COMPLETO: ${awk.tag.toUpperCase()}!`,
        subtitle: `${df.name} [DESPERTADA] · Definitiva [Z]: ${awk.zName}`,
        color: awk.accentColor,
      };
      this.rareBannerTimer = 6.0;
    }
  }

  public useZUltimate() {
    if (this.modalOpen || this.castState || !this.guardCombatAllowed()) return;
    const fid = this.player.devilFruit;
    if (!fid || !this.isFruitAwakened()) {
      this.showBanner('Despierta tu Fruta del Diablo con Sabio Vegapunk (Nv.80) para usar [Z].', 3.2);
      return;
    }
    if (this.zCooldown > 0) {
      this.showBanner(`Definitiva [Z] recargando (${this.zCooldown.toFixed(1)}s).`, 1.8);
      return;
    }
    const awk = AWAKENINGS[fid];
    this.zCooldown = awk.zCooldown;
    this.zMaxCooldown = awk.zCooldown;
    retroAudio.haki();
    this.vx = 0;
    this.vy = Math.min(0, this.vy);
    this.squashX = 0.8;
    this.squashY = 1.24;
    const fSkills = DEVIL_FRUITS[fid]?.skills || [];
    const avgMastery = fSkills.length
      ? Math.max(1, Math.round(fSkills.reduce((s, sk) => s + getSkillProgress(this.player, sk.id).level, 0) / fSkills.length))
      : 1;
    const zPal = getMasteryVisualPalette(awk.accentColor, '#ffffff', avgMastery, true, false);
    this.castState = {
      kind: 'z_ultimate',
      fruitId: fid,
      name: awk.zName.split(' (')[0],
      color: zPal.primary,
      secondary: zPal.secondary,
      accent: zPal.accent,
      masteryLevel: avgMastery,
      vfxKind: 'z_ultimate',
      isHeavy: true,
      windup: 0.42,
      release: 0.62,
      elapsed: 0,
      released: false,
      radius: 360,
    };
    this.spawnImplode(this.px, this.py - 28, zPal.primary, zPal.accent, 22 + avgMastery * 2);
    this.showBanner(`¡[Z] ${awk.zName}! (${zPal.tierLabel})`, 3.6);
  }

  private executeZUltimateRelease(fid: DevilFruitId) {
    const awk = AWAKENINGS[fid];
    const d = computeDerived(this.player);
    const fSkills = DEVIL_FRUITS[fid]?.skills || [];
    const avgMastery = fSkills.length
      ? Math.max(1, Math.round(fSkills.reduce((s, sk) => s + getSkillProgress(this.player, sk.id).level, 0) / fSkills.length))
      : 1;
    const zPal = getMasteryVisualPalette(awk.accentColor, '#ffffff', avgMastery, true, false);
    if (awk.zDuration > 0) {
      this.zActiveTimer = awk.zDuration;
      this.zActiveFruit = fid;
    }
    retroAudio.boom();
    this.triggerFlash(zPal.primary, 0.22);
    this.hitStopTimer = 0.06;
    this.triggerShake(0.68, 15);
    this.squashX = 1.28;
    this.squashY = 0.78;
    this.spawnRichBurst(this.px, this.py - 32, zPal.primary, zPal.accent, 56 + zPal.extraParticles, 360);
    this.activeVfx.push({
      id: this.vfxIdSeq++,
      kind: 'z_ultimate',
      x: this.px,
      y: this.py,
      facing: this.facing,
      color: zPal.primary,
      secondaryColor: zPal.secondary,
      accentColor: zPal.accent,
      masteryLevel: avgMastery,
      radius: 360,
      life: 0.9 + avgMastery * 0.03,
      maxLife: 0.9 + avgMastery * 0.03,
      isAwk: true,
    });
    this.cb.onCastSkill?.({
      skillId: `z_${fid}`,
      kind: 'z_ultimate',
      x: Math.round(this.px),
      y: Math.round(this.py),
      facing: this.facing,
      color: zPal.primary,
      secondaryColor: zPal.secondary,
      accentColor: zPal.accent,
      radius: 320,
      label: awk.zName,
      masteryLevel: avgMastery,
      isAwk: true,
      isAoe: true,
    });

    if (fid === 'gomu') {
      this.vy = -280;
    } else if (fid === 'ope') {
      this.punctureTimer = 1.15;
      const hMult = this.armaduraActive ? getArmaduraProgress(this.player.armaduraXp).stageDef.dmgMult : 1;
      const dmg = Math.round(d.magAtk * 7.8 * hMult);
      for (const en of this.enemies) {
        if (en.alive && en.x >= this.camX - 80 && en.x <= this.camX + this.canvas.width + 80) {
          this.damageEnemy(en, dmg, true, '#38bdf8', false, false, true);
        }
      }
    } else if (fid === 'gura') {
      this.worldTiltTimer = 2.6;
      const hMult = this.armaduraActive ? getArmaduraProgress(this.player.armaduraXp).stageDef.dmgMult : 1;
      const dmg = Math.round((d.physAtk + d.magAtk) * 4.2 * hMult);
      for (const en of this.enemies) {
        if (en.alive && en.x >= this.camX - 80 && en.x <= this.camX + this.canvas.width + 80) {
          this.damageEnemy(en, dmg, true, '#f8fafc', false, false, true);
        }
      }
    } else if (fid === 'mera') {
      this.enkaiTimer = 8.0;
      this.enkaiTick = 0;
    } else if (fid === 'hie') {
      this.iceAgeTimer = 10.0;
      retroAudio.freeze();
      for (const en of this.enemies) {
        if (en.alive && en.x >= this.camX - 80 && en.x <= this.camX + this.canvas.width + 80) {
          en.frozen = 4.0;
          en.defZeroTimer = 4.0;
          this.addText('CONGELADO 4s', en.x, en.y - 68, '#67e8f9', true);
        }
      }
    } else if (fid === 'goro') {
      for (const en of this.enemies) {
        if (en.alive && Math.abs(en.x - this.px) < 420) {
          this.damageEnemy(en, Math.round(d.magAtk * 3.8), true, '#fde047', false, false);
          en.frozen = Math.max(en.frozen, 1.5);
        }
      }
    } else if (fid === 'magu') {
      const hMult = this.armaduraActive ? getArmaduraProgress(this.player.armaduraXp).stageDef.dmgMult : 1;
      const dmg = Math.round(d.magAtk * 6.4 * hMult);
      for (const en of this.enemies) {
        if (en.alive && en.x >= this.camX - 40 && en.x <= this.camX + this.canvas.width + 40) {
          this.volcanoes.push({ x: en.x, y: en.y, life: 1.5, maxLife: 1.5 });
          this.damageEnemy(en, dmg, true, '#ef4444', false, false, true);
          this.hazards.push({
            kind: 'player_magma',
            x: en.x,
            y: en.y,
            r: 58,
            life: 10,
            maxLife: 10,
            dmg: Math.round(d.magAtk * 0.65),
            tick: 0.7,
            source: 'Magma',
          });
        }
      }
    } else if (fid === 'tori') {
      const heal = Math.round(d.maxHp * 0.45);
      this.phoenixFormTimer = Math.max(this.phoenixFormTimer, 14);
      this.cb.onHpMpWillFury({ hp: Math.min(d.maxHp, this.player.hp + heal), mp: this.player.mp, will: this.player.will, fury: this.player.fury });
      this.addText(`+${heal} Fénix`, this.px, this.py - 68, '#22d3ee', true);
      this.spawnRichBurst(this.px, this.py - 32, '#22d3ee', '#fde047', 42, 320);
      this.showBanner('¡Renacimiento: Forma Fénix Mítica (14s)!', 3.2);
      this.hitArea(this.px, this.py - 28, 280, Math.round(d.magAtk * 4.2), true, '#22d3ee', false, false, 'df_tori_l');
    }
  }

  public activateAwakening(force = false) {
    if (this.castState || !this.guardCombatAllowed()) return;
    if (!force && this.player.fury < 100 && this.awakenedTime <= 0) {
      this.showBanner(`Barra de Furia incompleta (${Math.floor(this.player.fury)}/100). Ataca enemigos.`);
      return;
    }
    if (!force && this.awakenedTime > 0) return;
    this.awakenedTime = 20;
    this.cb.onHpMpWillFury({ hp: this.player.hp, mp: this.player.mp, will: this.player.will, fury: 0 });
    retroAudio.haki();
    retroAudio.boom();
    this.triggerFlash('#f472b6', 0.16);
    const label = this.player.devilFruit ? DEVIL_FRUITS[this.player.devilFruit].awakeningName : 'Modo Furia Pirata';
    this.showBanner(`¡DESPERTAR: ${label}! (20s)`, 3.2);
    this.spawnRichBurst(this.px, this.py - 30, '#f472b6', '#fde047', 40, 300);
  }

  public basicAttack() {
    if (this.modalOpen || this.atkCd > 0 || this.castState || !this.guardCombatAllowed()) return;
    retroAudio.unlock();
    const cls = CLASSES[this.player.classId];
    const d = computeDerived(this.player);
    const isOverload = this.zActiveTimer > 0 && (this.zActiveFruit === 'bara' || this.zActiveFruit === 'ushi' || this.zActiveFruit === 'suna');
    const spdMult = (this.awakenedTime > 0 ? 1.45 : 1) * (isOverload ? 2.0 : 1);
    this.combo = (this.combo % 3) + 1;
    const step: 1 | 2 | 3 = this.combo === 3 ? 3 : this.combo === 2 ? 2 : 1;
    this.comboReset = 1.45;
    this.swingDuration = step === 3 ? 0.34 : step === 2 ? 0.24 : 0.22;
    this.swingTimer = this.swingDuration;
    this.atkCd = Math.max(0.11, (step === 3 ? 0.5 : 0.4) / (d.attackSpeed * spdMult));
    this.squashX = step === 3 ? 1.26 : step === 2 ? 1.15 : 1.18;
    this.squashY = step === 3 ? 0.8 : 0.88;

    const cMult = step === 3 ? 1.42 : step === 2 ? 1.18 : 1;
    const hakiMult = this.armaduraActive ? getArmaduraProgress(this.player.armaduraXp).stageDef.dmgMult : 1;
    const awkMult = this.awakenedTime > 0 ? 1.4 : 1;
    const crit = Math.random() < d.critChance;
    const base = cls.id === 'navegante' ? d.magAtk : d.physAtk;
    const dmg = Math.round(base * cMult * hakiMult * awkMult * (crit ? d.critDmgMult : 1));
    const col = this.player.devilFruit ? DEVIL_FRUITS[this.player.devilFruit].auraColor : cls.accent;

    if (cls.isRanged) {
      retroAudio.shot();
      if (cls.id === 'tirador') {
        if (step === 1) {
          this.projectiles.push({
            x: this.px + this.facing * 24,
            y: this.py - 28,
            vx: this.facing * 620,
            vy: 0,
            r: 5,
            color: col,
            dmg,
            crit,
            isAoe: false,
            isFreeze: this.player.devilFruit === 'hie',
            isCannon: false,
            life: 0.78,
          });
        } else if (step === 2) {
          for (const dy of [-5, 5]) {
            this.projectiles.push({
              x: this.px + this.facing * 26,
              y: this.py - 28 + dy,
              vx: this.facing * 650,
              vy: dy * 4,
              r: 5,
              color: col,
              dmg: Math.round(dmg * 0.68),
              crit,
              isAoe: false,
              isFreeze: this.player.devilFruit === 'hie',
              isCannon: false,
              life: 0.78,
            });
          }
        } else {
          this.triggerShake(0.12, 3.5);
          for (const vy of [-70, 0, 70]) {
            this.projectiles.push({
              x: this.px + this.facing * 28,
              y: this.py - 28,
              vx: this.facing * 690,
              vy,
              r: vy === 0 ? 7 : 5,
              color: vy === 0 ? '#fde047' : col,
              dmg: Math.round(dmg * (vy === 0 ? 0.8 : 0.5)),
              crit,
              isAoe: vy === 0,
              isFreeze: this.player.devilFruit === 'hie',
              isCannon: false,
              life: 0.82,
            });
          }
        }
      } else {
        // Navegante 3-hit weather orb combo
        if (step === 3) this.triggerShake(0.14, 4);
        this.projectiles.push({
          x: this.px + this.facing * 26,
          y: this.py - (step === 2 ? 34 : 28),
          vx: this.facing * (step === 3 ? 640 : 590),
          vy: 0,
          r: step === 3 ? 15 : step === 2 ? 11 : 9,
          color: step === 3 ? '#fde047' : col,
          dmg,
          crit,
          isAoe: step === 3,
          isFreeze: this.player.devilFruit === 'hie',
          isCannon: false,
          life: 0.84,
        });
      }
    } else {
      retroAudio.sword();
      // Subtle forward momentum lunge per combo hit (no teleporting, pure combat feel!)
      if (!this.onShipDeck && !this.pilotingShip) {
        this.vx += this.facing * (step === 3 ? 145 : step === 2 ? 75 : 48);
      }
      const isGura = this.player.devilFruit === 'gura';
      const baseRange = isGura ? Math.max(cls.attackRange, 130) : cls.attackRange;
      const range = step === 3 ? Math.round(baseRange * 1.28) : step === 2 ? Math.round(baseRange * 1.08) : baseRange;
      this.slashTrails.push({
        x: this.px + this.facing * (step === 3 ? 18 : 12),
        y: this.py - 24,
        facing: this.facing,
        r: 40 + step * 11,
        color: this.armaduraActive ? '#c026d3' : step === 3 ? '#fde047' : col,
        life: step === 3 ? 0.3 : 0.22,
        maxLife: step === 3 ? 0.3 : 0.22,
        comboStep: step,
      });
      this.hitArea(this.px + this.facing * (range * 0.56), this.py - 24, range * 0.82, dmg, crit, col, false, true);
      if (step === 3) {
        this.triggerShake(0.14, 4.5);
        this.spawnRichBurst(this.px + this.facing * 54, this.py - 24, col, '#fde047', 14, 190);
      } else if (isGura) {
        this.triggerShake(0.14, 5);
        this.spawnRichBurst(this.px + this.facing * 52, this.py - 24, '#f8fafc', '#bae6fd', 14, 180);
      }
    }
  }

  public useSkill(skill: SkillDef) {
    if (this.modalOpen || this.castState || !this.guardCombatAllowed()) return;
    retroAudio.unlock();
    if ((this.cooldowns.get(skill.id) || 0) > 0) return;
    if (this.player.mp < skill.mpCost) {
      this.showBanner('MP insuficiente.');
      return;
    }

    const fid = this.player.devilFruit;
    const isFruitSkill = skill.key === 'K' || skill.key === 'L';
    const isAwk = isFruitSkill && this.isFruitAwakened();
    const isOtherAwk = isAwk && (fid === 'bara' || fid === 'ushi' || fid === 'suna');
    const skProg = getSkillProgress(this.player, skill.id);
    const skMult = getSkillMultipliers(skProg.level);
    const cdMult = (isOtherAwk || (isAwk && fid === 'goro') ? 0.5 : 1) * skMult.cdMult;
    const mp = isAwk && fid === 'ope' ? this.player.mp : Math.max(0, this.player.mp - skill.mpCost);

    this.cb.onHpMpWillFury({ hp: this.player.hp, mp, will: this.player.will, fury: this.player.fury });
    this.cooldowns.set(skill.id, Math.max(0.5, skill.cooldown * cdMult));

    const vfxMeta = classifySkillVfx(skill.id);
    const pal = getMasteryVisualPalette(skill.color, vfxMeta.secondary, skProg.level, isAwk, isAwk && fid === 'mera');
    const skColor = pal.primary;
    const radius = Math.max(120, skill.range * (isAwk ? 1.35 : 1) * skMult.sizeMult);

    // Enter STUN MODE (Cast Lock): player cannot move, jump, attack, or cast until finished!
    this.vx = 0;
    this.vy = Math.min(0, this.vy * 0.2);
    this.squashX = 0.84 - Math.min(0.1, (skProg.level - 1) * 0.01);
    this.squashY = 1.18 + Math.min(0.12, (skProg.level - 1) * 0.012);
    this.castState = {
      kind: 'skill',
      skill,
      name: skill.name,
      color: skColor,
      secondary: pal.secondary,
      accent: pal.accent,
      masteryLevel: skProg.level,
      vfxKind: vfxMeta.kind,
      isHeavy: vfxMeta.isHeavy || isAwk || skProg.level >= 6,
      windup: vfxMeta.windup,
      release: vfxMeta.release,
      elapsed: 0,
      released: false,
      radius,
      dashX: skill.dashX,
    };
    retroAudio.haki();
    this.spawnImplode(this.px, this.py - 28, skColor, pal.accent, (vfxMeta.isHeavy ? 18 : 10) + skProg.level * 2);
  }

  public triggerSkillMasteryUp(skillId: string, newLevel: number, baseColor: string) {
    const vfxMeta = classifySkillVfx(skillId);
    const pal = getMasteryVisualPalette(baseColor, vfxMeta.secondary, newLevel, false, false);
    this.masteryFlourishTimer = 1.25;
    this.squashX = 0.85;
    this.squashY = 1.22;
    this.triggerFlash(pal.primary, 0.16);
    this.triggerShake(0.24, 6);
    this.spawnRichBurst(this.px, this.py - 32, pal.primary, pal.accent, 28 + newLevel * 4, 290);
    this.activeVfx.push({
      id: this.vfxIdSeq++,
      kind: vfxMeta.kind,
      x: this.px,
      y: this.py,
      facing: this.facing,
      color: pal.primary,
      secondaryColor: pal.secondary,
      accentColor: pal.accent,
      masteryLevel: newLevel,
      radius: 150 + newLevel * 10,
      life: 0.65,
      maxLife: 0.65,
    });
    this.addText(`Nv.${newLevel} · ${pal.tierLabel}`, this.px, this.py - 74, pal.primary, true);
  }

  private executeSkillRelease(skill: SkillDef, castMeta: NonNullable<GranLineaEngine['castState']>) {
    const fid = this.player.devilFruit;
    const isFruitSkill = skill.key === 'K' || skill.key === 'L';
    const isAwk = isFruitSkill && this.isFruitAwakened();
    const isOtherAwk = isAwk && (fid === 'bara' || fid === 'ushi' || fid === 'suna');
    const skProg = getSkillProgress(this.player, skill.id);
    const skMult = getSkillMultipliers(skProg.level);
    const mLvl = castMeta.masteryLevel || skProg.level;
    const rangeMult = (isAwk ? (isOtherAwk ? 1.6 : fid === 'gomu' ? 2.2 : 1.35) : 1) * skMult.sizeMult;
    const dmgAwkMult = isAwk ? 1.45 : 1;

    const d = computeDerived(this.player);
    let hp = this.player.hp;
    if (skill.isHeal) {
      const healPct = isAwk && fid === 'tori' ? 0.64 : 0.32;
      const heal = Math.round(d.maxHp * healPct);
      hp = Math.min(d.maxHp, hp + heal);
      this.addText(`+${heal} HP`, this.px, this.py - 60, '#4ade80', false);
      if (isAwk && fid === 'tori' && this.player.disciple && this.player.disciple.mode !== 'HIDE') {
        this.addText(`+${Math.round(heal * 0.6)} Fénix`, this.discX, this.discY - 54, '#22d3ee', false);
      }
      this.cb.onHpMpWillFury({ hp, mp: this.player.mp, will: this.player.will, fury: this.player.fury });
      retroAudio.heal();
    }
    if (skill.id === 'df_tori_l') {
      this.phoenixFormTimer = Math.max(this.phoenixFormTimer, 10);
      this.spawnRichBurst(this.px, this.py - 30, '#22d3ee', '#fde047', 34, 290);
      this.showBanner('¡Transformación: Fénix Azul (10s · Vuelo libre)!', 2.8);
    } else if (skill.id === 'df_tori_k') {
      const nextDur = this.phoenixFormTimer > 0 ? Math.min(14, this.phoenixFormTimer + 4) : 6;
      this.phoenixFormTimer = nextDur;
      this.spawnRichBurst(this.px, this.py - 28, '#38bdf8', '#fde047', 22, 230);
    }

    const skColor = castMeta.color;
    this.swingTimer = castMeta.release;
    this.squashX = 1.28 + Math.min(0.14, (mLvl - 1) * 0.015);
    this.squashY = 0.78 - Math.min(0.1, (mLvl - 1) * 0.01);
    if (castMeta.isHeavy) {
      this.triggerFlash(skColor, 0.14 + Math.min(0.08, mLvl * 0.008));
      this.hitStopTimer = 0.045;
      this.triggerShake(0.38, isAwk ? 13 : 8 + Math.floor(mLvl / 2));
    } else {
      this.hitStopTimer = 0.022;
      this.triggerShake(0.18, 4 + Math.floor(mLvl / 3));
    }

    // Spawn the bespoke anime Skill VFX evolved for current mastery level!
    this.activeVfx.push({
      id: this.vfxIdSeq++,
      kind: castMeta.vfxKind,
      x: this.px,
      y: this.py,
      facing: this.facing,
      color: skColor,
      secondaryColor: castMeta.secondary,
      accentColor: castMeta.accent,
      masteryLevel: mLvl,
      radius: castMeta.radius,
      life: Math.max(0.38, castMeta.release + 0.14 + (mLvl - 1) * 0.025),
      maxLife: Math.max(0.38, castMeta.release + 0.14 + (mLvl - 1) * 0.025),
      isAwk,
    });
    this.cb.onCastSkill?.({
      skillId: skill.id,
      kind: castMeta.vfxKind,
      x: Math.round(this.px),
      y: Math.round(this.py),
      facing: this.facing,
      color: skColor,
      secondaryColor: castMeta.secondary,
      accentColor: castMeta.accent,
      radius: Math.round(castMeta.radius),
      label: skill.name,
      masteryLevel: mLvl,
      isAwk,
      isProjectile: Boolean(skill.isProjectile),
      multiHit: skill.multiHit || 1,
      isRoom: Boolean(skill.isRoom),
      isMeteors: Boolean(skill.isMeteors),
      isAoe: Boolean(skill.isAoe),
    });

    // Primary + Mastery-scaled secondary particle bursts!
    const burstX = this.px + (skill.isAoe ? 0 : this.facing * 42);
    this.spawnRichBurst(
      burstX,
      this.py - 28,
      skColor,
      castMeta.secondary,
      (castMeta.isHeavy ? 38 : 22) + (mLvl - 1) * 5,
      (castMeta.isHeavy ? 310 : 230) + mLvl * 10,
    );
    if (mLvl >= 3) {
      this.spawnRichBurst(burstX, this.py - 28, castMeta.accent, '#ffffff', 6 + mLvl * 2, 260 + mLvl * 14);
    }
    if (mLvl >= 6) {
      for (let i = 0; i < Math.min(4, mLvl - 4); i++) {
        this.afterimages.push({ x: this.px - this.facing * i * 12, y: this.py, life: 0.34 - i * 0.05 });
      }
    }

    if (skill.damageMult <= 0) return;

    const hakiMult = this.armaduraActive ? getArmaduraProgress(this.player.armaduraXp).stageDef.dmgMult : 1;
    const furyMult = this.awakenedTime > 0 ? 1.45 : 1;
    const crit = Math.random() < Math.min(0.9, d.critChance + 0.14);
    const dmg = Math.round(
      (skill.kind === 'magico' ? d.magAtk : d.physAtk) *
        skill.damageMult *
        hakiMult *
        furyMult *
        dmgAwkMult *
        skMult.dmgMult *
        d.skillDmgMult *
        (crit ? d.critDmgMult : 1),
    );

    this.slashTrails.push({
      x: this.px + this.facing * 14,
      y: this.py - 26,
      facing: this.facing,
      r: 58 * skMult.sizeMult,
      color: skColor,
      life: 0.34,
      maxLife: 0.34,
    });

    if (skill.dashX) {
      this.vx = this.facing * skill.dashX * 2.8;
      for (let i = 0; i < 3; i++) {
        this.afterimages.push({ x: this.px - this.facing * i * 16, y: this.py, life: 0.35 - i * 0.06 });
      }
    }
    if (skill.isSeparate) this.separateTimer = 1.6;
    if (skill.isQuake) {
      this.triggerShake(0.5, isAwk ? 16 : 12);
      if (isAwk && fid === 'gura') {
        for (const en of this.enemies) {
          if (en.alive && en.x >= this.camX - 60 && en.x <= this.camX + this.canvas.width + 60) {
            en.x += (this.px - en.x) * 0.38;
            this.damageEnemy(en, dmg, crit, skColor, false, false, false, skill.id);
          }
        }
        return;
      }
    }
    if (skill.isRoom) {
      const r = isAwk && fid === 'ope' ? Math.max(this.canvas.width, 900) : skill.range * rangeMult;
      this.roomEffect = { x: this.px, y: this.py - 24, r, life: 3.6, maxLife: 3.6 };
      retroAudio.haki();
      this.hitArea(this.px, this.py - 24, r, dmg, crit, skColor, true, false, skill.id);
      return;
    }
    if (skill.isMeteors) {
      retroAudio.boom();
      for (let i = 0; i < (isAwk ? 9 : 6); i++) {
        this.meteors.push({
          x: this.px + this.facing * (50 + i * 50) + (Math.random() - 0.5) * 40,
          y: this.py - 320 - i * 44,
          vy: 580,
          r: (isAwk ? 24 : 18) * skMult.sizeMult,
          dmg: Math.round(dmg * 0.45),
          crit,
          color: skColor,
          skillId: skill.id,
        });
      }
      return;
    }
    if (skill.isStretch) {
      this.stretchVisual = isAwk && fid === 'gomu' ? 0.58 : 0.38;
      retroAudio.sword();
      this.hitArea(this.px + this.facing * (skill.range * 0.5 * rangeMult), this.py - 26, skill.range * (isAwk ? 1.15 : 0.62) * skMult.sizeMult, dmg, crit, isAwk ? '#0f172a' : skColor, false, false, skill.id);
      return;
    }
    if (skill.isProjectile) {
      const count = skill.multiHit || 1;
      retroAudio.shot();
      const pSpd = isAwk && fid === 'mera' ? 1050 : 600;
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          x: this.px + this.facing * (28 + i * 26),
          y: this.py - 28 + (count > 1 ? (i - 1) * 14 : 0),
          vx: this.facing * pSpd,
          vy: 0,
          r: (skill.isAoe ? 18 : 11) * (isAwk ? 1.45 : 1) * skMult.sizeMult,
          color: skColor,
          dmg,
          crit,
          isAoe: Boolean(skill.isAoe),
          isFreeze: Boolean(skill.isFreeze),
          isCannon: false,
          life: 0.95,
          skillId: skill.id,
        });
      }
      return;
    }

    if (skill.isFreeze) retroAudio.freeze();
    else retroAudio.boom();
    const hits = skill.multiHit || 1;
    for (let i = 0; i < hits; i++) {
      this.hitArea(this.px + (skill.isAoe ? 0 : this.facing * 55), this.py - 24, skill.range * rangeMult, dmg, crit, skColor, Boolean(skill.isFreeze), false, skill.id);
    }
  }

  public fireCannon() {
    if (!this.currentZone.isSeaZone || !this.pilotingShip || this.inWater || this.atkCd > 0) return;
    this.atkCd = 0.48;
    retroAudio.boom();
    const d = computeDerived(this.player);
    this.projectiles.push({
      x: this.shipX + this.shipDir * 60,
      y: SEA_Y - 16,
      vx: this.shipDir * 540,
      vy: -60,
      r: 11,
      color: '#1f2937',
      dmg: Math.round(d.physAtk * 2.1 + this.player.shipTier * 55),
      crit: false,
      isAoe: true,
      isFreeze: false,
      isCannon: true,
      life: 1.5,
    });
    this.spawnBurst(this.shipX + this.shipDir * 64, SEA_Y - 16, '#fb923c', 10, 140);
  }

  private doJump() {
    if (this.pilotingShip || this.modalOpen || this.castState) return;
    const isFruitUser = Boolean(this.player.devilFruit);
    if (this.inWater) {
      // Allow scrambling jump out of water back onto ship deck or Muelle (weaker for Fruit users!)
      this.vy = isFruitUser ? -415 : -495;
      this.grounded = false;
      this.jumpsLeft = 1;
      this.inWater = false;
      retroAudio.jump();
      this.spawnBurst(this.px, SEA_Y + 4, '#bae6fd', 10, 130);
      return;
    }
    const canToriFly = this.player.devilFruit === 'tori';
    const inPhoenix = canToriFly && this.phoenixFormTimer > 0;
    if (this.jumpsLeft > 0 || canToriFly) {
      this.vy = inPhoenix ? -440 : canToriFly && this.jumpsLeft <= 0 ? -360 : -520;
      this.grounded = false;
      if (!canToriFly || this.jumpsLeft > 0) this.jumpsLeft = Math.max(0, this.jumpsLeft - 1);
      retroAudio.jump();
      this.spawnBurst(this.px, this.py, inPhoenix ? '#fde047' : canToriFly ? '#22d3ee' : '#e2e8f0', inPhoenix ? 10 : 6, inPhoenix ? 120 : 80);
    }
  }

  private triggerShake(duration: number, intensity: number) {
    if (!this.settings.screenShake) return;
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnZoneEnemies(z: ZoneDef) {
    if (z.isSafeZone || z.enemyIds.length === 0) return;
    const minSpawn = z.startX + 420;
    const maxSpawn = Math.max(minSpawn + 120, z.endX - 540);
    const span = maxSpawn - minSpawn;
    const count = z.enemyIds.length > 1 ? 10 : 8;
    for (let i = 0; i < count; i++) {
      const defId = z.enemyIds[i % z.enemyIds.length];
      const tpl = ENEMIES[defId];
      if (!tpl) continue;
      const ex = minSpawn + (i / Math.max(1, count - 1)) * span;
      const race = tpl.race || pickRaceForZone(z.id, 'island');
      const scaledHp = Math.round(tpl.maxHp * RACE_META[race].hpMult);
      this.enemies.push({
        id: `${z.id}_e_${i}`,
        defId: tpl.id,
        homeX: ex,
        x: ex,
        y: z.groundY,
        vx: 0,
        facing: -1,
        hp: scaledHp,
        maxHp: scaledHp,
        alive: true,
        respawn: 0,
        atkCd: 1,
        walkPhase: i,
        frozen: 0,
        hitFlash: 0,
        specialCd: 3.5 + (i % 3),
        obsCd: 0,
        poisonTimer: 0,
        poisonTick: 0,
        poisonDmg: 0,
        race,
      });
    }
    if (z.bossId && ENEMIES[z.bossId]) {
      const bTpl = ENEMIES[z.bossId];
      const bx = z.endX - 360;
      this.enemies.push({
        id: `${z.id}_boss`,
        defId: bTpl.id,
        homeX: bx,
        x: bx,
        y: z.groundY,
        vx: 0,
        facing: -1,
        hp: bTpl.maxHp,
        maxHp: bTpl.maxHp,
        alive: true,
        respawn: 0,
        atkCd: 1.5,
        walkPhase: 0,
        frozen: 0,
        hitFlash: 0,
        specialCd: 3.2,
        obsCd: 0,
        poisonTimer: 0,
        poisonTick: 0,
        poisonDmg: 0,
      });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
  }

  private resize = () => {
    const parent = this.canvas.parentElement;
    this.canvas.width = parent ? parent.clientWidth : window.innerWidth;
    this.canvas.height = parent ? parent.clientHeight : window.innerHeight;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (e.button === 0 && !this.modalOpen) {
      if (this.pilotingShip) this.fireCannon();
      else this.basicAttack();
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    const kb = this.settings.keybinds;
    this.keys.add(k);
    if (k === kb.mapa) {
      this.cb.onOpenModal('mapa');
      return;
    }
    if (k === kb.inventario) {
      this.cb.onOpenModal('inventario');
      return;
    }
    if (k === kb.stats) {
      this.cb.onOpenModal('stats');
      return;
    }
    if (k === kb.habilidades) {
      this.cb.onOpenModal('habilidades');
      return;
    }
    if (this.modalOpen) return;

    if (k === kb.jump || k === 'arrowup') this.doJump();
    else if (k === kb.attack) this.basicAttack();
    else if (k === ' ') {
      e.preventDefault();
      if (this.pilotingShip) this.fireCannon();
      else this.doJump();
    } else if (k === kb.interact) {
      const npc = this.getNearNpc();
      if (npc) this.cb.onInteractNpc(npc);
      else this.toggleShip();
    } else if (k === kb.hakiArmadura) this.activateArmadura();
    else if (k === kb.hakiObservacion) this.activateObservacion();
    else if (k === kb.despertarR) this.activateAwakening();
    else if (k === kb.ultimateZ) this.useZUltimate();
    else if (k === kb.skill1) {
      const sk = CLASSES[this.player.classId].skills[0];
      if (sk) this.useSkill(sk);
    } else if (k === kb.skill2) {
      const sk = CLASSES[this.player.classId].skills[1];
      if (sk) this.useSkill(sk);
    } else if (k === kb.skill3) {
      const sk = CLASSES[this.player.classId].skills[2];
      if (sk) this.useSkill(sk);
    } else if (k === kb.skill4) {
      const sk = CLASSES[this.player.classId].skills[3];
      if (sk) this.useSkill(sk);
    } else if (k === kb.fruit1 && this.player.devilFruit) {
      const sk = DEVIL_FRUITS[this.player.devilFruit].skills[0];
      if (sk) this.useSkill(sk);
    } else if (k === kb.fruit2 && this.player.devilFruit) {
      const sk = DEVIL_FRUITS[this.player.devilFruit].skills[1];
      if (sk) this.useSkill(sk);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private loop = (ts: number) => {
    if (this.stopped) return;
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.update(dt);
    this.render();
    this.raf = requestAnimationFrame(this.loop);
  };

  private isInSea(x: number): boolean {
    if (!this.currentZone.isSeaZone) return false;
    if (x <= SEA_MUELLE_LEFT_END || x >= SEA_MUELLE_RIGHT_START) return false;
    if (Math.abs(x - this.shipX) <= this.getShipDeckHalfW()) return false;
    return true;
  }

  private getNearDock(): ZoneId | null {
    const seaPortal = this.currentZone.portals.find(
      (p) => isSeaZoneId(p.targetZoneId) && Math.abs(this.px - p.x) < 165
    );
    if (seaPortal) return seaPortal.targetZoneId;
    if (this.currentZone.isSeaZone && Math.abs(this.px - this.shipX) < this.getShipDeckHalfW() + 45) {
      return this.currentZone.id;
    }
    return null;
  }

  private getNearNpc(): NpcDef | null {
    if (!this.currentZone.isSafeZone) return null;
    for (const n of this.npcs) {
      if (Math.hypot(this.px - n.x, this.py - n.y) < 76) return n;
    }
    return null;
  }

  private update(dt: number) {
    // 40ms Hit-stop micro-pause on crits / boss kills for juicy combat impact!
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }
    this.time += dt;
    if (this.portalCooldown > 0) this.portalCooldown -= dt;
    if (this.portalWarnCooldown > 0) this.portalWarnCooldown -= dt;
    if (this.safeWarnCooldown > 0) this.safeWarnCooldown -= dt;
    if (this.atkCd > 0) this.atkCd -= dt;
    if (this.swingTimer > 0) this.swingTimer -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.duelHitCd > 0) this.duelHitCd = Math.max(0, this.duelHitCd - dt);
    if (this.stretchVisual > 0) this.stretchVisual -= dt;
    if (this.separateTimer > 0) this.separateTimer -= dt;
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    if (this.levelUpTimer > 0) this.levelUpTimer = Math.max(0, this.levelUpTimer - dt);
    if (this.roomEffect) {
      this.roomEffect.life -= dt;
      if (this.roomEffect.life <= 0) this.roomEffect = null;
    }
    if (this.awakenedTime > 0) this.awakenedTime -= dt;
    if (this.zCooldown > 0) this.zCooldown = Math.max(0, this.zCooldown - dt);
    if (this.zActiveTimer > 0) {
      this.zActiveTimer = Math.max(0, this.zActiveTimer - dt);
      if (this.zActiveTimer <= 0) this.zActiveFruit = null;
    }
    if (this.iceAgeTimer > 0) this.iceAgeTimer = Math.max(0, this.iceAgeTimer - dt);
    if (this.worldTiltTimer > 0) this.worldTiltTimer = Math.max(0, this.worldTiltTimer - dt);
    if (this.punctureTimer > 0) this.punctureTimer = Math.max(0, this.punctureTimer - dt);
    if (this.ritualTimer > 0) this.ritualTimer = Math.max(0, this.ritualTimer - dt);
    for (let i = this.volcanoes.length - 1; i >= 0; i--) {
      this.volcanoes[i].life -= dt;
      if (this.volcanoes[i].life <= 0) this.volcanoes.splice(i, 1);
    }
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    for (let i = this.activeVfx.length - 1; i >= 0; i--) {
      this.activeVfx[i].life -= dt;
      if (this.activeVfx[i].life <= 0) this.activeVfx.splice(i, 1);
    }
    for (let i = this.slashTrails.length - 1; i >= 0; i--) {
      this.slashTrails[i].life -= dt;
      if (this.slashTrails[i].life <= 0) this.slashTrails.splice(i, 1);
    }
    if (this.masteryFlourishTimer > 0) this.masteryFlourishTimer = Math.max(0, this.masteryFlourishTimer - dt);
    // Stun Mode Skill Cast State Machine (Windup -> Explosive Release -> Recovery Lock)
    if (this.castState) {
      const cs = this.castState;
      const mLvl = cs.masteryLevel || 1;
      cs.elapsed += dt;
      this.castParticleTick -= dt;
      if (!cs.released && cs.elapsed < cs.windup) {
        if (this.castParticleTick <= 0) {
          this.castParticleTick = Math.max(0.026, 0.048 - mLvl * 0.002);
          this.spawnImplode(this.px, this.py - 28, cs.color, mLvl >= 3 ? cs.accent : cs.secondary, 3 + Math.ceil(mLvl * 0.7));
        }
      } else if (!cs.released && cs.elapsed >= cs.windup) {
        cs.released = true;
        if (cs.kind === 'skill' && cs.skill) {
          this.executeSkillRelease(cs.skill, cs);
        } else if (cs.kind === 'z_ultimate' && cs.fruitId) {
          this.executeZUltimateRelease(cs.fruitId);
        }
      } else if (cs.released && this.castParticleTick <= 0) {
        this.castParticleTick = Math.max(0.028, 0.052 - mLvl * 0.002);
        if (cs.dashX && Math.abs(this.vx) > 60) {
          this.afterimages.push({ x: this.px, y: this.py, life: 0.25 + mLvl * 0.015 });
        }
        const emitCount = 1 + Math.floor(mLvl / 2.2);
        for (let k = 0; k < emitCount; k++) {
          const pick = k % 3;
          this.particles.push({
            x: this.px + (Math.random() - 0.5) * (44 + mLvl * 3),
            y: this.py - 12 - Math.random() * (44 + mLvl * 2),
            vx: this.facing * (50 + Math.random() * (140 + mLvl * 10)),
            vy: -40 - Math.random() * (90 + mLvl * 8),
            size: 4 + Math.random() * (5 + mLvl * 0.4),
            color: pick === 0 ? cs.color : pick === 1 ? cs.accent : cs.secondary,
            shape: pick === 0 ? 'star' : 'spark',
            gravity: -40,
            drag: 0.94,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 12,
            life: 0.34 + mLvl * 0.018,
            maxLife: 0.34 + mLvl * 0.018,
          });
        }
      }
      if (cs.elapsed >= cs.windup + cs.release) {
        this.castState = null;
      }
    }
    // Enkai: Prominencia 8s blue star DoT
    if (this.enkaiTimer > 0) {
      this.enkaiTimer -= dt;
      this.enkaiTick -= dt;
      if (this.enkaiTick <= 0) {
        this.enkaiTick = 0.6;
        const dd = computeDerived(this.player);
        this.hitArea(this.px, this.py - 30, 320, Math.round(dd.magAtk * 1.1), true, '#38bdf8', false, false);
        this.spawnBurst(this.px, this.py - 120, '#38bdf8', 8, 150);
      }
    }
    // Smooth squash & stretch spring back to 1
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }
    if (this.rareBannerTimer > 0) {
      this.rareBannerTimer -= dt;
      if (this.rareBannerTimer <= 0) this.rareBanner = null;
    }
    // Alabasta sandstorm cycle
    const curZone = this.currentZone;
    if (curZone.id === 'alabasta') {
      this.sandstormTimer += dt;
      this.sandstormActive = Math.sin(this.sandstormTimer * 0.16) > 0.28;
    } else {
      this.sandstormActive = false;
    }
    if (this.comboReset > 0) {
      this.comboReset -= dt;
      if (this.comboReset <= 0) this.combo = 0;
    }
    for (const [id, v] of this.cooldowns) {
      if (v <= dt) this.cooldowns.delete(id);
      else this.cooldowns.set(id, v - dt);
    }

    // Sea King 5-minute timer
    if (!this.seaKing.active) {
      this.seaKing.timerSec -= dt;
      if (this.seaKing.timerSec <= 0) this.spawnSeaKingNow();
    }
    // Kraken Abisal timer (spawns across progressive sea routes!)
    if (!this.kraken.active) {
      this.kraken.timerSec -= dt;
      if (this.kraken.timerSec <= 0) this.spawnKrakenNow();
    }

    // Special One Piece World Bosses are server-authoritative and spawn automatically every 20 minutes across combat zones.

    // Wild Devil Fruit Tree 10-minute timer & proximity pickup (only in matching combat zone)
    if (!this.wildFruit.active) {
      this.wildFruit.timerSec -= dt;
      if (this.wildFruit.timerSec <= 0) this.spawnWildFruitNow();
    } else if (
      this.wildFruit.zoneId === curZone.id &&
      Math.hypot(this.px - this.wildFruit.x, this.py - this.wildFruit.y) < 52
    ) {
      const fId = this.wildFruit.fruitId;
      const fDef = DEVIL_FRUITS[fId];
      const item = makeItem(`fruta_${fId}`, 1);
      this.wildFruit.active = false;
      this.wildFruit.timerSec = 600;
      retroAudio.levelUp();
      this.spawnBurst(this.px, this.py - 32, fDef.auraColor, 28, 220);
      this.addText(`¡${fDef.name}!`, this.px, this.py - 72, RARITY_COLORS[fDef.rarity], true);
      this.cb.onGainReward({ item });
      this.showBanner(`¡Encontraste una ${fDef.name} salvaje! Guardada en tu Mochila.`, 5.2);
    }

    // Haki Willpower drain / regen (scales with Armament Haki mastery stage!)
    if (this.armaduraDefXpCd > 0) this.armaduraDefXpCd = Math.max(0, this.armaduraDefXpCd - dt);
    if (this.armaduraActive && this.player.will > 0) {
      const drain = getArmaduraProgress(this.player.armaduraXp).stageDef.willDrainPerSec;
      const w = Math.max(0, this.player.will - dt * drain);
      if (w === 0) this.armaduraActive = false;
      this.player.will = w;
    } else if (!this.armaduraActive && this.player.will < 100) {
      this.player.will = Math.min(100, this.player.will + dt * 7);
    }

    const d = computeDerived(this.player);
    let move = 0;
    if (!this.modalOpen && !this.castState && !this.transitioning) {
      const kb = this.settings.keybinds;
      if (this.keys.has(kb.left) || this.keys.has('arrowleft') || this.touch.left) move -= 1;
      if (this.keys.has(kb.right) || this.keys.has('arrowright') || this.touch.right) move += 1;
    }
    if (move !== 0) this.facing = move > 0 ? 1 : -1;

    const z = this.currentZone;
    const isSea = Boolean(z.isSeaZone);
    this.knockUpActive = false;

    if (isSea) {
      const deckHW = this.getShipDeckHalfW();
      const maxShipSpd = 230 + this.player.shipTier * 48;
      const accel = 460 + this.player.shipTier * 60;

      // 1. Physical ship momentum, acceleration, water drag & Muelle bumpers!
      if (this.pilotingShip && !this.modalOpen && !this.castState && !this.transitioning) {
        if (move !== 0) {
          this.shipDir = move > 0 ? 1 : -1;
          this.shipVx += move * accel * dt;
          if (Math.abs(this.shipVx) > maxShipSpd) {
            this.shipVx = Math.sign(this.shipVx) * maxShipSpd;
          }
        } else {
          this.shipVx *= Math.pow(0.28, dt);
          if (Math.abs(this.shipVx) < 4) this.shipVx = 0;
        }
      } else {
        // Ship coasts smoothly on its own inertia when you release the helm!
        this.shipVx *= Math.pow(0.38, dt);
        if (Math.abs(this.shipVx) < 3) this.shipVx = 0;
      }

      const prevShipX = this.shipX;
      this.shipX += this.shipVx * dt;
      const minShipX = SEA_MUELLE_LEFT_END + deckHW - 12;
      const maxShipX = SEA_MUELLE_RIGHT_START - deckHW + 12;
      if (this.shipX < minShipX) {
        this.shipX = minShipX;
        this.shipVx = 0;
      } else if (this.shipX > maxShipX) {
        this.shipX = maxShipX;
        this.shipVx = 0;
      }
      const shipDeltaX = this.shipX - prevShipX;
      this.lastShipDeltaX = shipDeltaX;

      // Rich foam wake & bow spray particles when ship glides through waves
      if (Math.abs(this.shipVx) > 28) {
        if (Math.random() < 0.45) {
          this.particles.push({
            x: this.shipX - Math.sign(this.shipVx) * (deckHW - 6),
            y: SEA_Y + 6 + Math.random() * 6,
            vx: -this.shipVx * 0.25 + (Math.random() - 0.5) * 28,
            vy: -16 - Math.random() * 20,
            size: 4 + Math.random() * 4.5,
            color: 'rgba(224,242,254,0.85)',
            life: 0.48,
            maxLife: 0.48,
            shape: 'circle',
          });
        }
        // Bow splash mist kicking up at prow
        if (Math.abs(this.shipVx) > 110 && Math.random() < 0.42) {
          this.particles.push({
            x: this.shipX + Math.sign(this.shipVx) * (deckHW + 10),
            y: SEA_Y + 2,
            vx: -this.shipVx * 0.14 + (Math.random() - 0.5) * 32,
            vy: -42 - Math.random() * 44,
            size: 3 + Math.random() * 3.5,
            color: 'rgba(240,249,255,0.9)',
            life: 0.36,
            maxLife: 0.36,
            shape: 'circle',
            gravity: 220,
          });
        }
      }

      // 2. Player physics: piloting helm | walking freely on moving ship deck | standing on Muelle | fallen in water!
      if (this.pilotingShip) {
        this.onShip = true;
        this.onShipDeck = true;
        this.inWater = false;
        this.facing = this.shipDir;
        this.px = this.shipX - this.shipDir * 12;
        this.py = SEA_Y - 14;
        this.vx = this.shipVx;
        this.vy = 0;
        this.grounded = true;
        this.jumpsLeft = 2;
        this.waterDmgTimer = 0.55;
      } else {
        const isFruitUser = Boolean(this.player.devilFruit);
        const swimFactor = this.inWater ? (isFruitUser ? 0.38 : 0.64) : 1;
        const spd =
          d.moveSpeed *
          swimFactor *
          (this.awakenedTime > 0 || this.zActiveTimer > 0 ? 1.38 : 1);
        if (this.castState || this.transitioning) {
          this.vx = this.castState?.released && this.castState.dashX ? this.vx * Math.pow(0.25, dt) : 0;
        } else {
          this.vx = move * spd + (Math.abs(this.vx) > spd ? this.vx * 0.72 : 0);
        }

        // Carry player smoothly with the ship deck when standing on it!
        if (this.onShipDeck && this.grounded) {
          this.px += shipDeltaX;
        }
        this.px = Math.max(z.startX + 42, Math.min(z.endX - 42, this.px + this.vx * dt));
        if (move !== 0 && !this.inWater) {
          this.walkPhase += dt * 12;
        }

        const prevY = this.py;
        const onLeftMuelle = this.px <= SEA_MUELLE_LEFT_END;
        const onRightMuelle = this.px >= SEA_MUELLE_RIGHT_START;
        const overDeck = Math.abs(this.px - this.shipX) <= deckHW;
        const deckSurfaceY = SEA_Y - 14;

        const holdingJump = !this.castState && !this.transitioning && (this.keys.has(' ') || this.keys.has('w') || this.keys.has('arrowup') || this.touch.jump);
        const canFloat = this.player.devilFruit === 'tori' || this.zActiveFruit === 'gomu';
        const inPhoenix = this.player.devilFruit === 'tori' && this.phoenixFormTimer > 0;
        const gravity = this.inWater ? 420 : this.castState && !this.castState.released ? 180 : inPhoenix && holdingJump ? -360 : inPhoenix ? 180 : canFloat && holdingJump ? 220 : 1260;
        this.vy += gravity * dt;
        this.py += this.vy * dt;

        this.grounded = false;
        this.onShipDeck = false;
        this.onShip = false;

        if ((onLeftMuelle || onRightMuelle || overDeck) && prevY <= deckSurfaceY + 12 && this.py >= deckSurfaceY && this.vy >= 0) {
          this.py = deckSurfaceY;
          this.vy = 0;
          this.grounded = true;
          this.jumpsLeft = 2;
          this.inWater = false;
          this.waterDmgTimer = 0.55;
          if (overDeck && !onLeftMuelle && !onRightMuelle) {
            this.onShipDeck = true;
            this.onShip = true;
          }
        } else if (this.py >= SEA_Y + 4 && !onLeftMuelle && !onRightMuelle && !overDeck) {
          if (this.iceAgeTimer > 0) {
            // Aokiji Ice Age lets you stand on frozen ocean!
            this.py = SEA_Y - 4;
            this.vy = 0;
            this.grounded = true;
            this.jumpsLeft = 2;
            this.inWater = false;
          } else {
            // Player FELL INTO THE WATER!
            const wasInWater = this.inWater;
            this.inWater = true;
            this.py = SEA_Y + 18 + Math.sin(this.time * 4.5) * 4;
            this.vy = 0;
            if (!wasInWater) {
              this.spawnBurst(this.px, SEA_Y + 2, '#bae6fd', 18, 175);
              retroAudio.boom();
              this.addText(
                isFruitUser ? '¡Al agua! (x4 Daño)' : '¡Al agua!',
                this.px,
                SEA_Y - 44,
                isFruitUser ? '#c084fc' : '#38bdf8',
                true
              );
            }
            // Water splash bubbles while struggling in sea
            if (Math.random() < 0.25) {
              this.particles.push({
                x: this.px + (Math.random() - 0.5) * 24,
                y: SEA_Y + 4,
                vx: (Math.random() - 0.5) * 40,
                vy: -35 - Math.random() * 25,
                size: 3 + Math.random() * 4,
                color: isFruitUser ? '#a855f7' : '#bae6fd',
                life: 0.45,
                maxLife: 0.45,
              });
            }
            // Continuous water damage — 4x higher for Devil Fruit users!
            this.waterDmgTimer -= dt;
            if (this.waterDmgTimer <= 0) {
              this.waterDmgTimer = 0.55;
              const baseTick = Math.max(5, Math.round(d.maxHp * 0.03));
              const dmg = isFruitUser ? baseTick * 4 : baseTick;
              this.applyWaterDamage(dmg, isFruitUser);
            }
          }
        } else {
          this.inWater = false;
        }
      }
    } else {
      // Standard land island physics
      this.onShip = false;
      this.pilotingShip = false;
      this.onShipDeck = false;
      this.inWater = false;
      this.waterDmgTimer = 0.55;
      const inPhoenix = this.player.devilFruit === 'tori' && this.phoenixFormTimer > 0;
      const spd = d.moveSpeed * (this.awakenedTime > 0 || this.zActiveTimer > 0 ? 1.38 : 1) * (inPhoenix ? 1.28 : 1);
      if (this.castState || this.transitioning) {
        this.vx = this.castState?.released && this.castState.dashX ? this.vx * Math.pow(0.25, dt) : 0;
      } else {
        this.vx = move * spd + (Math.abs(this.vx) > spd ? this.vx * 0.72 : 0);
      }
      this.px = Math.max(z.startX + 42, Math.min(z.endX - 42, this.px + this.vx * dt));
      if (move !== 0) {
        this.walkPhase += dt * 12;
        this.dustTick -= dt;
        if (this.grounded && this.dustTick <= 0) {
          this.dustTick = 0.14;
          this.particles.push({
            x: this.px - this.facing * 8,
            y: this.py - 2,
            vx: -this.facing * (25 + Math.random() * 25),
            vy: -20 - Math.random() * 20,
            size: 4 + Math.random() * 3,
            color: inPhoenix ? '#22d3ee' : this.zActiveFruit === 'gomu' ? '#ffffff' : this.iceAgeTimer > 0 ? '#bae6fd' : 'rgba(255,255,255,0.55)',
            life: 0.35,
            maxLife: 0.35,
          });
        }
      }

      const prevY = this.py;
      const wasGrounded = this.grounded;
      const holdingJump = !this.castState && !this.transitioning && (this.keys.has(' ') || this.keys.has('w') || this.keys.has('arrowup') || this.touch.jump);
      const canFloat = this.player.devilFruit === 'tori' || this.zActiveFruit === 'gomu';
      const gravity = this.castState && !this.castState.released
        ? 180
        : inPhoenix && holdingJump
          ? -380
          : inPhoenix
            ? 190
            : canFloat && holdingJump
              ? (this.zActiveFruit === 'gomu' ? -300 : 220)
              : 1260;
      this.vy += gravity * dt;
      if (inPhoenix) this.vy = Math.max(-320, Math.min(260, this.vy));
      this.py += this.vy * dt;
      if (canFloat && this.py < 80) {
        this.py = 80;
        if (this.vy < 0) this.vy = 0;
      }
      this.grounded = false;

      for (const pl of z.platforms) {
        if (this.px >= pl.x - 10 && this.px <= pl.x + pl.w + 10) {
          if (prevY <= pl.y + 8 && this.py >= pl.y && this.vy >= 0) {
            this.py = pl.y;
            if (this.zActiveFruit === 'gomu' && this.vy > 220) {
              this.vy = -440;
              this.spawnBurst(this.px, this.py, '#ffffff', 8, 120);
            } else {
              if (!wasGrounded && this.vy > 200) {
                this.squashX = 1.24;
                this.squashY = 0.78;
              }
              this.vy = 0;
              this.grounded = true;
              this.jumpsLeft = 2;
            }
          }
        }
      }
      if (this.py >= z.groundY) {
        this.py = z.groundY;
        if (this.zActiveFruit === 'gomu' && this.vy > 240) {
          this.vy = -480;
          this.spawnBurst(this.px, this.py, '#ffffff', 10, 140);
          this.squashX = 1.3;
          this.squashY = 0.72;
        } else {
          if (!wasGrounded && this.vy > 200) {
            this.squashX = 1.24;
            this.squashY = 0.78;
          }
          this.vy = 0;
          this.grounded = true;
          this.jumpsLeft = 2;
        }
      }
    }

    // Check zone portals at map edges (quest-completion gate — level never blocks crossing!)
    if (!this.transitioning && !this.modalOpen && this.portalCooldown <= 0) {
      for (const p of z.portals) {
        if (Math.abs(this.px - p.x) < p.radius && Math.abs(this.py - p.y) < 90) {
          const unlock = getZoneUnlockStatus(this.player, p.targetZoneId);
          if (!unlock.unlocked) {
            if (this.portalWarnCooldown <= 0) {
              this.portalWarnCooldown = 1.8;
              this.addText(`🔒 ${unlock.claimed}/${unlock.total} misiones`, this.px, this.py - 68, '#fbbf24', true);
              this.showBanner(`🔒 ${p.label}: ${unlock.message}`, 3.2);
            }
          } else {
            this.triggerZoneTransition(p.targetZoneId, p.targetSpawnX, false);
          }
          break;
        }
      }
    }

    // Tick chest respawn cooldowns so players never get stuck on chest quests
    if (this.chestRespawnTimers.size > 0) {
      for (const [cid, rem] of this.chestRespawnTimers) {
        const nextRem = rem - dt;
        if (nextRem <= 0) {
          this.chestRespawnTimers.delete(cid);
          const prefix = `${z.id}_chest_`;
          if (cid.startsWith(prefix)) {
            const idx = Number(cid.slice(prefix.length));
            const rx = z.chestXs[idx];
            if (typeof rx === 'number') {
              this.spawnRichBurst(rx, z.groundY - 18, '#fde047', '#fef9c3', 10, 110);
            }
          }
        } else {
          this.chestRespawnTimers.set(cid, nextRem);
        }
      }
    }

    // Check collectible chests on ground (combat zones only; quest collection + berries only)
    if (!z.isSafeZone) {
      z.chestXs.forEach((cx, i) => {
        const cid = `${z.id}_chest_${i}`;
        if ((this.chestRespawnTimers.get(cid) || 0) > 0) return;
        if (Math.abs(this.px - cx) < 48 && Math.abs(this.py - z.groundY) < 60) {
          this.chestRespawnTimers.set(cid, this.chestRespawnSec);
          retroAudio.coin();
          this.spawnRichBurst(cx, z.groundY - 18, '#fbbf24', '#fef08a', 16, 170);
          this.addText('+220 B · ¡Cofre!', cx, z.groundY - 52, '#fbbf24', true);
          this.cb.onGainReward({ berries: 220, chestId: cid });
        }
      });
      // Check Excursion event chests in current combat zone
      for (const ev of this.worldEvents) {
        if (!ev.active || ev.kind !== 'excursion' || ev.zoneId !== z.id) continue;
        if (Math.abs(this.px - ev.x) < 70 && Math.abs(this.py - z.groundY) < 70) {
          const lastTry = this.eventClaimCooldowns.get(ev.id) || 0;
          if (this.time - lastTry > 2.5) {
            this.eventClaimCooldowns.set(ev.id, this.time);
            this.cb.onClaimWorldEvent?.(ev.id);
          }
        }
      }
    }

    if (this.inWater) {
      this.waterTick += dt;
    } else {
      this.waterTick = 0;
    }



    // Gentle MP regen + VIT HP regen + Tori Tori blue flame HP regen
    if (this.time % 1.2 < dt && this.player.mp < d.maxMp) {
      this.cb.onHpMpWillFury({ hp: this.player.hp, mp: Math.min(d.maxMp, this.player.mp + 3), will: this.player.will, fury: this.player.fury });
    }
    if (this.combatRegenDelay > 0) this.combatRegenDelay = Math.max(0, this.combatRegenDelay - dt);
    this.hpRegenTick += dt;
    if (this.hpRegenTick >= 1.0 && this.player.hp > 0 && this.player.hp < d.maxHp) {
      this.hpRegenTick = 0;
      const inCombatMult = this.combatRegenDelay > 0 ? 0.2 : 1;
      const regen = Math.round(d.hpRegen * inCombatMult);
      if (regen > 0) {
        this.cb.onHpMpWillFury({ hp: Math.min(d.maxHp, this.player.hp + regen), mp: this.player.mp, will: this.player.will, fury: this.player.fury });
      }
    }
    if (this.phoenixFormTimer > 0) {
      this.phoenixFormTimer = Math.max(0, this.phoenixFormTimer - dt);
      if (this.player.devilFruit === 'tori') {
        this.phoenixTrailTick -= dt;
        if (this.phoenixTrailTick <= 0 && this.particles.length < 180) {
          this.phoenixTrailTick = 0.065;
          const col = Math.random() < 0.38 ? '#fde047' : Math.random() < 0.7 ? '#22d3ee' : '#e0f2fe';
          this.particles.push({
            x: this.px - this.facing * (12 + Math.random() * 22) + (Math.random() - 0.5) * 14,
            y: this.py - 28 + (Math.random() - 0.5) * 24,
            vx: -this.facing * (45 + Math.random() * 55),
            vy: -18 - Math.random() * 28,
            size: 3.5 + Math.random() * 3.5,
            color: col,
            life: 0.45 + Math.random() * 0.25,
            maxLife: 0.7,
          });
        }
        // Blue-flame scorch aura on nearby enemies while soaring in Phoenix form
        if (!this.currentZone.isSafeZone) {
          this.phoenixAuraTick -= dt;
          if (this.phoenixAuraTick <= 0) {
            this.phoenixAuraTick = 0.9;
            for (const en of this.enemies) {
              if (!en.alive) continue;
              if (Math.hypot(en.x - this.px, en.y - 24 - (this.py - 28)) < 125) {
                const sd = Math.max(12, Math.round(d.magAtk * 0.42));
                en.burnTimer = 3.5;
                en.burnDmg = Math.max(10, Math.round(d.magAtk * 0.14));
                en.burnColor = '#22d3ee';
                en.burnLabel = 'Llama Azul';
                this.damageEnemy(en, sd, false, '#22d3ee', false, false, false);
              }
            }
          }
        }
      } else {
        this.phoenixFormTimer = 0;
      }
    }
    if (this.player.devilFruit === 'tori' && this.player.hp < d.maxHp && this.player.hp > 0) {
      this.toriRegenTick += dt;
      const interval = this.phoenixFormTimer > 0 ? 1.25 : 2.0;
      if (this.toriRegenTick >= interval) {
        this.toriRegenTick = 0;
        const heal = Math.max(8, Math.round(d.maxHp * (this.phoenixFormTimer > 0 ? 0.045 : 0.035)));
        this.cb.onHpMpWillFury({ hp: Math.min(d.maxHp, this.player.hp + heal), mp: this.player.mp, will: this.player.will, fury: this.player.fury });
        this.addText(`+${heal} Fénix`, this.px, this.py - 60, '#22d3ee', false);
      }
    }

    // Subtle ambient elemental aura particles matching equipped Devil Fruit
    if (this.player.devilFruit && this.particles.length < 165) {
      this.fruitAuraTick -= dt;
      if (this.fruitAuraTick <= 0) {
        const fid = this.player.devilFruit;
        this.fruitAuraTick = fid === 'tori' || fid === 'mera' || fid === 'goro' || fid === 'magu' ? 0.16 : 0.24;
        const pCol =
          fid === 'mera' ? (Math.random() < 0.5 ? '#fb923c' : '#fde047')
            : fid === 'magu' ? (Math.random() < 0.5 ? '#dc2626' : '#f97316')
              : fid === 'hie' ? (Math.random() < 0.5 ? '#bae6fd' : '#38bdf8')
                : fid === 'goro' ? (Math.random() < 0.5 ? '#fde047' : '#38bdf8')
                  : fid === 'tori' ? (Math.random() < 0.4 ? '#fde047' : '#22d3ee')
                    : fid === 'suna' ? '#fde68a'
                      : fid === 'ope' ? '#22d3ee'
                        : DEVIL_FRUITS[fid].auraColor;
        this.particles.push({
          x: this.px + (Math.random() - 0.5) * 34,
          y: this.py - 12 - Math.random() * 38,
          vx: fid === 'suna' ? 28 + Math.random() * 20 : (Math.random() - 0.5) * 18,
          vy: fid === 'hie' ? 18 + Math.random() * 14 : -26 - Math.random() * 22,
          size: fid === 'goro' ? 2.5 : 3 + Math.random() * 2,
          color: pCol,
          life: 0.48 + Math.random() * 0.22,
          maxLife: 0.7,
        });
      }
    }

    // Ambient environmental particles
    this.ambientTick -= dt;
    if (this.ambientTick <= 0 && this.particles.length < 140) {
      this.ambientTick = 0.22;
      const az = this.currentZone;
      if (az.theme === 'villa') {
        this.particles.push({
          x: this.camX + Math.random() * this.canvas.width,
          y: az.groundY - 290 - Math.random() * 80,
          vx: -28 - Math.random() * 24,
          vy: 28 + Math.random() * 20,
          size: 4.5,
          color: Math.random() < 0.7 ? '#4ade80' : '#facc15',
          life: 2.6,
          maxLife: 2.6,
        });
      } else if (az.theme === 'alabasta') {
        this.particles.push({
          x: this.camX + Math.random() * this.canvas.width,
          y: az.groundY - 20 - Math.random() * 220,
          vx: -95 - Math.random() * 65,
          vy: 12,
          size: 3,
          color: '#fde68a',
          life: 1.5,
          maxLife: 1.5,
        });
      }
      if (!az.isSafeZone) {
        az.chestXs.forEach((cx, i) => {
          if ((this.chestRespawnTimers.get(`${az.id}_chest_${i}`) || 0) <= 0 && Math.abs(cx - this.px) < 520) {
            this.particles.push({
              x: cx + (Math.random() - 0.5) * 28,
              y: az.groundY - 12 - Math.random() * 18,
              vx: 0,
              vy: -32,
              size: 3.5,
              color: '#fde047',
              life: 0.7,
              maxLife: 0.7,
            });
          }
        });
      }
    }

    // Update falling lava meteors (Magu Magu)
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.y += m.vy * dt;
      const ground = this.currentZone.groundY;
      if (m.y >= ground - 8) {
        this.spawnBurst(m.x, ground - 10, m.color || '#ef4444', 14, 190);
        if (!m.visualOnly) {
          this.triggerShake(0.18, 6);
          this.hitArea(m.x, ground - 24, 120, m.dmg, m.crit, m.color, false, true, m.skillId);
        }
        this.meteors.splice(i, 1);
      }
    }

    if (this.currentZone.isSeaZone) {
      this.updateBoats(dt);
      this.updateSeaKing(dt);
      this.updateKraken(dt);
      this.updateSeaStorm(dt);
      this.updateSeaCrates(dt);
      if (this.enemies.length > 0) this.updateEnemies(dt);
    } else if (this.currentZone.isRaidZone) {
      this.updateEnemies(dt);
      this.updateRaid(dt);
    } else if (!this.currentZone.isSafeZone) {
      this.updateEnemies(dt);
      this.updateWorldEvents(dt);
    }
    this.updateDisciple(dt);
    this.updatePet(dt);
    this.updateProjectiles(dt);
    this.updateDrops(dt);
    this.updateParticles(dt);

    // Smooth camera follow clamped strictly inside current zone bounds
    const maxCamX = Math.max(this.currentZone.startX, this.currentZone.endX - this.canvas.width);
    const targetCamX = Math.max(this.currentZone.startX, Math.min(maxCamX, this.px - this.canvas.width * 0.42));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);

    // BGM switching
    const nearBoss =
      this.enemies.some((e) => e.alive && ENEMIES[e.defId].isBoss && Math.abs(e.x - this.px) < 420) ||
      this.worldEvents.some(
        (ev) =>
          ev.active &&
          ev.kind !== 'excursion' &&
          ev.zoneId === this.currentZone.id &&
          Math.abs(this.getWorldEventX(ev) - this.px) < 580
      );
    const mode: 'pueblo' | 'mar' | 'jefe' = nearBoss ? 'jefe' : this.currentZone.isSafeZone ? 'pueblo' : 'mar';
    retroAudio.setBgm(mode);

    this.syncTimer += dt;
    if (this.syncTimer >= 0.11 && this.cb.onSyncState) {
      this.syncTimer = 0;
      const eqSummary: Partial<Record<EquipSlot, RemoteEquipVisual>> = {};
      (['arma', 'sombrero', 'abrigo', 'pantalon', 'botas', 'amuleto'] as EquipSlot[]).forEach((slot) => {
        const it = this.player.equipment[slot];
        if (it) {
          eqSummary[slot] = {
            slot,
            templateId: it.templateId,
            color: it.color,
            shape: it.shape,
            rarity: it.rarity,
            upgradeLevel: it.upgradeLevel,
          };
        }
      });
      const disc = this.player.disciple;
      const isFused = Boolean(disc?.duoActiveUntil && disc.duoActiveUntil > Date.now());
      const discDead = Boolean(disc?.respawnUntil && disc.respawnUntil > Date.now());
      const discPayload: RemoteDiscipleState | null =
        disc && !isFused && !discDead && disc.mode !== 'HIDE'
          ? (() => {
              const dd = computeDiscipleDerived(disc, this.discHakiTimer > 0, this.discFuriaTimer > 0);
              const dEq: Partial<Record<DiscipleEquipSlot, RemoteEquipVisual>> = {};
              (['arma', 'sombrero', 'abrigo', 'botas', 'accesorio'] as DiscipleEquipSlot[]).forEach((sl) => {
                const it = disc.equipment?.[sl];
                if (it) {
                  dEq[sl] = {
                    slot: it.slot || 'arma',
                    templateId: it.templateId,
                    color: it.color,
                    shape: it.shape,
                    rarity: it.rarity,
                    upgradeLevel: it.upgradeLevel,
                  };
                }
              });
              return {
                name: disc.name,
                discipleClass: disc.classType,
                tier: disc.tier || 'NORMAL',
                mode: this.currentZone.isSafeZone ? 'FOLLOW' : disc.mode,
                x: Math.round(this.discX),
                y: Math.round(this.discY),
                facing: this.discFacing === -1 ? 'left' : 'right',
                animState: this.discSwingTimer > 0 ? 'attack' : this.discMoving ? 'walk' : 'idle',
                hpRatio: Math.max(0, Math.min(1, disc.hp / Math.max(1, dd.maxHp))),
                isFused: false,
                devilFruit: disc.devilFruit || null,
                phoenixActive: this.discPhoenixTimer > 0,
                equipment: Object.keys(dEq).length > 0 ? dEq : undefined,
              };
            })()
          : null;
      this.cb.onSyncState({
        zoneId: this.currentZone.id,
        x: Math.round(this.px),
        y: Math.round(this.py),
        facing: this.facing,
        moving: Math.abs(this.vx) > 25,
        swinging: this.swingTimer > 0,
        onShip: this.onShip,
        shipTier: this.player.shipTier,
        hp: this.player.hp,
        maxHp: d.maxHp,
        level: this.player.level,
        bounty: this.player.bounty,
        classId: this.player.classId,
        name: this.player.name,
        avatarStyle: this.player.avatarStyle,
        hairColor: this.player.hairColor,
        devilFruit: this.player.devilFruit,
        equipment: eqSummary,
        disciple: discPayload,
        isFused,
        fusedTier: isFused && disc ? disc.tier || 'NORMAL' : undefined,
        armaduraActive: this.armaduraActive,
        armaduraStage: getArmaduraProgress(this.player.armaduraXp).stage,
        observacionActive: this.observacionCharges > 0,
        awakened: this.awakenedTime > 0,
        fruitAwakened: this.isFruitAwakened(),
        zActiveFruit: this.zActiveFruit,
        phoenixActive: this.phoenixFormTimer > 0,
      });
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.09) {
      this.hudTimer = 0;
      const cur = this.currentZone;
      const pwr = computePower(this.player);
      const zoneMinPower = cur.minPower;
      const cdObj: Record<string, number> = {};
      for (const [k, v] of this.cooldowns) cdObj[k] = v;
      const boss = this.enemies.find((e) => e.alive && ENEMIES[e.defId].isBoss && Math.abs(e.x - this.px) < 520);
      const nearEvBoss = !cur.isSafeZone
        ? this.worldEvents.find(
            (ev) =>
              ev.active &&
              ev.kind !== 'excursion' &&
              ev.zoneId === cur.id &&
              Math.abs(this.getWorldEventX(ev) - this.px) < 640
          )
        : undefined;
      this.cb.onHud({
        hp: this.player.hp,
        maxHp: d.maxHp,
        mp: this.player.mp,
        maxMp: d.maxMp,
        will: this.player.will,
        fury: this.player.fury,
        onShip: this.onShip,
        pilotingShip: this.pilotingShip,
        onShipDeck: this.onShipDeck,
        inWater: this.inWater,
        nearDock: this.getNearDock(),
        nearNpc: this.getNearNpc(),
        zoneName: cur.name,
        zoneId: cur.id,
        isSafeZone: cur.isSafeZone,
        x: Math.round(this.px),
        y: Math.round(this.py),
        cooldowns: cdObj,
        combo: this.combo,
        armaduraActive: this.armaduraActive,
        armaduraStage: getArmaduraProgress(this.player.armaduraXp).stage,
        armaduraLevel: getArmaduraProgress(this.player.armaduraXp).level,
        observacionCharges: this.observacionCharges,
        awakenedTime: this.awakenedTime,
        fruitAwakened: this.isFruitAwakened(),
        zCooldown: this.zCooldown,
        zMaxCooldown: this.zMaxCooldown,
        zActiveTime: this.zActiveTimer,
        zName: this.player.devilFruit ? AWAKENINGS[this.player.devilFruit].zName : undefined,
        iceAgeActive: this.iceAgeTimer > 0,
        seaKingActive: this.seaKing.active,
        seaKingHp: this.seaKing.hp,
        seaKingMaxHp: this.seaKing.maxHp,
        seaKingTimerSec: Math.max(0, Math.ceil(this.seaKing.timerSec)),
        seaKingZoneId: this.seaKing.zoneId,
        seaKingZoneName: ZONE_MAP[this.seaKing.zoneId]?.name,
        krakenActive: this.kraken.active,
        krakenHp: this.kraken.hp,
        krakenMaxHp: this.kraken.maxHp,
        krakenTimerSec: Math.max(0, Math.ceil(this.kraken.timerSec)),
        krakenZoneId: this.kraken.zoneId,
        krakenZoneName: ZONE_MAP[this.kraken.zoneId]?.name,
        seaStormActive: this.seaStorm.active && this.currentZone.isSeaZone,
        bannerText: this.bannerText,
        rareBanner: this.rareBanner,
        bossBar: nearEvBoss
          ? { name: nearEvBoss.title, hp: nearEvBoss.hp, maxHp: nearEvBoss.maxHp, level: nearEvBoss.level }
          : boss
            ? {
                name: ENEMIES[boss.defId].name,
                hp: boss.hp,
                maxHp: boss.maxHp,
                level: ENEMIES[boss.defId].level,
                phase2: Boolean(boss.phase2),
                guarding: Boolean(boss.guardTimer && boss.guardTimer > 0),
                dying: Boolean(boss.dyingTimer && boss.dyingTimer > 0),
              }
            : null,
        bgmMode: mode,
        enemyBoatsAlive: this.boats.filter((b) => b.hp > 0).length,
        sandstormActive: this.sandstormActive,
        onKnockUpStream: false,
        playerPower: pwr,
        zoneMinPower,
        underpoweredZone: !cur.isSafeZone && zoneMinPower > 0 && pwr < zoneMinPower,
        zoneMinLevel: cur.minLevel,
        underleveledZone: !cur.isSafeZone && cur.minLevel - this.player.level >= 8,
        wildFruitActive: this.wildFruit.active,
        wildFruitZoneName: this.wildFruit.active
          ? ZONE_MAP[this.wildFruit.zoneId]?.name
          : undefined,
        wildFruitTimerSec: Math.max(0, Math.ceil(this.wildFruit.timerSec)),
        castLock: this.castState
          ? {
              name: this.castState.name,
              color: this.castState.color,
              phase: this.castState.released ? 'release' : 'windup',
              progress: Math.min(1, this.castState.elapsed / (this.castState.windup + this.castState.release)),
            }
          : null,
        disciple: this.player.disciple
          ? (() => {
              const disc = this.player.disciple;
              const dd = computeDiscipleDerived(disc, this.discHakiTimer > 0, this.discFuriaTimer > 0);
              const now = Date.now();
              return {
                name: disc.name,
                classType: disc.classType,
                tier: disc.tier || 'NORMAL',
                hp: Math.round(disc.hp),
                maxHp: dd.maxHp,
                stamina: Math.round(disc.stamina),
                maxStamina: dd.maxStamina,
                power: Math.round(disc.power),
                potential: Math.round(disc.potential),
                mode: disc.mode,
                effectiveMode: this.currentZone.isSafeZone ? 'FOLLOW' : disc.mode,
                modeCd: Math.max(0, Number(this.discModeCd.toFixed(1))),
                hakiActive: this.discHakiTimer > 0,
                furiaActive: this.discFuriaTimer > 0,
                furiaCdSec: Math.max(0, Math.ceil(this.discFuriaCd)),
                hungry: disc.stamina <= 0,
                duoActiveSec: disc.duoActiveUntil && disc.duoActiveUntil > now ? Math.ceil((disc.duoActiveUntil - now) / 1000) : 0,
                duoCooldownSec: disc.duoCooldownUntil && disc.duoCooldownUntil > now ? Math.ceil((disc.duoCooldownUntil - now) / 1000) : 0,
                devilFruit: disc.devilFruit || null,
                respawnSec: disc.respawnUntil && disc.respawnUntil > now ? Math.ceil((disc.respawnUntil - now) / 1000) : 0,
                autoStat: disc.autoStat !== false,
                lastAutoStatNote: disc.lastAutoStatNote,
                phoenixActive: this.discPhoenixTimer > 0,
              };
            })()
          : null,
        raid: this.currentZone.isRaidZone
          ? {
              active: this.raid.active,
              wave: this.raid.wave,
              maxWaves: this.raid.maxWaves,
              enemiesLeft: this.enemies.filter((e) => e.alive || (e.dyingTimer && e.dyingTimer > 0)).length,
              nextWaveSec: Math.max(0, Math.ceil(this.raid.nextWaveTimer)),
              cleared: this.raid.cleared,
            }
          : null,
      });
    }
  }

  private updateEnemies(dt: number) {
    // Update ground hazards (Sables tornado, Akainu burning lava, Enel Raigo warning, Akainu meteor warning)
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      hz.life -= dt;
      hz.tick -= dt;
      if (hz.kind === 'tornado') {
        hz.x += (this.px >= hz.x ? 1 : -1) * 90 * dt;
        if (Math.abs(this.px - hz.x) < hz.r && Math.abs(this.py - hz.y) < 160) {
          this.vx += (hz.x - this.px) * 4 * dt;
          if (this.py > hz.y - 120) this.vy = -210;
          if (hz.tick <= 0) {
            hz.tick = 0.6;
            this.damagePlayer(hz.dmg, hz.source, 'other', true);
          }
        }
      } else if (hz.kind === 'lava') {
        if (Math.abs(this.px - hz.x) < hz.r && Math.abs(this.py - hz.y) < 42 && hz.tick <= 0) {
          hz.tick = 0.65;
          this.damagePlayer(hz.dmg, hz.source, 'other', true);
        }
      } else if (hz.kind === 'raigo_warn' && hz.life <= 0) {
        this.triggerShake(0.42, 12);
        this.spawnBurst(hz.x, hz.y - 40, '#fde047', 28, 260);
        retroAudio.boom();
        if (Math.abs(this.px - hz.x) < hz.r) {
          this.damagePlayer(hz.dmg, hz.source, 'other', true);
        }
      } else if (hz.kind === 'meteor_warn' && hz.life <= 0) {
        this.triggerShake(0.24, 7);
        this.spawnBurst(hz.x, hz.y - 20, '#ef4444', 18, 210);
        retroAudio.boom();
        if (Math.abs(this.px - hz.x) < hz.r) {
          this.damagePlayer(hz.dmg, hz.source, 'other', true);
        }
        // Leaves brief lava patch
        this.hazards.push({
          kind: 'lava',
          x: hz.x,
          y: hz.y,
          r: 48,
          life: 3.0,
          maxLife: 3.0,
          dmg: Math.round(hz.dmg * 0.25),
          tick: 0.4,
          source: hz.source,
        });
      } else if (hz.kind === 'boss_aoe_warn' && hz.life <= 0) {
        const col = hz.color || '#ef4444';
        this.triggerShake(0.32, 9);
        this.spawnBurst(hz.x, hz.y - 24, col, 26, 250);
        this.spawnBurst(hz.x, hz.y - 16, '#fef08a', 12, 180);
        retroAudio.boom();
        if (Math.abs(this.px - hz.x) < hz.r && Math.abs(this.py - hz.y) < 110) {
          this.damagePlayer(hz.dmg, hz.source, 'other', true);
          if (hz.knockback) {
            const kdir = this.px >= hz.x ? 1 : -1;
            const z = this.currentZone;
            this.px = Math.max(z.startX + 40, Math.min(z.endX - 40, this.px + kdir * 52));
            this.vy = Math.min(this.vy, -210);
          }
        }
        // Disciple can also feel AoE impact if right in the blast zone
        if (this.player.disciple && Math.abs(this.discX - hz.x) < hz.r) {
          this.damageDisciple(Math.round(hz.dmg * 0.45), hz.source, 'other', true);
        }
      } else if (hz.kind === 'player_magma') {
        if (hz.tick <= 0) {
          hz.tick = 0.7;
          this.hitArea(hz.x, hz.y - 12, hz.r, hz.dmg, false, '#f97316', false, false);
        }
        if (hz.life <= 0) {
          // Explodes on expire!
          this.spawnBurst(hz.x, hz.y - 18, '#ef4444', 22, 230);
          retroAudio.boom();
          this.triggerShake(0.24, 7);
          this.hitArea(hz.x, hz.y - 20, hz.r * 1.45, Math.round(hz.dmg * 2.4), true, '#ef4444', false, false);
        }
      }
      if (hz.life <= 0) this.hazards.splice(i, 1);
    }

    for (const en of this.enemies) {
      const def = ENEMIES[en.defId];
      if (!en.alive) {
        if (en.isBoarder) continue;
        en.respawn -= dt;
        if (en.respawn <= 0) {
          en.alive = true;
          en.hp = en.maxHp;
          en.x = en.homeX;
          en.y = en.seaPatrol && this.currentZone.isSeaZone ? SEA_Y + 6 : this.currentZone.groundY;
          en.isSwimming = Boolean(en.seaPatrol && this.currentZone.isSeaZone);
          en.vy = 0;
          en.frozen = 0;
          en.poisonTimer = 0;
          en.burnTimer = 0;
          en.bleedTimer = 0;
          en.vulnTimer = 0;
          en.blindTimer = 0;
          en.shockTimer = 0;
          en.armorBreakTimer = 0;
          en.defZeroTimer = 0;
          en.guardTimer = 0;
          en.guardHp = 0;
          en.guardCd = 0;
          en.dodgeCd = 0;
          en.phase2 = false;
          en.dyingTimer = 0;
          en.dyingMax = 0;
          en.deathSmokeCd = 0;
          if (BOSS_DROP_TABLES[def.id]) {
            this.showBanner(`¡${def.name} ha reaparecido en su altar!`, 3.2);
          }
        }
        continue;
      }
      if (this.currentZone.isSeaZone) {
        const boatBob = (bx: number, spdR: number) =>
          Math.sin(this.time * (2.8 + spdR * 1.4) + bx * 0.012) * (3.8 + spdR * 1.8);
        const deckHW = this.getShipDeckHalfW();
        const playerShipSpdR = Math.min(1, Math.abs(this.shipVx) / 420);
        const playerDeckY = SEA_Y - 14 + boatBob(this.shipX, playerShipSpdR);

        // State A: Mounted physically ON an enemy galleon deck (moves & bobs with the ship!)
        if (en.boatId) {
          const host = this.boats.find((b) => b.id === en.boatId && b.hp > 0);
          if (!host) {
            // Host galleon sank -> launch crew into the air to splash & swim!
            en.boatId = undefined;
            en.onPlayerShip = false;
            en.isSwimming = false;
            en.vy = -210;
            en.vx = (Math.random() - 0.5) * 140;
          } else {
            const off = en.boatOffsetX ?? 0;
            en.x = host.x + off * host.dir;
            en.y = SEA_Y - 19 + boatBob(host.x, 0.55);
            en.vy = 0;
            en.vx = 0;
            en.isSwimming = false;
            en.onPlayerShip = false;
            en.facing = this.px >= en.x ? 1 : -1;
            en.idleTime = (en.idleTime || 0) + dt;
            // Tick status timers & cooldowns so crew mounted on boats take damage & animate properly!
            if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
            if (en.hitRecoil && en.hitRecoil > 0) en.hitRecoil = Math.max(0, en.hitRecoil - dt * 5.2);
            if (en.attackAnim && en.attackAnim > 0) en.attackAnim = Math.max(0, en.attackAnim - dt);
            // If close to player ship, occasionally leap off the galleon deck toward player!
            if (Math.abs(this.px - host.x) < 330 && host.boarderCd <= 0 && en.frozen <= 0) {
              en.boatId = undefined;
              en.isSwimming = false;
              en.vy = -380;
              en.vx = (this.px >= en.x ? 1 : -1) * Math.min(270, Math.max(150, Math.abs(this.px - en.x) * 1.15));
              host.boardingTimer = 1.6;
              host.boarderCd = host.isGhost ? 4.4 : 5.4;
              host.crewOnDeck = Math.max(0, this.enemies.filter((e) => e.alive && e.boatId === host.id).length);
              this.spawnRichBurst(en.x, en.y - 12, host.isGhost ? '#2dd4bf' : '#bae6fd', '#f8fafc', 12, 165);
              this.addText(
                host.isGhost ? '¡ESPECTRO AL ABORDAJE!' : '¡AL ABORDAJE!',
                en.x,
                en.y - 46,
                host.isGhost ? '#5eead4' : '#fca5a5',
                true,
              );
              retroAudio.hit(true);
            }
            continue;
          }
        }

        // State B: Airborne jump arc (leaping off enemy boat OR climbing from ocean onto player ship!)
        const isAirborne = (en.vy ?? 0) !== 0;
        if (isAirborne) {
          en.vy = (en.vy ?? 0) + 980 * dt;
          en.x = Math.max(this.currentZone.startX + 60, Math.min(this.currentZone.endX - 60, en.x + en.vx * dt));
          en.y += en.vy * dt;
          en.idleTime = (en.idleTime || 0) + dt;
          if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
          if (en.attackAnim && en.attackAnim > 0) en.attackAnim = Math.max(0, en.attackAnim - dt);

          const overPlayerDeck = Math.abs(en.x - this.shipX) <= deckHW - 8;
          if (en.vy >= 0 && overPlayerDeck && en.y >= playerDeckY && en.y <= playerDeckY + 26) {
            en.y = playerDeckY;
            en.vy = 0;
            en.vx = 0;
            en.onPlayerShip = true;
            en.isSwimming = false;
            this.spawnBurst(en.x, en.y - 4, '#fef08a', 6, 95);
          } else if (en.y >= SEA_Y + 6) {
            en.y = SEA_Y + 6;
            en.vy = 0;
            en.vx = 0;
            en.onPlayerShip = false;
            en.isSwimming = true;
            this.spawnRichBurst(en.x, SEA_Y + 4, '#e0f2fe', '#38bdf8', 12, 165);
          }
          continue;
        }

        // State C: Standing on player's ship deck (carries cleanly with player ship velocity & bobbing!)
        const onLeftMuelle = en.x <= SEA_MUELLE_LEFT_END;
        const onRightMuelle = en.x >= SEA_MUELLE_RIGHT_START;
        const overDeckNow = Math.abs(en.x - this.shipX) <= deckHW - 4;
        if (en.onPlayerShip) {
          en.x += this.lastShipDeltaX;
          if (!overDeckNow) {
            // Walked or knocked off ship deck -> drop into water!
            en.onPlayerShip = false;
            en.vy = -80;
            en.vx = en.facing * 60;
          } else {
            en.y = playerDeckY;
            en.isSwimming = false;
          }
        } else if (onLeftMuelle || onRightMuelle) {
          en.y = SEA_Y - 14;
          en.isSwimming = false;
        } else {
          // State D: Swimming in open ocean water!
          en.isSwimming = true;
          en.y = SEA_Y + 6;
          const raceMeta = RACE_META[en.race || 'humano'] || RACE_META.humano;
          en.swimPhase = (en.swimPhase || 0) + dt * 9.5 * raceMeta.swimMult;
          // If swimming right alongside player's ship deck & player is on board, LEAP UP onto the ship!
          const distToShip = Math.abs(en.x - this.shipX);
          if (distToShip <= deckHW + 24 && !this.inWater && en.frozen <= 0 && Math.abs(this.px - en.x) < 220) {
            en.isSwimming = false;
            en.vy = -445;
            en.vx = Math.sign(this.shipX - en.x) * 145;
            this.spawnRichBurst(en.x, SEA_Y + 4, '#bae6fd', '#ffffff', 12, 175);
            continue;
          }
        }
      }

      // Dramatic boss death animation (~1.45s): sparks, smoke, shake, collapse, then final explosion + loot!
      if (en.dyingTimer && en.dyingTimer > 0) {
        en.dyingTimer -= dt;
        en.idleTime = (en.idleTime || 0) + dt;
        en.deathSmokeCd = (en.deathSmokeCd || 0) - dt;
        if (en.deathSmokeCd <= 0) {
          en.deathSmokeCd = 0.14;
          const ox = (Math.random() - 0.5) * def.width * 1.1;
          const oy = -Math.random() * def.height * 0.85;
          this.spawnBurst(en.x + ox, en.y + oy, Math.random() < 0.55 ? def.accent : '#f97316', 7, 150);
          if (en.dyingTimer < 0.85) this.triggerShake(0.08, 4);
        }
        if (en.dyingTimer <= 0) {
          en.dyingTimer = 0;
          en.alive = false;
          this.triggerShake(0.42, 11);
          retroAudio.boom();
          this.spawnBurst(en.x, en.y - 26, def.accent, 34, 280);
          this.spawnBurst(en.x, en.y - 30, '#fef08a', 20, 220);
          this.spawnBurst(en.x, en.y - 18, '#ef4444', 18, 240);
          this.finalizeEnemyDeath(en);
        }
        continue;
      }

      // Poison DoT from Garfio Dorado
      if (en.poisonTimer > 0) {
        en.poisonTimer -= dt;
        en.poisonTick -= dt;
        if (en.poisonTick <= 0) {
          en.poisonTick = 0.85;
          en.hp = Math.max(1, en.hp - en.poisonDmg);
          this.addText(`-${en.poisonDmg} Veneno`, en.x, en.y - def.height - 22, '#4ade80', false);
        }
      }

      if (en.burnTimer && en.burnTimer > 0) {
        en.burnTimer -= dt;
        en.burnTick = (en.burnTick || 0) - dt;
        if (en.burnTick <= 0) {
          en.burnTick = 0.75;
          const bd = en.burnDmg || 20;
          en.hp = Math.max(1, en.hp - bd);
          const bCol = en.burnColor || '#fb923c';
          const bLbl = en.burnLabel || 'Quema';
          this.addText(`-${bd} ${bLbl}`, en.x, en.y - def.height - 32, bCol, false);
          this.spawnBurst(en.x, en.y - 26, bCol, 4, 65);
        }
      }
      if (en.bleedTimer && en.bleedTimer > 0) {
        en.bleedTimer -= dt;
        en.bleedTick = (en.bleedTick || 0) - dt;
        if (en.bleedTick <= 0) {
          en.bleedTick = 0.8;
          const bld = en.bleedDmg || 14;
          en.hp = Math.max(1, en.hp - bld);
          this.addText(`-${bld} Sangrado`, en.x, en.y - def.height - 24, '#f87171', false);
          this.spawnBurst(en.x, en.y - 24, '#ef4444', 3, 55);
        }
      }
      if (en.vulnTimer && en.vulnTimer > 0) en.vulnTimer = Math.max(0, en.vulnTimer - dt);
      if (en.blindTimer && en.blindTimer > 0) en.blindTimer = Math.max(0, en.blindTimer - dt);
      if (en.shockTimer && en.shockTimer > 0) en.shockTimer = Math.max(0, en.shockTimer - dt);
      if (en.armorBreakTimer && en.armorBreakTimer > 0) en.armorBreakTimer = Math.max(0, en.armorBreakTimer - dt);
      if (en.defZeroTimer && en.defZeroTimer > 0) en.defZeroTimer -= dt;

      if (en.obsCd > 0) en.obsCd -= dt;
      if (en.dodgeCd && en.dodgeCd > 0) en.dodgeCd = Math.max(0, en.dodgeCd - dt);
      if (en.guardCd && en.guardCd > 0) en.guardCd = Math.max(0, en.guardCd - dt);
      if (en.guardTimer && en.guardTimer > 0) {
        en.guardTimer = Math.max(0, en.guardTimer - dt);
        if (en.guardTimer === 0) en.guardHp = 0;
      }
      if (en.hitFlash > 0) en.hitFlash -= dt;
      en.idleTime = (en.idleTime || 0) + dt;
      if (en.hitRecoil && en.hitRecoil > 0) en.hitRecoil = Math.max(0, en.hitRecoil - dt * 4.5);
      if (en.attackAnim && en.attackAnim > 0) en.attackAnim = Math.max(0, en.attackAnim - dt);
      if (en.skillAnim && en.skillAnim > 0) {
        en.skillAnim = Math.max(0, en.skillAnim - dt);
        if (en.skillAnim === 0) en.skillKind = 'none';
      }
      if (en.obsFlash && en.obsFlash > 0) en.obsFlash = Math.max(0, en.obsFlash - dt);
      if (en.logiaFlash && en.logiaFlash > 0) en.logiaFlash = Math.max(0, en.logiaFlash - dt);
      if (en.frozen > 0) {
        en.frozen -= dt;
        continue;
      }

      const dx = this.px - en.x;
      const dist = Math.abs(dx);
      const z = this.currentZone;
      const canAggro =
        (!this.onShip || Boolean(en.onPlayerShip) || z.isSeaZone) &&
        dist < (en.onPlayerShip ? 900 : 620) &&
        Math.abs(this.py - en.y) < 260;
      if (canAggro) {
        en.facing = dx >= 0 ? 1 : -1;

        // Pacifista ranged laser beam
        if (def.isRanged && def.weapon === 'laser') {
          en.specialCd -= dt;
          if (en.specialCd <= 0 && dist < 480) {
            en.specialCd = 2.6;
            en.skillKind = 'laser_charge';
            en.skillMax = 0.55;
            en.skillAnim = 0.55;
            retroAudio.shot();
            this.projectiles.push({
              x: en.x + en.facing * 24,
              y: en.y - 34,
              vx: en.facing * 520,
              vy: 0,
              r: 8,
              color: '#facc15',
              dmg: def.atk,
              crit: false,
              isAoe: false,
              isFreeze: false,
              isCannon: false,
              life: 1.1,
              fromEnemy: true,
              enemySource: def.name,
              kind: 'laser',
            });
          }
        }

        // Special Boss Attacks: East Blue + Grand Line (Devil Fruits, Signature Moves, Telegraphed AoE, Guard & Phase 2 Fury!)
        if (def.isBoss) {
          const furyMult = en.phase2 ? 0.72 : 1;
          // Periodic defensive Guard/Block stance when hurt (<88% HP)
          if ((!en.guardTimer || en.guardTimer <= 0) && (!en.guardCd || en.guardCd <= 0) && en.hp < en.maxHp * 0.88 && dist < 340) {
            if (Math.random() < (en.phase2 ? 0.018 : 0.012)) {
              en.guardTimer = en.phase2 ? 3.2 : 2.6;
              en.guardMax = en.guardTimer;
              en.guardHp = Math.max(120, Math.round(en.maxHp * (en.phase2 ? 0.14 : 0.1)));
              en.guardCd = en.phase2 ? 9.5 : 12.5;
              this.addText('¡GUARDIA!', en.x, en.y - def.height - 28, '#38bdf8', true);
              this.spawnBurst(en.x, en.y - 26, '#38bdf8', 12, 140);
            }
          }
          // Slightly slower movement while bracing in guard stance
          if (en.guardTimer && en.guardTimer > 0) {
            en.specialCd -= dt * 0.35;
          } else {
            en.specialCd -= dt;
          }
          if (en.specialCd <= 0) {
            if (def.id === 'boss_higuma') {
              en.specialCd = 3.9 * furyMult;
              if (Math.random() < 0.45) {
                en.skillKind = 'higuma_slash';
                en.skillMax = 0.8;
                en.skillAnim = 0.8;
                this.addText('¡Golpe Sísmico!', en.x, en.y - def.height - 28, '#f87171', true);
                this.hazards.push({
                  kind: 'boss_aoe_warn',
                  x: this.px,
                  y: z.groundY,
                  r: 95,
                  life: en.phase2 ? 1.05 : 1.25,
                  maxLife: en.phase2 ? 1.05 : 1.25,
                  dmg: Math.round(def.atk * 1.35),
                  tick: 99,
                  source: def.name,
                  color: '#ef4444',
                  label: '¡CUIDADO!',
                  knockback: true,
                });
              } else {
                en.skillKind = 'higuma_slash';
                en.skillMax = 0.65;
                en.skillAnim = 0.65;
                this.addText('¡Corte Brutal!', en.x, en.y - def.height - 28, '#f87171', true);
                this.spawnBurst(en.x + en.facing * 24, en.y - 26, '#ef4444', 12, 170);
                this.projectiles.push({
                  x: en.x + en.facing * 26,
                  y: en.y - 24,
                  vx: en.facing * 360,
                  vy: 0,
                  r: 14,
                  color: '#ef4444',
                  dmg: Math.round(def.atk * 1.15),
                  crit: true,
                  isAoe: false,
                  isFreeze: false,
                  isCannon: false,
                  life: 0.9,
                  fromEnemy: true,
                  enemySource: def.name,
                  isBossProj: true,
                  kind: 'slash_wave',
                });
              }
            } else if (def.id === 'boss_morgan') {
              en.specialCd = 4.0 * furyMult;
              en.skillKind = 'axe_slam';
              en.skillMax = 0.85;
              en.skillAnim = 0.85;
              this.addText('¡Impacto de Hacha!', en.x, en.y - def.height - 28, '#e2e8f0', true);
              this.triggerShake(0.18, 5);
              this.hazards.push({
                kind: 'boss_aoe_warn',
                x: Math.random() < 0.5 ? this.px : en.x + en.facing * 85,
                y: z.groundY,
                r: en.phase2 ? 125 : 108,
                life: en.phase2 ? 1.0 : 1.25,
                maxLife: en.phase2 ? 1.0 : 1.25,
                dmg: Math.round(def.atk * 1.4),
                tick: 99,
                source: def.name,
                color: '#94a3b8',
                label: '¡HACHA!',
                knockback: true,
              });
            } else if (def.id === 'boss_buggy') {
              en.specialCd = 3.8 * furyMult;
              en.skillKind = 'bara_split';
              en.skillMax = 0.9;
              en.skillAnim = 0.9;
              if (Math.random() < 0.45) {
                this.addText('¡Bala Buggy Gigante!', en.x, en.y - def.height - 28, '#38bdf8', true);
                this.hazards.push({
                  kind: 'boss_aoe_warn',
                  x: this.px,
                  y: z.groundY,
                  r: 105,
                  life: en.phase2 ? 1.0 : 1.22,
                  maxLife: en.phase2 ? 1.0 : 1.22,
                  dmg: Math.round(def.atk * 1.38),
                  tick: 99,
                  source: def.name,
                  color: '#38bdf8',
                  label: '¡BOMBA!',
                  knockback: true,
                });
              } else {
                this.addText('¡Festival Bara Bara!', en.x, en.y - def.height - 28, '#38bdf8', true);
                this.spawnBurst(en.x, en.y - 28, '#38bdf8', 16, 190);
                const spreadDys = en.phase2 ? [-18, -4, 10] : [-10, 6];
                for (const dy of spreadDys) {
                  this.projectiles.push({
                    x: en.x + en.facing * 24,
                    y: en.y - 26 + dy,
                    vx: en.facing * 400,
                    vy: dy * 3,
                    r: 11,
                    color: '#38bdf8',
                    dmg: Math.round(def.atk * 0.85),
                    crit: false,
                    isAoe: false,
                    isFreeze: false,
                    isCannon: false,
                    life: 1.0,
                    fromEnemy: true,
                    enemySource: def.name,
                    isBossProj: true,
                    kind: 'knife',
                  });
                }
              }
            } else if (def.id === 'boss_krieg') {
              en.specialCd = 3.8 * furyMult;
              en.skillKind = 'krieg_spear';
              en.skillMax = 0.82;
              en.skillAnim = 0.82;
              this.addText('¡Bombardeo de Krieg!', en.x, en.y - def.height - 28, '#facc15', true);
              this.triggerShake(0.24, 6);
              const blastCount = en.phase2 ? 3 : 2;
              for (let b = 0; b < blastCount; b++) {
                this.hazards.push({
                  kind: 'boss_aoe_warn',
                  x: Math.max(z.startX + 60, Math.min(z.endX - 60, this.px + (b - (blastCount - 1) / 2) * 115)),
                  y: z.groundY,
                  r: 82,
                  life: 1.15 + b * 0.2,
                  maxLife: 1.15 + b * 0.2,
                  dmg: Math.round(def.atk * 1.28),
                  tick: 99,
                  source: def.name,
                  color: '#facc15',
                  label: '¡EXPLOSIÓN!',
                  knockback: true,
                });
              }
            } else if (def.id === 'boss_crocodile') {
              en.specialCd = 3.9 * furyMult;
              const roll = Math.random();
              if (roll < 0.28) {
                en.skillKind = 'haki_conq';
                en.skillMax = 0.95;
                en.skillAnim = 0.95;
                this.addText('¡Ground Death!', en.x, en.y - def.height - 28, '#f59e0b', true);
                this.hazards.push({
                  kind: 'boss_aoe_warn',
                  x: this.px,
                  y: z.groundY,
                  r: 122,
                  life: en.phase2 ? 1.0 : 1.25,
                  maxLife: en.phase2 ? 1.0 : 1.25,
                  dmg: Math.round(def.atk * 1.42),
                  tick: 99,
                  source: def.name,
                  color: '#d97706',
                  label: '¡ARENA!',
                  knockback: true,
                });
              } else if (roll < 0.42) {
                // Conqueror's Haki shockwave pulse!
                en.skillKind = 'haki_conq';
                en.skillMax = 0.95;
                en.skillAnim = 0.95;
                this.addText('¡Haki del Rey!', en.x, en.y - def.height - 28, '#ef4444', true);
                this.triggerShake(0.32, 9);
                this.spawnBurst(en.x, en.y - 30, '#dc2626', 20, 240);
                if (dist < 185) this.damagePlayer(Math.round(def.atk * 0.9), def.name, 'other', true);
              } else if (roll < 0.68) {
                // Desert Spada (ground-hugging sand wave)
                en.skillKind = 'suna_spada';
                en.skillMax = 0.75;
                en.skillAnim = 0.75;
                this.addText('¡Desert Spada!', en.x, en.y - def.height - 28, '#f59e0b', true);
                this.spawnBurst(en.x + en.facing * 24, en.y - 20, '#f59e0b', 16, 190);
                this.projectiles.push({
                  x: en.x + en.facing * 28,
                  y: en.y - 16,
                  vx: en.facing * 430,
                  vy: 0,
                  r: 18,
                  color: '#d97706',
                  dmg: Math.round(def.atk * 1.15),
                  crit: true,
                  isAoe: false,
                  isFreeze: false,
                  isCannon: false,
                  life: 1.4,
                  fromEnemy: true,
                  enemySource: def.name,
                  isBossProj: true,
                  kind: 'sand_wave',
                });
              } else {
                // Sables (tornado that pulls and lifts player)
                en.skillKind = 'suna_sables';
                en.skillMax = 0.95;
                en.skillAnim = 0.95;
                this.addText('¡Sables!', en.x, en.y - def.height - 28, '#fde68a', true);
                this.spawnBurst(en.x + en.facing * 30, en.y - 28, '#fde68a', 18, 175);
                this.hazards.push({
                  kind: 'tornado',
                  x: en.x + en.facing * 80,
                  y: z.groundY,
                  r: 95,
                  life: 3.4,
                  maxLife: 3.4,
                  dmg: Math.round(def.atk * 0.55),
                  tick: 0.3,
                  source: def.name,
                });
              }
            } else if (def.id === 'boss_enel') {
              en.specialCd = 3.8;
              // Teleport across Skypiea platforms!
              if (Math.random() < 0.45 && z.platforms.length > 0) {
                const pl = z.platforms[Math.floor(Math.random() * z.platforms.length)];
                this.afterimages.push({ x: en.x, y: en.y, life: 0.45 });
                en.x = pl.x + pl.w / 2;
                en.y = Math.random() < 0.5 ? z.groundY : pl.y;
                this.spawnBurst(en.x, en.y - 30, '#38bdf8', 14, 170);
              }
              const eroll = Math.random();
              if (eroll < 0.18) {
                en.skillKind = 'haki_conq';
                en.skillMax = 0.95;
                en.skillAnim = 0.95;
                this.addText('¡Haki del Rey!', en.x, en.y - def.height - 28, '#ef4444', true);
                this.triggerShake(0.32, 9);
                this.spawnBurst(en.x, en.y - 30, '#fde047', 22, 250);
                if (dist < 195) this.damagePlayer(Math.round(def.atk * 0.95), def.name, 'other', true);
              } else if (eroll < 0.6) {
                // Vari (AoE lightning burst)
                en.skillKind = 'goro_vari';
                en.skillMax = 0.85;
                en.skillAnim = 0.85;
                this.addText('¡Vari!', en.x, en.y - def.height - 28, '#fde047', true);
                this.spawnBurst(en.x, en.y - 30, '#38bdf8', 22, 220);
                if (Math.hypot(this.px - en.x, this.py - en.y) < 190) {
                  this.damagePlayer(Math.round(def.atk * 1.15), def.name, 'other', true);
                }
              } else {
                // Raigo (warning marker -> giant falling lightning sphere)
                en.skillKind = 'goro_raigo';
                en.skillMax = 1.05;
                en.skillAnim = 1.05;
                this.addText('¡Raigo!', en.x, en.y - def.height - 28, '#38bdf8', true);
                this.hazards.push({
                  kind: 'raigo_warn',
                  x: this.px,
                  y: z.groundY,
                  r: 120,
                  life: 1.5,
                  maxLife: 1.5,
                  dmg: Math.round(def.atk * 1.5),
                  tick: 99,
                  source: def.name,
                });
              }
            } else if (def.id === 'boss_akainu') {
              en.specialCd = 3.6;
              const aroll = Math.random();
              if (aroll < 0.22) {
                en.skillKind = 'haki_conq';
                en.skillMax = 0.95;
                en.skillAnim = 0.95;
                this.addText('¡Haki del Rey!', en.x, en.y - def.height - 28, '#ef4444', true);
                this.triggerShake(0.38, 10);
                this.spawnBurst(en.x, en.y - 30, '#dc2626', 24, 260);
                if (dist < 210) this.damagePlayer(Math.round(def.atk * 1.0), def.name, 'other', true);
              } else if (aroll < 0.62) {
                // Dai Funka (giant lava fist that leaves burning ground for 5 seconds)
                en.skillKind = 'magu_funka';
                en.skillMax = 0.85;
                en.skillAnim = 0.85;
                this.addText('¡Dai Funka!', en.x, en.y - def.height - 28, '#ef4444', true);
                this.triggerShake(0.24, 7);
                this.spawnBurst(en.x + en.facing * 26, en.y - 30, '#f97316', 18, 200);
                this.projectiles.push({
                  x: en.x + en.facing * 32,
                  y: en.y - 34,
                  vx: en.facing * 410,
                  vy: 0,
                  r: 24,
                  color: '#dc2626',
                  dmg: Math.round(def.atk * 1.35),
                  crit: true,
                  isAoe: true,
                  isFreeze: false,
                  isCannon: false,
                  life: 1.4,
                  fromEnemy: true,
                  enemySource: def.name,
                  isBossProj: true,
                  kind: 'magma_fist',
                });
                this.hazards.push({
                  kind: 'lava',
                  x: this.px,
                  y: z.groundY,
                  r: 92,
                  life: 5.0,
                  maxLife: 5.0,
                  dmg: Math.round(def.atk * 0.45),
                  tick: 0.45,
                  source: def.name,
                });
              } else {
                // Ryusei Kazan (arena-wide rain of magma meteors!)
                en.skillKind = 'magu_meteor';
                en.skillMax = 1.05;
                en.skillAnim = 1.05;
                this.addText('¡Ryusei Kazan!', en.x, en.y - def.height - 28, '#f97316', true);
                this.triggerShake(0.32, 8);
                for (let m = 0; m < 5; m++) {
                  const mx = z.startX + 420 + Math.random() * (z.endX - z.startX - 580);
                  this.hazards.push({
                    kind: 'meteor_warn',
                    x: mx,
                    y: z.groundY,
                    r: 68,
                    life: 1.1 + m * 0.22,
                    maxLife: 1.1 + m * 0.22,
                    dmg: Math.round(def.atk * 1.25),
                    tick: 99,
                    source: def.name,
                  });
                }
              }
            } else if (def.id === 'boss_leyenda_secreta') {
              en.specialCd = 3.2 * furyMult;
              en.skillKind = 'haki_conq';
              en.skillMax = 0.95;
              en.skillAnim = 0.95;
              this.addText('¡Juicio del Rey Antiguo!', en.x, en.y - def.height - 28, '#22c55e', true);
              this.triggerShake(0.3, 8);
              const strikes = en.phase2 ? 3 : 2;
              for (let s = 0; s < strikes; s++) {
                this.hazards.push({
                  kind: 'boss_aoe_warn',
                  x: Math.max(z.startX + 60, Math.min(z.endX - 60, this.px + (s - (strikes - 1) / 2) * 120)),
                  y: z.groundY,
                  r: 96,
                  life: 1.0 + s * 0.18,
                  maxLife: 1.0 + s * 0.18,
                  dmg: Math.round(def.atk * 1.45),
                  tick: 99,
                  source: def.name,
                  color: '#22c55e',
                  label: '¡HAKI REY!',
                  knockback: true,
                });
              }
            }
          }
        }

        const speedMult = en.guardTimer && en.guardTimer > 0 ? 0.35 : en.phase2 ? 1.2 : 1;
        const swimMult = en.isSwimming ? (RACE_META[en.race || 'humano']?.swimMult ?? 0.72) : 1;
        const stopDist = en.onPlayerShip ? 42 : 44;
        const atkDist = en.onPlayerShip ? 58 : 46;
        if (dist > stopDist && !def.isRanged) {
          let nextX = en.x + en.facing * def.speed * speedMult * swimMult * dt;
          if (en.onPlayerShip) {
            const dhw = this.getShipDeckHalfW();
            nextX = Math.max(this.shipX - dhw + 12, Math.min(this.shipX + dhw - 12, nextX));
          } else {
            nextX = Math.max(z.startX + 40, Math.min(z.endX - 40, nextX));
          }
          en.x = nextX;
          en.walkPhase += dt * (7 * speedMult);
        } else if (dist <= atkDist && !(en.guardTimer && en.guardTimer > 0)) {
          en.atkCd -= dt;
          if (en.atkCd <= 0) {
            en.atkCd = def.isBoss ? (en.phase2 ? 0.9 : 1.15) : 1.3;
            en.attackAnim = 0.38;
            const attackKind = def.weapon === 'espada' || def.weapon === 'cuchillo' ? 'cut' : 'other';
            const blindMult = en.blindTimer && en.blindTimer > 0 ? 0.7 : 1;
            const rawAtk = Math.round(def.atk * blindMult);
            const disc = this.player.disciple;
            const discAlive =
              disc &&
              disc.mode !== 'HIDE' &&
              !(disc.duoActiveUntil && disc.duoActiveUntil > Date.now()) &&
              !(disc.respawnUntil && disc.respawnUntil > Date.now());
            const discDist = discAlive ? Math.abs(this.discX - en.x) : 9999;
            if (discAlive && discDist < 68 && (discDist < dist * 0.85 || Math.random() < 0.34)) {
              this.damageDisciple(rawAtk, def.name, attackKind, def.isBoss);
            } else {
              this.damagePlayer(rawAtk, def.name, attackKind, def.isBoss);
              if (discAlive && discDist < 185 && def.isBoss) {
                this.damageDisciple(Math.round(rawAtk * 0.55), def.name, attackKind, true);
              }
            }
          }
        }
      } else if (!en.onPlayerShip) {
        const hd = en.homeX - en.x;
        if (Math.abs(hd) > 12) {
          en.facing = hd >= 0 ? 1 : -1;
          en.x += en.facing * def.speed * 0.55 * dt;
          en.walkPhase += dt * 5;
        }
      }
    }
  }

  private pickSeaBoarderDefId(): string {
    const seaIdx = Math.max(1, Number(this.currentZone.id.replace('mar_', '')) || 1);
    if (seaIdx >= 5) return 'vicealmirante';
    if (seaIdx >= 3) return 'baroque_agent';
    if (seaIdx >= 2) return 'pirata_krieg';
    return 'bandido_montana';
  }

  private spawnCrewOnBoat(boat: EnemyBoat) {
    const defId = this.pickSeaBoarderDefId();
    const def = ENEMIES[defId] || ENEMIES.bandido_montana;
    const seaIdx = Math.max(1, Number(this.currentZone.id.replace('mar_', '')) || 1);
    const offsets = boat.maxCrew >= 3 ? [-42, -4, 34] : [-28, 28];
    const bobY = Math.sin(this.time * 3.57 + boat.x * 0.012) * 4.79;
    offsets.forEach((off, idx) => {
      const race = pickRaceForZone(this.currentZone.id, 'boat');
      const hpMult = (boat.isGhost ? 1.4 : 1.0 + seaIdx * 0.08) * RACE_META[race].hpMult;
      this.enemies.push({
        id: `crew_${boat.id}_${idx}_${Date.now()}`,
        defId: def.id,
        homeX: boat.x + off,
        x: boat.x + off * boat.dir,
        y: SEA_Y - 19 + bobY,
        vx: 0,
        facing: boat.dir,
        hp: Math.round(def.maxHp * hpMult),
        maxHp: Math.round(def.maxHp * hpMult),
        alive: true,
        respawn: 9999,
        atkCd: 0.9,
        walkPhase: idx,
        frozen: 0,
        hitFlash: 0,
        specialCd: 99,
        obsCd: 0,
        poisonTimer: 0,
        poisonTick: 0,
        poisonDmg: 0,
        isBoarder: true,
        race,
        boatId: boat.id,
        boatOffsetX: off,
        isSwimming: false,
        vy: 0,
        onPlayerShip: false,
      });
    });
    boat.crewOnDeck = offsets.length;
  }

  private spawnSeaSwimmer(x: number) {
    const defId = this.pickSeaBoarderDefId();
    const def = ENEMIES[defId] || ENEMIES.bandido_montana;
    const seaIdx = Math.max(1, Number(this.currentZone.id.replace('mar_', '')) || 1);
    const race = pickRaceForZone(this.currentZone.id, 'swimmer');
    const hpMult = (0.9 + seaIdx * 0.07) * RACE_META[race].hpMult;
    this.enemies.push({
      id: `swimmer_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      defId: def.id,
      homeX: x,
      x,
      y: SEA_Y + 6,
      vx: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      hp: Math.round(def.maxHp * hpMult),
      maxHp: Math.round(def.maxHp * hpMult),
      alive: true,
      respawn: 18,
      atkCd: 1.0,
      walkPhase: 0,
      frozen: 0,
      hitFlash: 0,
      specialCd: 99,
      obsCd: 0,
      poisonTimer: 0,
      poisonTick: 0,
      poisonDmg: 0,
      race,
      isSwimming: true,
      swimPhase: Math.random() * 10,
      vy: 0,
      seaPatrol: true,
    });
  }

  private updateBoats(dt: number) {
    // Prune dead boarders/boat crew so memory stays clean (wild sea swimmers respawn!)
    if (this.enemies.length > 0) {
      this.enemies = this.enemies.filter((e) => !e.isBoarder || e.alive);
    }
    for (const b of this.boats) {
      if (b.hp <= 0) {
        b.respawn -= dt;
        if (b.respawn <= 0) {
          b.hp = b.maxHp;
          b.boarderCd = 2.0;
          b.boardingTimer = 0;
          this.spawnCrewOnBoat(b);
        }
        continue;
      }
      if (b.muzzleFlash > 0) b.muzzleFlash = Math.max(0, b.muzzleFlash - dt);
      if (b.boardingTimer > 0) b.boardingTimer = Math.max(0, b.boardingTimer - dt);
      if (b.boarderCd > 0) b.boarderCd = Math.max(0, b.boarderCd - dt);

      const patrolSpd = b.isGhost ? 84 : 68;
      b.x += b.dir * patrolSpd * dt;
      if (b.x > b.maxX) b.dir = -1;
      if (b.x < b.minX) b.dir = 1;

      // Sync visible crew counter strictly from actual alive enemies mounted on this boat
      b.crewOnDeck = this.enemies.filter((e) => e.alive && e.boatId === b.id).length;

      const dist = Math.abs(this.px - b.x);
      if (dist < 470) {
        b.atkCd -= dt;
        if (b.atkCd <= 0) {
          const seaIdx = Math.max(1, Number(this.currentZone.id.replace('mar_', '')) || 1);
          b.atkCd = b.isGhost ? 2.1 : 2.55;
          b.muzzleFlash = 0.22;
          const dirToP = this.px >= b.x ? 1 : -1;
          this.projectiles.push({
            x: b.x + dirToP * 58,
            y: SEA_Y - 12,
            vx: dirToP * (b.isGhost ? 360 : 325),
            vy: -32,
            r: 9,
            color: b.isGhost ? '#2dd4bf' : '#ef4444',
            dmg: Math.round((22 + seaIdx * 10) * (b.isGhost ? 1.35 : 1)),
            crit: false,
            isAoe: false,
            isFreeze: false,
            isCannon: true,
            life: 1.7,
            fromEnemy: true,
            enemySource: b.isGhost ? 'Galeón Fantasma' : 'Galeón Pirata',
          });
        }
      }
    }
  }

  private damageBoat(b: EnemyBoat, rawDmg: number, crit: boolean, color: string) {
    if (b.hp <= 0) return;
    b.hp -= rawDmg;
    this.addText(crit ? `¡${rawDmg}!` : `${rawDmg}`, b.x, SEA_Y - 72, crit ? '#fde047' : color, crit);
    this.spawnBurst(b.x, SEA_Y - 18, b.isGhost ? '#2dd4bf' : '#f97316', 11, 165);
    retroAudio.hit(crit);
    if (b.hp <= 0) {
      b.respawn = 26;
      const seaIdx = Math.max(1, Number(this.currentZone.id.replace('mar_', '')) || 1);
      const berries = Math.round((460 + seaIdx * 180) * (b.isGhost ? 1.85 : 1));
      const exp = Math.round((200 + seaIdx * 110) * (b.isGhost ? 1.8 : 1));
      const bounty = Math.round((500 + seaIdx * 240) * (b.isGhost ? 2.0 : 1));
      this.spawnRichBurst(b.x, SEA_Y - 22, b.isGhost ? '#2dd4bf' : '#f97316', '#fef08a', 26, 260);
      this.triggerShake(0.28, 7);
      retroAudio.boom();
      this.drops.push({
        id: `bdrop_${Date.now()}_${Math.random()}`,
        x: b.x,
        y: SEA_Y - 28,
        vy: -170,
        kind: 'berry',
        amount: Math.round(berries * 0.45),
        color: '#fbbf24',
        life: 24,
      });
      if (b.isGhost && Math.random() < 0.45) {
        this.cb.onGainReward({ berries, exp, bounty, itemTemplateId: 'piedra_mejora', enemyKilledId: 'galeon_fantasma' });
        this.showBanner(`¡Hundiste un Galeón Fantasma! +฿${berries} · Botín espectral.`, 4.2);
      } else {
        this.cb.onGainReward({ berries, exp, bounty, enemyKilledId: 'galeon_pirata' });
        this.showBanner(`¡Hundiste un galeón pirata enemigo! +฿${berries}`, 3.5);
      }
    }
  }

  private updateSeaCrates(dt: number) {
    if (this.seaCrates.length === 0) return;
    for (let i = this.seaCrates.length - 1; i >= 0; i--) {
      const c = this.seaCrates[i];
      if (Math.abs(this.px - c.x) < 62 && Math.abs(this.py - SEA_Y) < 92) {
        this.breakSeaCrate(i, 999);
      }
    }
    void dt;
  }

  private breakSeaCrate(idx: number, dmg: number) {
    const c = this.seaCrates[idx];
    if (!c) return;
    c.hp -= dmg;
    if (c.hp > 0) {
      this.spawnBurst(c.x, SEA_Y - 6, '#d97706', 6, 120);
      return;
    }
    this.seaCrates.splice(idx, 1);
    const seaIdx = Math.max(1, Number(this.currentZone.id.replace('mar_', '')) || 1);
    const berries = (c.kind === 'chest' ? 320 : 120) + seaIdx * (c.kind === 'chest' ? 140 : 50);
    this.spawnRichBurst(c.x, SEA_Y - 8, c.kind === 'chest' ? '#fde047' : '#d97706', '#e0f2fe', 16, 185);
    retroAudio.hit(c.kind === 'chest');
    if (c.kind === 'chest') {
      this.cb.onGainReward({ berries, exp: 95 + seaIdx * 35 });
      this.addText(`+฿${berries}`, c.x, SEA_Y - 46, '#fde047', true);
    } else {
      this.cb.onGainReward({ berries, exp: 40 + seaIdx * 15 });
      this.addText(`+฿${berries} (Restos)`, c.x, SEA_Y - 44, '#fbbf24', false);
    }
  }

  private updateSeaStorm(dt: number) {
    if (!this.seaStorm.active) {
      this.seaStorm.timerSec -= dt;
      if (this.seaStorm.timerSec <= 0) {
        this.seaStorm.active = true;
        this.seaStorm.duration = 28;
        this.seaStorm.dir = Math.random() < 0.5 ? 1 : -1;
        this.showBanner(
          this.seaStorm.dir > 0
            ? '¡TORMENTA MARINA! Viento a favor hacia el este.'
            : '¡TORMENTA MARINA! Viento en contra desde el este.',
          3.8,
        );
      }
      return;
    }
    this.seaStorm.duration -= dt;
    // Gentle atmospheric wind push while sailing in open sea
    if (this.onShip) {
      const push = this.seaStorm.dir * 52 * dt;
      this.shipX = Math.max(
        SEA_MUELLE_LEFT_END + 60,
        Math.min(SEA_MUELLE_RIGHT_START - 60, this.shipX + push),
      );
    }
    if (this.seaStorm.duration <= 0) {
      this.seaStorm.active = false;
      this.seaStorm.timerSec = 65 + Math.random() * 25;
      this.showBanner('La tormenta marina se despeja. Cielos abiertos.', 2.8);
    }
  }

  private updateKraken(dt: number) {
    if (!this.kraken.active || !this.currentZone.isSeaZone || this.kraken.zoneId !== this.currentZone.id) return;
    if (this.kraken.hitFlash > 0) this.kraken.hitFlash = Math.max(0, this.kraken.hitFlash - dt);
    if (this.kraken.animTimer > 0) {
      this.kraken.animTimer = Math.max(0, this.kraken.animTimer - dt);
      if (this.kraken.animTimer <= 0) this.kraken.attackAnim = 'idle';
    }

    const z = this.currentZone;
    const hpRatio = this.kraken.hp / Math.max(1, this.kraken.maxHp);
    const enraged = hpRatio < 0.5;
    const phase3 = hpRatio < 0.2;
    if (phase3 && this.kraken.phase < 3) {
      this.kraken.phase = 3;
      this.triggerShake(0.6, 14);
      retroAudio.boom();
      this.spawnRichBurst(this.kraken.x, SEA_Y - 125, '#fbbf24', '#be123c', 44, 380);
      this.showBanner('¡FASE III · IRA DEL LEVIATÁN! ¡El Kraken Abisal desata su poder sagrado!', 4.8);
      this.addText('¡IRA DEL LEVIATÁN!', this.kraken.x, SEA_Y - 340, '#fef08a', true);
    } else if (enraged && this.kraken.phase < 2) {
      this.kraken.phase = 2;
      this.triggerShake(0.48, 12);
      retroAudio.boom();
      this.spawnRichBurst(this.kraken.x, SEA_Y - 125, '#f43f5e', '#c084fc', 36, 320);
      this.showBanner('¡FASE II · FURIA ABISAL! ¡La coraza del Kraken se endurece!', 4.2);
      this.addText('¡FURIA ABISAL!', this.kraken.x, SEA_Y - 340, '#f472b6', true);
    }

    const dx = this.px - this.kraken.x;
    const dist = Math.abs(dx);

    // Passive prowl until attacked (or player sails right against its colossal tentacles < 210px)
    if (!this.kraken.aggro) {
      const nextX = this.kraken.homeX + Math.sin(this.time * 0.45) * 240;
      const moveDx = nextX - this.kraken.x;
      if (Math.abs(moveDx) > 0.05) this.kraken.dir = moveDx > 0 ? 1 : -1;
      this.kraken.x = nextX;
      if (dist < 210) {
        this.kraken.aggro = true;
        this.showBanner('¡EL KRAKEN ABISAL HA DESPERTADO! ¡Prepárate para un combate brutal!', 4.2);
        retroAudio.boom();
      }
      return;
    }

    if (Math.abs(dx) > 6) this.kraken.dir = dx > 0 ? 1 : -1;
    const chaseSpd = phase3 ? 132 : enraged ? 112 : 84;
    if (dist > 205) {
      this.kraken.x += Math.sign(dx) * chaseSpd * dt;
      this.kraken.x = Math.max(z.startX + 300, Math.min(z.endX - 300, this.kraken.x));
    }

    // Active whirlpool pulls ship inward aggressively
    if (this.kraken.attackAnim === 'whirlpool' && this.onShip && dist < 640) {
      const pull = Math.sign(this.kraken.x - this.shipX) * (phase3 ? 215 : enraged ? 175 : 135) * dt;
      this.shipX = Math.max(SEA_MUELLE_LEFT_END + 60, Math.min(SEA_MUELLE_RIGHT_START - 60, this.shipX + pull));
    }

    this.kraken.atkCd -= dt;
    if (this.kraken.atkCd <= 0 && dist < 860) {
      this.kraken.atkCount++;
      this.kraken.atkCd = phase3 ? 1.05 : enraged ? 1.35 : 1.85;
      const bossY = SEA_Y + 8;
      const pick = this.kraken.atkCount % 4;
      if (pick === 0) {
        // 1. Remolino Abisal (Huge whirlpool pulling ship inward + brutal AoE damage)
        this.kraken.attackAnim = 'whirlpool';
        this.kraken.animTimer = 1.65;
        this.triggerShake(0.45, 11);
        retroAudio.boom();
        this.spawnRichBurst(this.kraken.x, bossY - 28, '#a855f7', '#bae6fd', 32, 310);
        this.addText('¡REMOLINO ABISAL!', this.kraken.x, bossY - 310, '#e879f9', true);
        if (dist < 460) {
          this.damagePlayer(phase3 ? 480 : enraged ? 380 : 260, 'Kraken Abisal', 'other', true);
        }
      } else if (pick === 1 && dist < 420) {
        // 2. Azote Colosal de Tentáculos (Devastating double slam)
        this.kraken.attackAnim = 'slam';
        this.kraken.animTimer = 0.78;
        this.triggerShake(0.42, 13);
        retroAudio.boom();
        this.spawnRichBurst(this.px, SEA_Y - 18, '#be185d', '#e0f2fe', 30, 290);
        this.addText('¡AZOTE COLOSAL!', this.kraken.x, bossY - 300, '#fb7185', true);
        this.damagePlayer(phase3 ? 580 : enraged ? 465 : 340, 'Kraken Abisal', 'other', true);
      } else if (pick === 2) {
        // 3. Marea del Leviatán (Tidal shockwave pushing ship outward + wide AoE)
        this.kraken.attackAnim = 'slam';
        this.kraken.animTimer = 0.85;
        this.triggerShake(0.46, 12);
        retroAudio.boom();
        this.spawnRichBurst(this.kraken.x, SEA_Y - 26, '#38bdf8', '#fde047', 34, 340);
        this.addText('¡MAREA DEL LEVIATÁN!', this.kraken.x, bossY - 320, '#fde047', true);
        if (dist < 560) {
          this.damagePlayer(phase3 ? 510 : enraged ? 400 : 290, 'Kraken Abisal', 'other', true);
          if (this.onShip) {
            const push = Math.sign(this.shipX - this.kraken.x || 1) * (phase3 ? 110 : 75);
            this.shipX = Math.max(SEA_MUELLE_LEFT_END + 60, Math.min(SEA_MUELLE_RIGHT_START - 60, this.shipX + push));
          }
        }
      } else {
        // 4. Descarga de Tinta Abisal (Multi-orb high-velocity barrage)
        this.kraken.attackAnim = 'ink';
        this.kraken.animTimer = 0.65;
        const dir = Math.sign(dx) || 1;
        this.addText('¡TINTA ABISAL!', this.kraken.x, bossY - 300, '#c084fc', true);
        const vys = phase3 ? [-140, -70, 0, 55, 110] : enraged ? [-110, -40, 25, 85] : [-80, -10, 55];
        for (const vy of vys) {
          this.projectiles.push({
            x: this.kraken.x + dir * 72,
            y: SEA_Y - 78,
            vx: dir * (phase3 ? 560 : enraged ? 495 : 435),
            vy,
            r: phase3 ? 20 : 17,
            color: phase3 ? '#f43f5e' : '#9333ea',
            dmg: phase3 ? 360 : enraged ? 295 : 210,
            crit: phase3,
            isAoe: false,
            isFreeze: false,
            isCannon: false,
            life: 2.2,
            fromEnemy: true,
            enemySource: 'Kraken Abisal',
            isBossProj: true,
          });
        }
      }
    }
  }

  private damageKraken(rawDmg: number, crit: boolean, color: string, isCannon = false) {
    if (!this.kraken.active || this.kraken.zoneId !== this.currentZone.id) return;
    if (!this.kraken.aggro) {
      this.kraken.aggro = true;
      this.kraken.atkCd = 0.9;
      retroAudio.boom();
      this.triggerShake(0.38, 11);
      this.showBanner('¡Has provocado al Kraken Abisal! ¡Resiste sus tentáculos y consigue los 8 materiales sagrados!', 4.2);
      this.addText('¡DESPERTAR DEL ABISMO!', this.kraken.x, SEA_Y - 320, '#e879f9', true);
    }
    // Armored Kraken hide resists direct hits; ship cannons punch harder through its carapace!
    const baseArmor = isCannon ? 0.95 : 0.78;
    const phaseArmor = this.kraken.phase === 3 ? 0.72 : this.kraken.phase === 2 ? 0.82 : 1.0;
    const dmg = Math.max(15, Math.round(rawDmg * baseArmor * phaseArmor));
    this.kraken.hp = Math.max(0, this.kraken.hp - dmg);
    this.kraken.hitFlash = 0.14;
    this.addText(
      crit ? `¡${dmg}!` : `${dmg}`,
      this.kraken.x + (Math.random() - 0.5) * 95,
      SEA_Y - 240,
      crit ? '#fde047' : color,
      crit,
    );
    this.spawnBurst(this.kraken.x, SEA_Y - 125, isCannon ? '#e879f9' : color, 13, 210);
    retroAudio.hit(crit);
    const nextFury = Math.min(100, this.player.fury + 12);
    if (nextFury !== this.player.fury) {
      this.cb.onHpMpWillFury({ hp: this.player.hp, mp: this.player.mp, will: this.player.will, fury: nextFury });
    }
    if (this.kraken.hp <= 0) this.defeatKraken();
  }

  private defeatKraken() {
    this.kraken.active = false;
    this.kraken.aggro = false;
    this.kraken.phase = 1;
    this.kraken.timerSec = 3600;
    retroAudio.levelUp();
    this.triggerShake(0.65, 15);
    this.spawnRichBurst(this.kraken.x, SEA_Y - 125, '#fef08a', '#c084fc', 55, 420);
    // Drop ALL 8 special Sacred Treasure crafting materials!
    const matDrops: Record<(typeof KRAKEN_MATERIAL_IDS)[number], number> = {
      ventosa_abisal: 3 + Math.floor(Math.random() * 3),
      escamas_marea_negra: 3 + Math.floor(Math.random() * 3),
      tinta_primordial: 2 + Math.floor(Math.random() * 3),
      pico_titan: 2 + Math.floor(Math.random() * 2),
      ojo_del_abismo: 2 + Math.floor(Math.random() * 2),
      nucleo_remolino: 1 + Math.floor(Math.random() * 3),
      sangre_leviatan: 1 + Math.floor(Math.random() * 2),
      perla_sagrada: Math.random() < 0.45 ? 2 : 1,
    };
    for (const matId of KRAKEN_MATERIAL_IDS) {
      if (ITEM_TEMPLATES[matId]) {
        this.cb.onGainReward({ item: makeItem(matId, matDrops[matId]) });
      }
    }
    const bonusTpl = Math.random() < 0.7 ? pickRandomDevilFruitTemplate(true) : rollBalancedBossGearDrop(100, true);
    this.cb.onGainReward({
      berries: 45000,
      rubies: 15,
      exp: 18500,
      bounty: 120000,
      itemTemplateId: bonusTpl,
      enemyKilledId: 'kraken_abisal',
    });
    this.showBanner(
      '¡DERROTASTE AL KRAKEN ABISAL! Obtuviste los 8 materiales del Tesoro Sagrado · +฿45,000 · +15 Rubíes · Botín extra.',
      7.5,
    );
  }

  private updateSeaKing(dt: number) {
    if (!this.seaKing.active || !this.currentZone.isSeaZone || this.seaKing.zoneId !== this.currentZone.id) return;
    if (this.seaKing.hitFlash > 0) this.seaKing.hitFlash = Math.max(0, this.seaKing.hitFlash - dt);
    if (this.seaKing.animTimer > 0) {
      this.seaKing.animTimer = Math.max(0, this.seaKing.animTimer - dt);
      if (this.seaKing.animTimer <= 0) this.seaKing.attackAnim = 'idle';
    }

    const z = this.currentZone;
    const enraged = this.seaKing.hp < this.seaKing.maxHp * 0.5;

    // Strictly PASSIVE until player hits it! Players can walk or sail right past safely.
    if (!this.seaKing.aggro) {
      const nextX = this.seaKing.homeX + Math.sin(this.time * 0.65) * 210;
      const moveDx = nextX - this.seaKing.x;
      if (Math.abs(moveDx) > 0.05) this.seaKing.dir = moveDx > 0 ? 1 : -1;
      this.seaKing.x = nextX;
      return;
    }

    // Aggroed & "cheto" World Sea Boss behavior (fights BOTH on-foot players and ships!)
    const dx = this.px - this.seaKing.x;
    const dist = Math.abs(dx);
    if (Math.abs(dx) > 6) this.seaKing.dir = dx > 0 ? 1 : -1;
    const chaseSpeed = enraged ? 132 : 92;
    if (dist > 140) {
      this.seaKing.x += Math.sign(dx) * chaseSpeed * dt;
      this.seaKing.x = Math.max(z.startX + 200, Math.min(z.endX - 200, this.seaKing.x));
    }

    this.seaKing.atkCd -= dt;
    if (this.seaKing.atkCd <= 0 && dist < 680) {
      this.seaKing.atkCount++;
      this.seaKing.atkCd = enraged ? 1.55 : 2.15;
      const bossY = z.groundY + 12;

      if (this.seaKing.atkCount % 3 === 0) {
        // 1. Rugido del Rey Marino (massive AoE shockwave!)
        this.seaKing.attackAnim = 'roar';
        this.seaKing.animTimer = 0.72;
        this.triggerShake(0.35, 9);
        retroAudio.boom();
        this.spawnRichBurst(this.seaKing.x, bossY - 40, enraged ? '#ef4444' : '#38bdf8', '#fef08a', 26, 290);
        this.addText(
          enraged ? '¡RUGIDO ABISAL!' : '¡RUGIDO DEL MAR!',
          this.seaKing.x,
          bossY - 155,
          enraged ? '#f87171' : '#38bdf8',
          true
        );
        if (dist < 380) {
          this.damagePlayer(enraged ? 118 : 85, 'Rey Marino', 'other', true);
        }
      } else if (dist < 240) {
        // 2. Mordida Abisal (heavy close-range chomp!)
        this.seaKing.attackAnim = 'bite';
        this.seaKing.animTimer = 0.48;
        this.triggerShake(0.24, 7);
        this.spawnRichBurst(this.px, this.py - 28, '#ef4444', '#bae6fd', 18, 220);
        this.addText('¡MORDIDA!', this.seaKing.x, bossY - 140, '#fca5a5', true);
        this.damagePlayer(enraged ? 130 : 95, 'Rey Marino', 'other', true);
      } else {
        // 3. Aliento de Maremoto (fast giant wave projectile aimed at player!)
        this.seaKing.attackAnim = 'wave';
        this.seaKing.animTimer = 0.58;
        const dir = Math.sign(dx) || 1;
        this.addText('¡MAREMOTO!', this.seaKing.x, bossY - 145, '#38bdf8', true);
        this.projectiles.push({
          x: this.seaKing.x + dir * 48,
          y: z.groundY - 42,
          vx: dir * (enraged ? 520 : 420),
          vy: 0,
          r: enraged ? 20 : 16,
          color: enraged ? '#ef4444' : '#06b6d4',
          dmg: enraged ? 105 : 75,
          crit: false,
          isAoe: false,
          isFreeze: false,
          isCannon: false,
          life: 1.8,
          fromEnemy: true,
          enemySource: 'Rey Marino',
          isBossProj: true,
        });
      }
    }
  }

  private damageSeaKing(rawDmg: number, crit: boolean, color: string, isCannon = false) {
    if (!this.seaKing.active || this.seaKing.zoneId !== this.currentZone.id) return;
    if (!this.seaKing.aggro) {
      this.seaKing.aggro = true;
      this.seaKing.atkCd = 0.75;
      retroAudio.boom();
      this.triggerShake(0.32, 8);
      this.showBanner('¡Has enfurecido al Rey Marino! Prepárate para su furia abisal.', 3.6);
      this.addText('¡ENFURECIDO!', this.seaKing.x, this.currentZone.groundY - 180, '#ef4444', true);
    }
    const dmg = Math.max(12, Math.round(rawDmg * (isCannon ? 1.15 : 1)));
    this.seaKing.hp = Math.max(0, this.seaKing.hp - dmg);
    this.seaKing.hitFlash = 0.14;
    this.addText(
      crit ? `¡${dmg}!` : `${dmg}`,
      this.seaKing.x + (Math.random() - 0.5) * 44,
      this.currentZone.groundY - 135,
      crit ? '#fde047' : color,
      crit
    );
    this.spawnBurst(this.seaKing.x, this.currentZone.groundY - 62, isCannon ? '#fb923c' : color, 10, 175);
    retroAudio.hit(crit);
    const nextFury = Math.min(100, this.player.fury + 12);
    if (nextFury !== this.player.fury) {
      this.cb.onHpMpWillFury({ hp: this.player.hp, mp: this.player.mp, will: this.player.will, fury: nextFury });
    }
    if (this.seaKing.hp <= 0) this.defeatSeaKing();
  }

  private damageDisciple(
    raw: number,
    source: string,
    attackKind: 'cut' | 'ranged' | 'other' = 'other',
    isBoss = false,
  ) {
    const disc = this.player.disciple;
    if (!disc || this.currentZone.isSafeZone || this.transitioning) return;
    if (disc.mode === 'HIDE' || (disc.duoActiveUntil && disc.duoActiveUntil > Date.now())) return;
    const now = Date.now();
    if (disc.respawnUntil && disc.respawnUntil > now) return;
    if (this.discHurtTimer > 0.08) return;

    // Disciple Devil Fruit passive immunities!
    const df = disc.devilFruit;
    if (df === 'bara' && attackKind === 'cut') {
      this.addText('Inmune (Bara)', this.discX, this.discY - 62, '#60a5fa', false);
      return;
    }
    if (df === 'gomu' && attackKind === 'ranged') {
      this.addText('Rebote (Gomu)', this.discX, this.discY - 62, '#e9d5ff', false);
      return;
    }
    if ((df === 'mera' || df === 'hie' || df === 'goro' || df === 'magu' || df === 'suna') && !isBoss) {
      this.addText('Intangible', this.discX, this.discY - 62, DEVIL_FRUITS[df].auraColor, false);
      return;
    }

    const dd = computeDiscipleDerived(disc, this.discHakiTimer > 0, this.discFuriaTimer > 0);
    const mit = Math.min(0.68, dd.def / (dd.def + 48));
    const dmg = Math.max(4, Math.round(raw * (1 - mit) * (0.9 + Math.random() * 0.2)));
    const nextHp = Math.max(0, disc.hp - dmg);
    this.discHurtTimer = 0.24;
    this.addText(`-${dmg}`, this.discX, this.discY - 58, '#fb923c', false);
    this.spawnBurst(this.discX, this.discY - 26, '#fca5a5', 5, 100);

    if (nextHp <= 0) {
      const respawnUntil = now + DISCIPLE_RESPAWN_MS;
      this.discTargetId = null;
      this.discLastAttackerId = null;
      this.discHakiTimer = 0;
      this.discFuriaTimer = 0;
      this.discPhoenixTimer = 0;
      this.discMoving = false;
      this.spawnRichBurst(this.discX, this.discY - 26, '#ef4444', '#fca5a5', 22, 180);
      this.addText('¡KO! (30s)', this.discX, this.discY - 78, '#f87171', true);
      this.showBanner(`¡${disc.name} cayó ante ${source}! Reaparecerá en ${Math.round(DISCIPLE_RESPAWN_MS / 1000)}s.`, 4.2);
      this.cb.onDiscipleDied?.(respawnUntil);
      return;
    }
    this.cb.onDiscipleHpStamina?.(nextHp, disc.stamina);
  }

  private updateDisciple(dt: number) {
    if (this.discModeCd > 0) this.discModeCd = Math.max(0, this.discModeCd - dt);
    if (this.discSwingTimer > 0) this.discSwingTimer = Math.max(0, this.discSwingTimer - dt);
    if (this.discHurtTimer > 0) this.discHurtTimer = Math.max(0, this.discHurtTimer - dt);
    if (this.discPhoenixTimer > 0) this.discPhoenixTimer = Math.max(0, this.discPhoenixTimer - dt);
    if (this.discHakiTimer > 0) this.discHakiTimer = Math.max(0, this.discHakiTimer - dt);
    if (this.discFuriaTimer > 0) this.discFuriaTimer = Math.max(0, this.discFuriaTimer - dt);
    if (this.discFuriaCd > 0) this.discFuriaCd = Math.max(0, this.discFuriaCd - dt);
    if (this.discHungryWarnCd > 0) this.discHungryWarnCd = Math.max(0, this.discHungryWarnCd - dt);
    if (this.discAutoStatCd > 0) this.discAutoStatCd = Math.max(0, this.discAutoStatCd - dt);
    if (this.discFruitParticleCd > 0) this.discFruitParticleCd = Math.max(0, this.discFruitParticleCd - dt);
    for (let i = 0; i < 4; i++) {
      if (this.discSkillCds[i] > 0) this.discSkillCds[i] = Math.max(0, this.discSkillCds[i] - dt);
    }

    const disc = this.player.disciple;
    if (!disc) return;

    const dd = computeDiscipleDerived(disc, this.discHakiTimer > 0, this.discFuriaTimer > 0);
    const now = Date.now();

    // Handle KO Respawn Cooldown!
    if (disc.respawnUntil && disc.respawnUntil > 0) {
      if (now < disc.respawnUntil) {
        return; // still recovering on respawn cooldown
      }
      // Cooldown finished -> respawn beside the Captain!
      this.discX = this.px - this.facing * 52;
      this.discY = this.py;
      this.discTargetId = null;
      this.discHurtTimer = 0;
      retroAudio.heal();
      this.spawnRichBurst(this.discX, this.discY - 26, '#4ade80', '#fde047', 26, 200);
      this.addText('¡De vuelta, Capitán!', this.discX, this.discY - 76, '#4ade80', true);
      this.showBanner(`¡${disc.name} se ha recuperado y volvió a la batalla!`, 3.6);
      this.cb.onDiscipleRespawned?.(dd.maxHp, dd.maxStamina);
      return;
    }

    // Flush batched Disciple Power/Potential rewards smoothly
    this.discRewardFlush += dt;
    if (this.discRewardFlush >= 0.4 && (this.discPendingPower > 0 || this.discPendingPot > 0)) {
      const pwr = Math.round(this.discPendingPower);
      const pot = Math.round(this.discPendingPot);
      this.discPendingPower = 0;
      this.discPendingPot = 0;
      this.discRewardFlush = 0;
      if (pwr > 0 || pot > 0) this.cb.onDiscipleGain?.(pwr, pot);
    }

    // Autonomous Stat Allocation (disc.autoStat !== false)
    if (disc.autoStat !== false && this.discAutoStatCd <= 0 && disc.potential >= 200) {
      this.discAutoStatCd = 1.15;
      const pick = chooseDiscipleAutoStat(disc);
      if (pick) {
        this.cb.onDiscipleAutoStat?.(pick.stat, pick.cost, pick.gain, pick.label);
        const suffix = pick.stat === 'crit' ? '%' : '';
        this.addText(`+${pick.gain}${suffix} ${pick.label}`, this.discX, this.discY - 84, '#fde047', false);
        this.spawnBurst(this.discX, this.discY - 28, '#fde047', 8, 95);
      }
    }

    const tier: DiscipleTier = disc.tier || 'NORMAL';
    const tierMeta = DISCIPLE_TIER_META[tier];
    const isFused = Boolean(disc.duoActiveUntil && disc.duoActiveUntil > now);
    if (isFused) return;

    // 5-second stamina / HP regen tick
    this.discRegenTimer += dt;
    if (this.discRegenTimer >= 5.0) {
      this.discRegenTimer = 0;
      if (disc.mode === 'HIDE') {
        const nextStam = Math.min(dd.maxStamina, disc.stamina + Math.max(2, Math.round(dd.maxStamina * 0.02)));
        if (nextStam !== disc.stamina) {
          this.cb.onDiscipleHpStamina?.(Math.min(dd.maxHp, disc.hp + Math.round(dd.maxHp * 0.03)), nextStam);
        }
      } else if (tier === 'LEGENDARY_MYTHIC' || disc.devilFruit === 'tori') {
        // Linaje D. or Tori Phoenix fruit regen!
        const hpPct = this.discPhoenixTimer > 0 ? 0.05 : tier === 'LEGENDARY_MYTHIC' ? 0.02 : 0.025;
        const stPct = tier === 'LEGENDARY_MYTHIC' ? 0.02 : 0.01;
        const nextHp = Math.min(dd.maxHp, disc.hp + Math.max(4, Math.round(dd.maxHp * hpPct)));
        const nextStam = Math.min(dd.maxStamina, disc.stamina + Math.max(2, Math.round(dd.maxStamina * stPct)));
        if (nextHp !== disc.hp || nextStam !== disc.stamina) {
          this.cb.onDiscipleHpStamina?.(nextHp, nextStam);
        }
      }
    }

    if (disc.mode === 'HIDE') return;

    // Ambient Devil Fruit elemental particles on the Disciple
    if (disc.devilFruit && this.discFruitParticleCd <= 0) {
      this.discFruitParticleCd = this.discPhoenixTimer > 0 ? 0.14 : 0.28;
      const df = DEVIL_FRUITS[disc.devilFruit];
      this.spawnBurst(
        this.discX + (Math.random() - 0.5) * 24,
        this.discY - 18 - Math.random() * 26,
        this.discPhoenixTimer > 0 ? '#22d3ee' : df.auraColor,
        1,
        36,
      );
    }

    // Trigger Legendary Berserker "Furia Conquistadora" below 35% HP
    if (tier === 'LEGENDARY_BERSERKER' && disc.hp > 0 && disc.hp < dd.maxHp * 0.35 && this.discFuriaCd <= 0) {
      this.discFuriaTimer = 10;
      this.discFuriaCd = 45;
      retroAudio.haki();
      this.addText('¡FURIA CONQUISTADORA!', this.discX, this.discY - 82, '#4ade80', true);
      this.spawnRichBurst(this.discX, this.discY - 28, '#22c55e', '#ef4444', 24, 210);
    }

    // Force FOLLOW inside Safe Zones or Sea piloting
    const effectiveMode: DiscipleMode =
      this.currentZone.isSafeZone || this.pilotingShip ? 'FOLLOW' : disc.mode;

    // Hunger lockout: at 0 stamina stop attacking, switch to FOLLOW & warn
    if (disc.stamina <= 0 && (disc.mode === 'ATTACK' || disc.mode === 'PROTECT')) {
      if (this.discHungryWarnCd <= 0) {
        this.discHungryWarnCd = 4.5;
        this.addText('¡Capitán, tengo hambre!', this.discX, this.discY - 76, '#fde047', true);
      }
      this.cb.onDiscipleHpStamina?.(disc.hp, 0, 'FOLLOW');
      this.discTargetId = null;
    }

    // Optimized AI search every 0.2s
    this.discAiTimer -= dt;
    if (this.discAiTimer <= 0) {
      this.discAiTimer = 0.2;
      if (effectiveMode === 'FOLLOW' || disc.stamina <= 0 || this.currentZone.isSafeZone || this.currentZone.isSeaZone) {
        this.discTargetId = null;
      } else {
        const currentTarget = this.discTargetId
          ? this.enemies.find((e) => e.id === this.discTargetId && e.alive && !(e.dyingTimer && e.dyingTimer > 0))
          : undefined;
        if (!currentTarget) {
          this.discTargetId = null;
          if (effectiveMode === 'PROTECT') {
            const attacker = this.discLastAttackerId
              ? this.enemies.find((e) => e.id === this.discLastAttackerId && e.alive && !(e.dyingTimer && e.dyingTimer > 0) && Math.abs(e.x - this.px) < 480)
              : undefined;
            const near =
              attacker ||
              this.enemies
                .filter((e) => e.alive && !(e.dyingTimer && e.dyingTimer > 0) && Math.abs(e.x - this.px) < 400)
                .sort((a, b) => Math.abs(a.x - this.px) - Math.abs(b.x - this.px))[0];
            if (near) this.discTargetId = near.id;
          } else if (effectiveMode === 'ATTACK') {
            const near = this.enemies
              .filter((e) => e.alive && !(e.dyingTimer && e.dyingTimer > 0) && Math.abs(e.x - this.discX) < 760)
              .sort((a, b) => Math.abs(a.x - this.discX) - Math.abs(b.x - this.discX))[0];
            if (near) this.discTargetId = near.id;
          }
        }
      }
    }

    const target = this.discTargetId
      ? this.enemies.find((e) => e.id === this.discTargetId && e.alive && !(e.dyingTimer && e.dyingTimer > 0))
      : undefined;

    const skills = DISCIPLE_SKILLS[disc.classType];
    const moveSpeed = 245 * dd.speedMult * (this.discPhoenixTimer > 0 ? 1.25 : 1);
    const dFruit = disc.devilFruit ? DEVIL_FRUITS[disc.devilFruit] : null;

    if (target && effectiveMode !== 'FOLLOW' && disc.stamina > 0) {
      const dx = target.x - this.discX;
      const dist = Math.abs(dx);
      this.discFacing = dx >= 0 ? 1 : -1;
      const bestReady = [...skills]
        .reverse()
        .find((sk, idx) => disc.power >= sk.powerReq && this.discSkillCds[3 - idx] <= 0);
      const desiredRange = bestReady ? bestReady.range * 0.85 : skills[0].range * 0.85;
      if (dist > desiredRange) {
        this.discX += Math.sign(dx) * moveSpeed * dt;
        this.discMoving = true;
      } else {
        this.discMoving = false;
      }
      this.discY += (target.y - this.discY) * Math.min(1, dt * 8);

      // Cast highest ready unlocked skill
      if (bestReady && dist <= bestReady.range + 26) {
        const sIdx = bestReady.slot - 1;
        this.discSkillCds[sIdx] = bestReady.cooldown / dd.speedMult;
        this.discSwingMax = 0.34;
        this.discSwingTimer = this.discSwingMax;
        const nextStam = Math.max(0, disc.stamina - bestReady.staminaCost);
        this.cb.onDiscipleHpStamina?.(disc.hp, nextStam);

        // If Disciple has Tori Tori, transform into mini Phoenix on skills 2-4 or 35% chance!
        if (disc.devilFruit === 'tori' && (bestReady.slot >= 2 || Math.random() < 0.35)) {
          this.discPhoenixTimer = Math.max(this.discPhoenixTimer, 7.0);
        }

        if (bestReady.isTransform) {
          this.discHakiTimer = 15;
          retroAudio.haki();
          this.addText(bestReady.name, this.discX, this.discY - 82, '#fde047', true);
          this.spawnRichBurst(this.discX, this.discY - 28, '#fde047', dFruit?.auraColor || tierMeta.auraSecondary, 24, 200);
        } else {
          const isCrit = Math.random() < dd.crit / 100;
          const critMult = isCrit ? (tier === 'LEGENDARY_BERSERKER' ? 1.9 : 1.7) : 1.0;
          const dmg = Math.max(8, Math.round(dd.atk * bestReady.damageMult * critMult));
          const vfxColor = dFruit ? dFruit.auraColor : tier !== 'NORMAL' ? tierMeta.auraPrimary : bestReady.color;
          const vfxKind: SkillVfxKind =
            disc.devilFruit === 'tori' && bestReady.slot >= 2
              ? 'tori_phoenix'
              : bestReady.isAoe
                ? disc.classType === 'BRAWLER'
                  ? 'heavy_punch'
                  : disc.classType === 'SWORDSMAN'
                    ? 'triple_slash'
                    : 'storm_tempo'
                : bestReady.isProjectile
                  ? 'air_slash'
                  : 'flash_dash';
          this.activeVfx.push({
            id: this.vfxIdSeq++,
            kind: vfxKind,
            x: bestReady.isAoe ? target.x : this.discX + this.discFacing * 28,
            y: target.y - 26,
            facing: this.discFacing,
            color: vfxColor,
            secondaryColor: dFruit?.swirlColor || tierMeta.auraSecondary,
            radius: bestReady.isAoe ? bestReady.range * 0.7 : 74,
            life: 0.36,
            maxLife: 0.36,
          });

          const applyDiscipleFruitDebuff = (en: EnemyInst) => {
            if (!dFruit?.debuff || !en.alive) return;
            const db = dFruit.debuff;
            if (db.kind === 'quemadura') {
              en.burnTimer = Math.max(en.burnTimer || 0, db.duration);
              en.burnDmg = Math.max(en.burnDmg || 0, Math.round(dmg * 0.14));
              en.burnColor = db.color;
              en.burnLabel = db.name;
            } else if (db.kind === 'congelado') {
              en.frozen = Math.max(en.frozen, db.duration * 0.85);
            } else if (db.kind === 'electrocutado') {
              en.shockTimer = Math.max(en.shockTimer || 0, db.duration);
              en.frozen = Math.max(en.frozen, db.duration * 0.7);
            } else if (db.kind === 'desgarre') {
              en.bleedTimer = Math.max(en.bleedTimer || 0, db.duration);
              en.bleedDmg = Math.max(en.bleedDmg || 0, Math.round(dmg * 0.12));
            } else if (db.kind === 'vulnerable') {
              en.vulnTimer = Math.max(en.vulnTimer || 0, db.duration);
              en.vulnMult = disc.devilFruit === 'ope' ? 1.25 : 1.15;
            } else if (db.kind === 'ceguera') {
              en.blindTimer = Math.max(en.blindTimer || 0, db.duration);
            } else if (db.kind === 'fractura') {
              en.armorBreakTimer = Math.max(en.armorBreakTimer || 0, db.duration);
            }
          };

          if (bestReady.isAoe) {
            this.enemies.forEach((en) => {
              if (!en.alive || Math.abs(en.x - target.x) > bestReady.range) return;
              this.damageEnemy(en, dmg, isCrit, vfxColor, false);
              applyDiscipleFruitDebuff(en);
            });
          } else {
            this.damageEnemy(target, dmg, isCrit, vfxColor, false);
            applyDiscipleFruitDebuff(target);
          }

          if (bestReady.isHeal) {
            const capD = computeDerived(this.player);
            const healAmt = Math.round(capD.maxHp * (bestReady.slot >= 3 ? 0.16 : 0.1));
            this.cb.onHpMpWillFury({
              hp: Math.min(capD.maxHp, this.player.hp + healAmt),
              mp: this.player.mp,
              will: this.player.will,
              fury: this.player.fury,
            });
            this.addText(`+${healAmt} Grumete`, this.px, this.py - 68, '#4ade80', false);
            retroAudio.heal();
          }

          // Own Disciple Power & Potential gain (x1.25 for Legendary!)
          const gainMult = tierMeta.expMult;
          const baseGain = Math.max(12, Math.round((ENEMIES[target.defId]?.level || 1) * 18 + dmg * 0.25));
          this.discPendingPower += baseGain * gainMult;
          this.discPendingPot += baseGain * 0.85 * gainMult;

          if (nextStam <= 0 && this.discHungryWarnCd <= 0) {
            this.discHungryWarnCd = 4.5;
            this.addText('¡Capitán, tengo hambre!', this.discX, this.discY - 76, '#fde047', true);
          }
        }
      }
    } else {
      // Smoothly follow Captain
      const wantX = this.px - this.facing * 52;
      const dx = wantX - this.discX;
      this.discMoving = Math.abs(dx) > 10;
      if (this.discMoving) this.discFacing = dx > 0 ? 1 : -1;
      else this.discFacing = this.facing;
      this.discX += dx * Math.min(1, dt * 6.5);
      this.discY += (this.py - this.discY) * Math.min(1, dt * 7.5);
    }

    // Clamp to current zone bounds
    this.discX = Math.max(this.currentZone.startX + 40, Math.min(this.currentZone.endX - 40, this.discX));
    void this.discSyncCd;
  }

  private updatePet(dt: number) {
    if (!this.player.activePet) return;
    let tx = this.px - this.facing * 36;
    let ty = this.py - (this.player.activePet === 'loro' ? 46 : 10);
    // Auto-collect nearby Berry drops!
    const nearDrop = this.drops.find((dr) => dr.kind === 'berry' && Math.abs(dr.x - this.px) < 260);
    if (nearDrop) {
      tx = nearDrop.x;
      ty = nearDrop.y - 8;
      if (Math.hypot(this.petPos.x - nearDrop.x, this.petPos.y - nearDrop.y) < 34) {
        this.collectDrop(nearDrop);
      }
    }
    this.petPos.x += (tx - this.petPos.x) * Math.min(1, dt * 8);
    this.petPos.y += (ty - this.petPos.y) * Math.min(1, dt * 8);
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.isCannon) pr.vy += 150 * dt;

      if (pr.visualOnly) {
        if (pr.life <= 0) {
          this.spawnBurst(pr.x, pr.y, pr.color, 6, 110);
          this.projectiles.splice(i, 1);
        }
        continue;
      }
      if (pr.fromEnemy) {
        if (Math.hypot(pr.x - this.px, pr.y - this.py) < 42) {
          this.damagePlayer(pr.dmg, pr.enemySource || 'Barco Pirata', pr.kind === 'normal' || !pr.isBossProj ? 'ranged' : 'other', Boolean(pr.isBossProj));
          this.projectiles.splice(i, 1);
          continue;
        }
      } else {
        let hit = false;
        // Check PvP Duel rival projectile hit!
        if (this.duelOpponentId) {
          const opp = this.remotePlayers.find((p) => p.id === this.duelOpponentId && p.zoneId === this.currentZone.id);
          if (opp && Math.hypot(pr.x - opp.x, pr.y - (opp.y - 26)) < 36 + pr.r && this.duelHitCd <= 0) {
            this.duelHitCd = 0.22;
            const pvpDmg = Math.max(8, Math.round(pr.dmg * 0.45));
            this.cb.onDuelHit?.(pvpDmg, pr.skillId ? pr.skillId.replace(/^df_/, '').toUpperCase() : undefined);
            this.spawnBurst(opp.x, opp.y - 28, pr.color, 10, 150);
            this.addText(`${pvpDmg}!`, opp.x, opp.y - 68, '#fbbf24', true);
            hit = true;
          }
        }
        if (
          !hit &&
          this.seaKing.active &&
          this.seaKing.zoneId === this.currentZone.id &&
          Math.hypot(pr.x - this.seaKing.x, pr.y - (this.currentZone.groundY - 58)) < 92 + pr.r
        ) {
          this.damageSeaKing(pr.dmg, pr.crit, pr.color, pr.isCannon);
          hit = true;
        }
        if (
          !hit &&
          this.kraken.active &&
          this.kraken.zoneId === this.currentZone.id &&
          Math.hypot(pr.x - this.kraken.x, pr.y - (SEA_Y - 125)) < 152 + pr.r
        ) {
          this.damageKraken(pr.dmg, pr.crit, pr.color, pr.isCannon);
          hit = true;
        }
        if (!hit && this.currentZone.isSeaZone) {
          for (const b of this.boats) {
            if (b.hp > 0 && Math.abs(pr.x - b.x) < 88 + pr.r && Math.abs(pr.y - (SEA_Y - 18)) < 58 + pr.r) {
              this.damageBoat(b, pr.dmg, pr.crit, pr.color);
              hit = true;
              break;
            }
          }
        }
        if (!hit && this.currentZone.isSeaZone && this.seaCrates.length > 0) {
          for (let ci = this.seaCrates.length - 1; ci >= 0; ci--) {
            const c = this.seaCrates[ci];
            if (Math.abs(pr.x - c.x) < 28 + pr.r && Math.abs(pr.y - SEA_Y) < 38 + pr.r) {
              this.breakSeaCrate(ci, pr.dmg);
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const en of this.enemies) {
            if (en.alive && Math.abs(pr.x - en.x) < 30 + pr.r && Math.abs(pr.y - (en.y - 26)) < 36 + pr.r) {
              if (pr.isAoe) this.hitArea(pr.x, pr.y, 120, pr.dmg, pr.crit, pr.color, pr.isFreeze, false, pr.skillId);
              else this.damageEnemy(en, pr.dmg, pr.crit, pr.color, pr.isFreeze, true, false, pr.skillId);
              hit = true;
              break;
            }
          }
        }
        // Check active World Events (world_boss / expedition) in current combat zone
        if (!hit && !this.currentZone.isSafeZone) {
          for (const ev of this.worldEvents) {
            if (!ev.active || ev.kind === 'excursion' || ev.zoneId !== this.currentZone.id) continue;
            const ex = this.getWorldEventX(ev);
            const ey = this.currentZone.groundY - 58;
            if (Math.hypot(pr.x - ex, pr.y - ey) < 68 + pr.r) {
              this.hitWorldEvent(ev, pr.dmg, pr.crit, pr.color);
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }
      if (pr.life <= 0) this.projectiles.splice(i, 1);
    }
  }

  private getOrCreateEventRuntime(ev: WorldEventState): WorldEventRuntime {
    let rt = this.eventRuntime.get(ev.id);
    if (!rt) {
      rt = {
        id: ev.id,
        x: ev.x,
        homeX: ev.x,
        facing: this.px >= ev.x ? 1 : -1,
        walkPhase: 0,
        hitRecoil: 0,
        hitFlash: 0,
        attackAnim: 0,
        skillAnim: 0,
        skillMax: 0.9,
        skillKind: 'none',
        skillLabel: '',
        skillLabelTimer: 0,
        atkCd: 1.2,
        specialCd: ev.kind === 'world_boss' ? 2.6 : 3.2,
        obsCd: 6.5,
        obsFlash: 0,
        dashVx: 0,
        dashTimer: 0,
        aggro: false,
        enraged: ev.maxHp > 0 && ev.hp < ev.maxHp * 0.5,
        announcedEnrage: ev.maxHp > 0 && ev.hp < ev.maxHp * 0.5,
        pendingSkill: null,
      };
      this.eventRuntime.set(ev.id, rt);
    }
    return rt;
  }

  private getWorldEventX(ev: WorldEventState): number {
    const rt = this.eventRuntime.get(ev.id);
    return rt ? rt.x : ev.x;
  }

  private updateWorldEvents(dt: number) {
    const z = this.currentZone;
    const activeIds = new Set<string>();
    for (const ev of this.worldEvents) {
      if (!ev.active || ev.kind === 'excursion' || ev.zoneId !== z.id) continue;
      activeIds.add(ev.id);
      const rt = this.getOrCreateEventRuntime(ev);

      // Decay animation & flash timers
      if (rt.hitRecoil > 0) rt.hitRecoil = Math.max(0, rt.hitRecoil - dt * 5.2);
      if (rt.hitFlash > 0) rt.hitFlash = Math.max(0, rt.hitFlash - dt);
      if (rt.attackAnim > 0) rt.attackAnim = Math.max(0, rt.attackAnim - dt);
      if (rt.skillAnim > 0) rt.skillAnim = Math.max(0, rt.skillAnim - dt);
      if (rt.skillLabelTimer > 0) rt.skillLabelTimer = Math.max(0, rt.skillLabelTimer - dt);
      if (rt.obsCd > 0) rt.obsCd = Math.max(0, rt.obsCd - dt);
      if (rt.obsFlash > 0) rt.obsFlash = Math.max(0, rt.obsFlash - dt);

      const isWorldBoss = ev.kind === 'world_boss';
      rt.enraged = ev.maxHp > 0 && ev.hp < ev.maxHp * 0.5;
      if (rt.enraged && !rt.announcedEnrage) {
        rt.announcedEnrage = true;
        this.triggerShake(0.42, 10);
        retroAudio.haki();
        this.addText('¡MODO FURIA!', rt.x, z.groundY - 190, '#ef4444', true);
        this.spawnRichBurst(rt.x, z.groundY - 70, '#ef4444', ev.accent, 28, 280);
        this.showBanner(`¡${ev.title} entró en FURIA! Sus ataques son más rápidos y letales.`, 4.2);
      }

      // Active dash movement
      if (rt.dashTimer > 0) {
        rt.dashTimer = Math.max(0, rt.dashTimer - dt);
        rt.x = Math.max(z.startX + 100, Math.min(z.endX - 100, rt.x + rt.dashVx * dt));
        rt.walkPhase += dt * 15;
        if (Math.random() < 0.55) {
          this.afterimages.push({ x: rt.x, y: z.groundY, life: 0.28 });
        }
        if (Math.abs(this.px - rt.x) < 76 && Math.abs(this.py - z.groundY) < 90 && rt.dashTimer > 0.1) {
          const dashAtk = Math.round((isWorldBoss ? 68 + ev.level * 5.2 : 44 + ev.level * 3.8) * (rt.enraged ? 1.28 : 1));
          this.damagePlayer(dashAtk, ev.title, 'other', true);
          rt.dashTimer = 0.05;
        }
        continue;
      }

      // Execute telegraphed pending special attack
      if (rt.pendingSkill) {
        rt.pendingSkill.timer -= dt;
        if (rt.pendingSkill.timer <= 0) {
          const sk = rt.pendingSkill.kind;
          rt.pendingSkill = null;
          this.executeEventSkill(ev, rt, sk);
        }
        continue;
      }

      const dx = this.px - rt.x;
      const dist = Math.abs(dx);
      if (dist < 580) rt.aggro = true;
      else if (dist > 820) rt.aggro = false;

      if (!rt.aggro) {
        // Gentle living patrol around spawn point so boss never feels frozen
        const patrolTarget = rt.homeX + Math.sin(this.time * 0.6 + ev.level) * 140;
        const pd = patrolTarget - rt.x;
        if (Math.abs(pd) > 8) {
          rt.facing = pd >= 0 ? 1 : -1;
          rt.x = Math.max(z.startX + 120, Math.min(z.endX - 120, rt.x + rt.facing * 42 * dt));
          rt.walkPhase += dt * 4.5;
        }
        continue;
      }

      // Aggressive chase + melee + special skills
      rt.facing = dx >= 0 ? 1 : -1;
      const baseSpeed = isWorldBoss ? 128 : 108;
      const speed = baseSpeed * (rt.enraged ? 1.28 : 1);
      if (dist > 78) {
        rt.x = Math.max(z.startX + 100, Math.min(z.endX - 100, rt.x + rt.facing * speed * dt));
        rt.walkPhase += dt * (rt.enraged ? 10.5 : 8);
      }

      // Close-range heavy melee attack
      rt.atkCd -= dt;
      if (dist <= 112 && rt.atkCd <= 0) {
        rt.atkCd = rt.enraged ? (isWorldBoss ? 0.95 : 1.15) : isWorldBoss ? 1.32 : 1.5;
        rt.attackAnim = 0.45;
        const atkDmg = Math.round(
          (isWorldBoss ? 52 + ev.level * 4.8 : 36 + ev.level * 3.6) * (rt.enraged ? 1.3 : 1)
        );
        this.spawnBurst(rt.x + rt.facing * 52, z.groundY - 46, ev.accent, 10, 175);
        this.triggerShake(0.16, isWorldBoss ? 6 : 4);
        this.damagePlayer(atkDmg, ev.title, 'cut', true);
      }

      // Special boss skill cycle (telegraphed windup -> dramatic attack!)
      rt.specialCd -= dt;
      if (rt.specialCd <= 0 && dist < 640) {
        rt.specialCd = rt.enraged ? (isWorldBoss ? 2.5 : 3.0) : isWorldBoss ? 3.5 : 4.2;
        const { kind, label, windup } = this.pickEventSkill(ev);
        rt.skillKind = kind;
        rt.skillLabel = label;
        rt.skillLabelTimer = 1.7;
        rt.skillMax = 1.05;
        rt.skillAnim = 1.05;
        rt.pendingSkill = { kind, timer: windup };
        this.addText(`¡${label}!`, rt.x, z.groundY - (isWorldBoss ? 195 : 165), ev.accent, true);
        this.spawnBurst(rt.x, z.groundY - 72, ev.accent, 14, 150);
      }
    }

    // Cleanup runtime entries for defeated/expired events
    for (const id of this.eventRuntime.keys()) {
      if (!activeIds.has(id)) this.eventRuntime.delete(id);
    }
  }

  private pickEventSkill(ev: WorldEventState): { kind: EventSkillKind; label: string; windup: number } {
    const t = ev.title.toLowerCase();
    const r = Math.random();
    if (t.includes('tormenta')) {
      if (r < 0.34) return { kind: 'storm_raigo', label: 'Juicio del Trueno', windup: 0.36 };
      if (r < 0.68) return { kind: 'haki_conq', label: 'Haki del Rey', windup: 0.32 };
      return { kind: 'storm_dash', label: 'Embestida Tempestuosa', windup: 0.3 };
    }
    if (t.includes('kraken')) {
      if (r < 0.36) return { kind: 'kraken_wave', label: 'Maremoto Abisal', windup: 0.32 };
      if (r < 0.7) return { kind: 'kraken_slam', label: 'Azote de Tentáculo', windup: 0.38 };
      return { kind: 'haki_conq', label: 'Haki del Abismo', windup: 0.35 };
    }
    if (t.includes('xebec') || t.includes('fantasma')) {
      if (r < 0.38) return { kind: 'ghost_slash', label: 'Corte Espectral', windup: 0.3 };
      if (r < 0.72) return { kind: 'ghost_tp', label: 'Paso Fantasma', windup: 0.25 };
      return { kind: 'haki_conq', label: 'Haki del Conquistador', windup: 0.35 };
    }
    if (t.includes('fénix') || t.includes('fenix')) {
      if (r < 0.42) return { kind: 'phoenix_meteor', label: 'Lluvia del Fénix', windup: 0.36 };
      if (r < 0.78) return { kind: 'phoenix_wave', label: 'Ola Carmesí', windup: 0.3 };
      return { kind: 'slam', label: 'Estallido Solar', windup: 0.35 };
    }
    if (t.includes('poneglyph')) {
      if (r < 0.42) return { kind: 'poneglyph_rune', label: 'Juicio Ancestral', windup: 0.36 };
      if (r < 0.78) return { kind: 'poneglyph_wave', label: 'Rayo Poneglyph', windup: 0.3 };
      return { kind: 'slam', label: 'Pulso Rúnico', windup: 0.35 };
    }
    if (t.includes('almirante')) {
      if (r < 0.38) return { kind: 'admiral_magma', label: 'Puño de Magma', windup: 0.32 };
      if (r < 0.74) return { kind: 'admiral_meteor', label: 'Lluvia de Meteoros', windup: 0.36 };
      return { kind: 'haki_conq', label: 'Justicia Absoluta', windup: 0.34 };
    }
    return r < 0.5
      ? { kind: 'slam', label: 'Golpe Sísmico', windup: 0.35 }
      : { kind: 'haki_conq', label: 'Haki del Rey', windup: 0.35 };
  }

  private executeEventSkill(ev: WorldEventState, rt: WorldEventRuntime, sk: EventSkillKind) {
    const z = this.currentZone;
    const isWorldBoss = ev.kind === 'world_boss';
    const baseAtk = Math.round(
      (isWorldBoss ? 58 + ev.level * 5.2 : 40 + ev.level * 3.9) * (rt.enraged ? 1.32 : 1)
    );
    const dist = Math.abs(this.px - rt.x);

    if (sk === 'haki_conq') {
      this.triggerShake(0.38, isWorldBoss ? 11 : 8);
      retroAudio.haki();
      this.spawnRichBurst(rt.x, z.groundY - 56, '#dc2626', ev.accent, 30, 290);
      if (dist < (isWorldBoss ? 255 : 210)) {
        this.damagePlayer(Math.round(baseAtk * 1.15), ev.title, 'other', true);
      }
      return;
    }

    if (sk === 'storm_raigo' || sk === 'poneglyph_rune') {
      const count = rt.enraged ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const tx = i === 0 ? this.px : this.px + (Math.random() - 0.5) * 320;
        this.hazards.push({
          kind: 'raigo_warn',
          x: Math.max(z.startX + 120, Math.min(z.endX - 120, tx)),
          y: z.groundY,
          r: isWorldBoss ? 112 : 95,
          life: 1.25 + i * 0.25,
          maxLife: 1.25 + i * 0.25,
          dmg: Math.round(baseAtk * 1.35),
          tick: 99,
          source: ev.title,
        });
      }
      this.triggerShake(0.26, 7);
      return;
    }

    if (sk === 'storm_dash') {
      rt.facing = this.px >= rt.x ? 1 : -1;
      rt.dashVx = rt.facing * (rt.enraged ? 590 : 470);
      rt.dashTimer = 0.52;
      this.spawnBurst(rt.x, z.groundY - 40, ev.accent, 18, 220);
      retroAudio.boom();
      return;
    }

    if (sk === 'kraken_wave') {
      const waves = rt.enraged ? 2 : 1;
      for (let i = 0; i < waves; i++) {
        const dir = i === 0 ? rt.facing : -rt.facing;
        this.projectiles.push({
          x: rt.x + dir * 44,
          y: z.groundY - 26,
          vx: dir * (rt.enraged ? 490 : 410),
          vy: 0,
          r: 22,
          color: '#0284c7',
          dmg: Math.round(baseAtk * 1.2),
          crit: true,
          isAoe: false,
          isFreeze: false,
          isCannon: false,
          life: 1.8,
          fromEnemy: true,
          enemySource: ev.title,
          isBossProj: true,
          kind: 'sand_wave',
        });
      }
      this.spawnRichBurst(rt.x + rt.facing * 36, z.groundY - 26, '#38bdf8', '#e0f2fe', 20, 220);
      retroAudio.boom();
      return;
    }

    if (sk === 'kraken_slam' || sk === 'slam') {
      this.triggerShake(0.32, 9);
      retroAudio.boom();
      this.spawnRichBurst(rt.x + rt.facing * 30, z.groundY - 20, ev.color, ev.accent, 26, 260);
      if (dist < (isWorldBoss ? 225 : 185)) {
        this.damagePlayer(Math.round(baseAtk * 1.32), ev.title, 'other', true);
      }
      return;
    }

    if (sk === 'ghost_slash' || sk === 'poneglyph_wave') {
      const color = sk === 'ghost_slash' ? '#a855f7' : '#38bdf8';
      const spread = rt.enraged ? [-20, 0, 20] : [-12, 12];
      for (const vy of spread) {
        this.projectiles.push({
          x: rt.x + rt.facing * 42,
          y: z.groundY - 34,
          vx: rt.facing * (rt.enraged ? 480 : 410),
          vy,
          r: 16,
          color,
          dmg: Math.round(baseAtk * 1.05),
          crit: true,
          isAoe: false,
          isFreeze: false,
          isCannon: false,
          life: 1.4,
          fromEnemy: true,
          enemySource: ev.title,
          isBossProj: true,
          kind: 'slash_wave',
        });
      }
      this.spawnBurst(rt.x + rt.facing * 34, z.groundY - 40, color, 16, 190);
      return;
    }

    if (sk === 'ghost_tp') {
      this.afterimages.push({ x: rt.x, y: z.groundY, life: 0.48 });
      const behind = this.px - (this.facing || 1) * 90;
      rt.x = Math.max(z.startX + 100, Math.min(z.endX - 100, behind));
      rt.facing = this.px >= rt.x ? 1 : -1;
      rt.attackAnim = 0.45;
      this.spawnRichBurst(rt.x, z.groundY - 56, '#7c3aed', '#f472b6', 22, 230);
      this.triggerShake(0.24, 7);
      if (Math.abs(this.px - rt.x) < 150) {
        this.damagePlayer(Math.round(baseAtk * 1.25), ev.title, 'cut', true);
      }
      return;
    }

    if (sk === 'phoenix_meteor' || sk === 'admiral_meteor') {
      const count = rt.enraged ? 6 : 4;
      for (let m = 0; m < count; m++) {
        const mx = Math.max(z.startX + 140, Math.min(z.endX - 140, this.px + (Math.random() - 0.5) * 480));
        this.hazards.push({
          kind: 'meteor_warn',
          x: mx,
          y: z.groundY,
          r: 72,
          life: 1.05 + m * 0.2,
          maxLife: 1.05 + m * 0.2,
          dmg: Math.round(baseAtk * 1.25),
          tick: 99,
          source: ev.title,
        });
      }
      this.triggerShake(0.28, 7);
      return;
    }

    if (sk === 'phoenix_wave' || sk === 'admiral_magma') {
      this.projectiles.push({
        x: rt.x + rt.facing * 42,
        y: z.groundY - 34,
        vx: rt.facing * (rt.enraged ? 460 : 390),
        vy: 0,
        r: 24,
        color: sk === 'phoenix_wave' ? '#ea580c' : '#dc2626',
        dmg: Math.round(baseAtk * 1.28),
        crit: true,
        isAoe: true,
        isFreeze: false,
        isCannon: false,
        life: 1.5,
        fromEnemy: true,
        enemySource: ev.title,
        isBossProj: true,
        kind: 'magma_fist',
      });
      this.hazards.push({
        kind: 'lava',
        x: this.px,
        y: z.groundY,
        r: 86,
        life: 4.5,
        maxLife: 4.5,
        dmg: Math.round(baseAtk * 0.42),
        tick: 0.45,
        source: ev.title,
      });
      retroAudio.boom();
      this.triggerShake(0.25, 7);
    }
  }

  private hitWorldEvent(ev: WorldEventState, rawDmg: number, crit: boolean, color: string) {
    const rt = this.getOrCreateEventRuntime(ev);
    const isWorldBoss = ev.kind === 'world_boss';

    // World Bosses can occasionally weave Observation Haki dodge if player isn't using Armadura!
    if (isWorldBoss && !this.armaduraActive && rt.obsCd <= 0 && Math.random() < 0.2) {
      rt.obsCd = 7.5;
      rt.obsFlash = 0.48;
      this.afterimages.push({ x: rt.x, y: this.currentZone.groundY, life: 0.4 });
      this.addText('¡ESQUIVÓ (Haki)!', rt.x, this.currentZone.groundY - 155, '#38bdf8', true);
      retroAudio.haki();
      return;
    }

    rt.aggro = true;
    rt.hitFlash = 0.16;
    rt.hitRecoil = 1.0;
    const cappedRaw = Math.max(10, Math.min(2500, Math.round(rawDmg)));
    const resistMult = isWorldBoss ? 0.65 : 0.8;
    const shownDmg = Math.max(1, Math.min(isWorldBoss ? 1600 : 1800, Math.round(cappedRaw * resistMult)));
    this.eventHitFlash.set(ev.id, this.time + 0.16);
    this.addText(
      crit ? `¡${shownDmg}!` : `${shownDmg}`,
      rt.x + (Math.random() - 0.5) * 34,
      this.currentZone.groundY - (isWorldBoss ? 148 : 128),
      crit ? '#fde047' : color,
      crit
    );
    this.spawnBurst(rt.x, this.currentZone.groundY - 62, color, 8, 165);
    // Server enforces the same resistance multiplier on rawDmg
    this.cb.onHitWorldEvent?.(ev.id, cappedRaw);
    retroAudio.hit(crit);
  }

  private hitArea(cx: number, cy: number, radius: number, dmg: number, crit: boolean, color: string, freeze: boolean, knockback: boolean, skillId?: string) {
    let hitAny = false;
    for (const en of this.enemies) {
      if (!en.alive) continue;
      if (Math.hypot(en.x - cx, en.y - 24 - cy) <= radius) {
        this.damageEnemy(en, dmg, crit, color, freeze, knockback, false, skillId);
        hitAny = true;
      }
    }
    if (!this.currentZone.isSafeZone) {
      if (
        this.seaKing.active &&
        this.seaKing.zoneId === this.currentZone.id &&
        Math.hypot(this.seaKing.x - cx, this.currentZone.groundY - 58 - cy) <= radius + 82
      ) {
        this.damageSeaKing(dmg, crit, color, false);
        hitAny = true;
      }
      if (
        this.kraken.active &&
        this.kraken.zoneId === this.currentZone.id &&
        Math.hypot(this.kraken.x - cx, SEA_Y - 125 - cy) <= radius + 140
      ) {
        this.damageKraken(dmg, crit, color, false);
        hitAny = true;
      }
      if (this.currentZone.isSeaZone) {
        for (const b of this.boats) {
          if (b.hp > 0 && Math.hypot(b.x - cx, SEA_Y - 18 - cy) <= radius + 76) {
            this.damageBoat(b, dmg, crit, color);
            hitAny = true;
          }
        }
      }
      for (const ev of this.worldEvents) {
        if (!ev.active || ev.kind === 'excursion' || ev.zoneId !== this.currentZone.id) continue;
        const ex = this.getWorldEventX(ev);
        if (Math.hypot(ex - cx, this.currentZone.groundY - 58 - cy) <= radius + 54) {
          this.hitWorldEvent(ev, dmg, crit, color);
          hitAny = true;
        }
      }
    }
    // Check PvP Duel rival AoE / melee hit (works in safe zones too!)
    if (this.duelOpponentId && this.duelHitCd <= 0) {
      const opp = this.remotePlayers.find((p) => p.id === this.duelOpponentId && p.zoneId === this.currentZone.id);
      if (opp && Math.hypot(opp.x - cx, opp.y - 24 - cy) <= radius + 28) {
        this.duelHitCd = 0.25;
        const pvpDmg = Math.max(8, Math.round(dmg * 0.45));
        const label = skillId ? skillId.replace(/^df_/, '').toUpperCase() : undefined;
        this.cb.onDuelHit?.(pvpDmg, label);
        this.spawnBurst(opp.x, opp.y - 26, color, 12, 160);
        this.addText(crit ? `${pvpDmg}!` : `${pvpDmg}`, opp.x, opp.y - 68, crit ? '#facc15' : '#fb923c', crit);
        hitAny = true;
      }
    }
    if (hitAny) {
      retroAudio.hit(crit);
      const nextFury = Math.min(100, this.player.fury + 11);
      if (nextFury !== this.player.fury) {
        this.cb.onHpMpWillFury({ hp: this.player.hp, mp: this.player.mp, will: this.player.will, fury: nextFury });
      }
    }
  }

  private damageEnemy(en: EnemyInst, rawDmg: number, crit: boolean, color: string, freeze: boolean, knockback = true, unblockable = false, skillId?: string) {
    if (!en.alive || (en.dyingTimer && en.dyingTimer > 0)) return;
    const def = ENEMIES[en.defId];
    const isAwk = this.isFruitAwakened();
    const fid = this.player.devilFruit;
    if (!unblockable && def.hasObservation && en.obsCd <= 0 && !this.armaduraActive && Math.random() < 0.28) {
      en.obsCd = 4.5;
      en.obsFlash = 0.45;
      this.afterimages.push({ x: en.x, y: en.y, life: 0.4 });
      this.addText('Esquiva (Observación)', en.x, en.y - def.height - 16, '#38bdf8', false);
      return;
    }
    const isGrandLineLogia = Boolean(BOSS_DROP_TABLES[def.id]);
    if (!unblockable && def.isLogia && !this.armaduraActive && (isGrandLineLogia || !fid)) {
      en.logiaFlash = 0.38;
      this.spawnBurst(en.x, en.y - 26, def.accent, 8, 120);
      this.addText('Inmune (Usa Haki H)', en.x, en.y - def.height - 16, '#c084fc', false);
      return;
    }
    // Fair Boss Dodge dash (evades occasional hits with afterimage)
    if (
      !unblockable &&
      def.isBoss &&
      !(en.frozen > 0) &&
      !(en.guardTimer && en.guardTimer > 0) &&
      (!en.dodgeCd || en.dodgeCd <= 0) &&
      Math.random() < (en.phase2 ? 0.22 : 0.14)
    ) {
      en.dodgeCd = en.phase2 ? 6.0 : 8.5;
      en.obsFlash = 0.32;
      this.afterimages.push({ x: en.x, y: en.y, life: 0.42 });
      const dashDir = en.x >= this.px ? 1 : -1;
      const z = this.currentZone;
      en.x = Math.max(z.startX + 45, Math.min(z.endX - 45, en.x + dashDir * 68));
      this.spawnBurst(en.x, en.y - 26, '#e2e8f0', 10, 140);
      this.addText('¡ESQUIVA!', en.x, en.y - def.height - 18, '#7dd3fc', true);
      return;
    }
    const hakiDef = this.armaduraActive ? getArmaduraProgress(this.player.armaduraXp).stageDef : null;
    const effBaseDef =
      en.defZeroTimer && en.defZeroTimer > 0
        ? 0
        : en.armorBreakTimer && en.armorBreakTimer > 0
          ? def.def * 0.55
          : def.def;
    const effDef = hakiDef ? effBaseDef * (1 - hakiDef.defPen) : effBaseDef;
    let finalDmg = unblockable ? Math.max(10, Math.round(rawDmg)) : Math.max(5, Math.round(rawDmg - effDef * 0.45));
    // Boss Guard / Block stance: Haki de Armadura guard break scales from 1.35x (Stage I) to 2.6x (Stage V)!
    let blockedHit = false;
    if (def.isBoss && en.guardTimer && en.guardTimer > 0) {
      blockedHit = true;
      const gbMult = unblockable ? 2.4 : hakiDef ? hakiDef.guardBreakMult : 1.0;
      const guardBreakDmg = Math.round(finalDmg * gbMult);
      en.guardHp = (en.guardHp || 0) - guardBreakDmg;
      finalDmg = Math.max(5, Math.round(finalDmg * (hakiDef ? Math.min(0.62, 0.44 + hakiDef.stage * 0.04) : 0.38)));
      this.spawnBurst(en.x + en.facing * 12, en.y - 28, '#38bdf8', 10, 160);
      if (en.guardHp <= 0) {
        en.guardTimer = 0;
        en.guardHp = 0;
        en.frozen = Math.max(en.frozen, 1.3);
        en.armorBreakTimer = Math.max(en.armorBreakTimer || 0, 4.0);
        this.triggerShake(0.28, 8);
        this.spawnBurst(en.x, en.y - 28, '#fde047', 22, 230);
        this.addText('¡GUARDIA ROTA!', en.x, en.y - def.height - 32, '#fde047', true);
        if (this.armaduraActive && this.player.hakiUnlocked) this.cb.onGainArmaduraXp?.(45);
        finalDmg = Math.round(finalDmg * 1.65);
      } else {
        this.addText('¡BLOQUEO!', en.x, en.y - def.height - 28, '#7dd3fc', false);
      }
    }
    // Vulnerability debuff (Ope / Gomu) amplifies incoming damage!
    if (en.vulnTimer && en.vulnTimer > 0) {
      finalDmg = Math.round(finalDmg * (en.vulnMult || 1.2));
    }
    // Non-blocking Combat Power scaling + 8-level island lock (-70% dmg)
    const enZone = this.currentZone;
    const isUnderleveled = Boolean(enZone && enZone.minLevel - this.player.level >= 8);
    if (isUnderleveled) {
      finalDmg = Math.max(1, Math.round(finalDmg * 0.30));
      this.addText('Nivel Insuficiente', en.x, en.y - def.height - 34, '#f87171', false);
    } else if (enZone && enZone.minPower > 0) {
      const pwr = computePower(this.player);
      if (pwr < enZone.minPower) {
        const ratio = Math.max(0.12, pwr / enZone.minPower);
        finalDmg = Math.max(1, Math.round(finalDmg * ratio));
        if (ratio < 0.85) {
          this.addText('Poder Bajo', en.x, en.y - def.height - 26, '#fb923c', false);
        }
      }
    }
    en.hp = Math.max(0, en.hp - finalDmg);
    en.hitFlash = blockedHit ? 0.08 : 0.16;
    en.hitRecoil = blockedHit ? 0.35 : 1.0;
    // Phase 2 Fury trigger below 50% HP on Island Bosses!
    if (def.isBoss && !en.phase2 && en.hp > 0 && en.hp <= en.maxHp * 0.5) {
      en.phase2 = true;
      en.guardTimer = 0;
      en.specialCd = Math.min(en.specialCd, 0.9);
      this.triggerShake(0.38, 10);
      this.spawnBurst(en.x, en.y - 30, '#ef4444', 28, 250);
      this.spawnBurst(en.x, en.y - 30, '#fde047', 16, 200);
      retroAudio.haki();
      this.addText('¡FASE 2 · FURIA!', en.x, en.y - def.height - 40, '#ef4444', true);
      this.showBanner(`¡${def.name} entra en FASE 2 · FURIA!`, 3.4);
    }
    if (freeze) {
      const fDur = isAwk && fid === 'hie' ? 4.0 : 2.2;
      en.frozen = fDur;
      if (isAwk && fid === 'hie') en.defZeroTimer = 4.0;
    }
    if (isAwk && fid === 'goro') {
      en.frozen = Math.max(en.frozen, 1.5);
      en.shockTimer = 1.5;
    }
    if (isAwk && fid === 'mera') {
      en.burnTimer = 4.5;
      en.burnDmg = Math.max(18, Math.round(finalDmg * 0.18));
      en.burnColor = '#38bdf8';
      en.burnLabel = 'Sol Azul';
    }
    // Signature Devil Fruit Debuffs applied when casting fruit skills (df_*)
    if (fid && skillId?.startsWith('df_')) {
      const db = DEVIL_FRUITS[fid].debuff;
      if (db) {
        if (db.kind === 'quemadura') {
          en.burnTimer = Math.max(en.burnTimer || 0, db.duration);
          en.burnDmg = Math.max(en.burnDmg || 0, Math.round(finalDmg * (fid === 'magu' ? 0.18 : 0.14)));
          en.burnColor = db.color;
          en.burnLabel = db.name;
        } else if (db.kind === 'congelado') {
          en.frozen = Math.max(en.frozen, db.duration);
        } else if (db.kind === 'electrocutado') {
          en.shockTimer = Math.max(en.shockTimer || 0, db.duration);
          en.frozen = Math.max(en.frozen, db.duration * 0.85);
          this.spawnBurst(en.x, en.y - 26, '#fde047', 6, 150);
        } else if (db.kind === 'desgarre') {
          en.bleedTimer = Math.max(en.bleedTimer || 0, db.duration);
          en.bleedDmg = Math.max(en.bleedDmg || 0, Math.round(finalDmg * 0.13));
        } else if (db.kind === 'vulnerable') {
          en.vulnTimer = Math.max(en.vulnTimer || 0, db.duration);
          en.vulnMult = fid === 'ope' ? 1.25 : 1.15;
        } else if (db.kind === 'ceguera') {
          en.blindTimer = Math.max(en.blindTimer || 0, db.duration);
        } else if (db.kind === 'fractura') {
          en.armorBreakTimer = Math.max(en.armorBreakTimer || 0, db.duration);
        }
      }
    }
    if (this.player.equipment.arma?.poison) {
      en.poisonTimer = 4.0;
      en.poisonDmg = Math.max(12, Math.round(finalDmg * 0.15));
    }
    if (knockback && !def.isBoss) en.x += this.facing * 20;
    // Award Skill Mastery XP (+10 normal, x2 = +20 on Boss!)
    if (skillId) {
      this.cb.onGainSkillMastery?.(skillId, def.isBoss ? 20 : 10);
    }
    // Award Armament Haki Mastery XP while Armadura Haki is active!
    if (this.armaduraActive && this.player.hakiUnlocked) {
      let hakiXp = skillId ? 12 : crit ? 10 : 6;
      if (def.isLogia) hakiXp += 6;
      this.cb.onGainArmaduraXp?.(hakiXp);
    }
    // 40ms Hit-stop on critical hits!
    if (crit) this.hitStopTimer = 0.04;
    this.spawnBurst(en.x, en.y - 24, freeze ? '#67e8f9' : color, 8, 120);
    this.addText(crit ? `${finalDmg}!` : `${finalDmg}`, en.x, en.y - def.height - 8, freeze ? '#67e8f9' : crit ? '#facc15' : '#ffffff', crit);
    if (en.hp <= 0) {
      if (def.isBoss) {
        // Trigger dramatic 1.45s Boss Death Animation before spawning loot & banner!
        en.hp = 0;
        en.dyingTimer = 1.45;
        en.dyingMax = 1.45;
        en.deathSmokeCd = 0.05;
        en.guardTimer = 0;
        en.skillAnim = 0;
        this.hitStopTimer = 0.085;
        this.triggerShake(0.45, 11);
        this.spawnBurst(en.x, en.y - 30, '#fef08a', 24, 240);
        this.addText('¡DERROTADO!', en.x, en.y - def.height - 36, '#fde047', true);
        if (this.discTargetId === en.id) this.discTargetId = null;
        return;
      }
      en.alive = false;
      this.finalizeEnemyDeath(en);
    }
  }

  private trySpawnQuestItemDrop(defId: string, x: number, y: number) {
    const activeId = this.player.activeQuestId;
    if (!activeId) return;
    const qDef = QUESTS.find((q) => q.id === activeId);
    if (!qDef || qDef.type !== 'buscar' || qDef.targetId !== defId) return;
    const qState = this.player.questStates[qDef.id];
    if (qState?.done || qState?.claimed) return;
    const pendingOnGround = this.drops.filter((d) => d.kind === 'quest' && d.questId === qDef.id).length;
    if ((qState?.progress || 0) + pendingOnGround >= qDef.required) return;
    const chance = qDef.dropChance ?? 0.55;
    if (Math.random() > chance) return;
    const label = qDef.questItemName || 'Objeto de misión';
    this.drops.push({
      id: `q_${Date.now()}_${Math.random()}`,
      x: x + (Math.random() * 28 - 14),
      y: y - 16,
      vy: -250,
      kind: 'quest',
      questId: qDef.id,
      questItemName: label,
      questItemIcon: qDef.questItemIcon || '✦',
      color: '#34d399',
      life: 40,
    });
    this.spawnBurst(x, y - 18, '#34d399', 14, 150);
    this.addText(`¡${label}!`, x, y - 48, '#6ee7b7', true);
    retroAudio.coin();
  }

  private finalizeEnemyDeath(en: EnemyInst) {
    const def = ENEMIES[en.defId];
    const dropTable = en.isRaidEnemy ? undefined : BOSS_DROP_TABLES[def.id];
    en.respawn = en.isRaidEnemy ? 99999 : dropTable ? 60 : def.isBoss ? 24 : 9;
    this.spawnBurst(en.x, en.y - 26, def.accent, 22, 200);
    this.trySpawnQuestItemDrop(def.id, en.x, en.y);

    if (en.isRaidEnemy) {
      // Exclusive Raid Collectible Materials + balanced gear (up to Legendario — Mítico is ONLY via Blacksmith!)
      const isRB = Boolean(en.isRaidBoss);
      if (isRB || Math.random() < 0.78) {
        this.drops.push({
          id: `rel_${Date.now()}_${Math.random()}`,
          x: en.x - 18,
          y: en.y - 12,
          vy: -210,
          kind: 'item',
          templateId: 'esencia_llamas',
          qty: isRB ? 2 : 1,
          visual: isRB ? 'chest' : 'bag',
          color: RARITY_COLORS.epico,
          life: 45,
        });
      }
      if (isRB || Math.random() < 0.48) {
        this.drops.push({
          id: `rng_${Date.now()}_${Math.random()}`,
          x: en.x + 14,
          y: en.y - 12,
          vy: -225,
          kind: 'item',
          templateId: 'nucleo_guerra',
          qty: isRB ? 2 : 1,
          visual: 'bag',
          color: RARITY_COLORS.legendario,
          life: 45,
        });
      }
      if (isRB || Math.random() < 0.3) {
        this.drops.push({
          id: `rfm_${Date.now()}_${Math.random()}`,
          x: en.x,
          y: en.y - 16,
          vy: -245,
          kind: 'item',
          templateId: 'fragmento_mitico',
          qty: isRB ? 2 : 1,
          visual: 'chest',
          color: RARITY_COLORS.mitico,
          life: 50,
        });
      }
      if (isRB || Math.random() < 0.45) {
        const gearId = rollBalancedBossGearDrop(90, isRB);
        const gTpl = ITEM_TEMPLATES[gearId];
        if (gTpl) {
          this.drops.push({
            id: `rg_${Date.now()}_${Math.random()}`,
            x: en.x + 32,
            y: en.y - 12,
            vy: -230,
            kind: 'item',
            templateId: gearId,
            qty: 1,
            visual: 'chest',
            color: RARITY_COLORS[gTpl.rarity],
            life: 48,
          });
        }
      }
      this.cb.onGainReward({
        exp: isRB ? 28000 : 8500,
        berries: isRB ? 8000 : 1600,
        bounty: isRB ? 650000 : 120000,
      });
      const left = this.enemies.filter((e) => e.id !== en.id && (e.alive || (e.dyingTimer && e.dyingTimer > 0))).length;
      if (left === 0) {
        this.raid.nextWaveTimer = 2.4;
        if (this.raid.wave < this.raid.maxWaves) {
          this.showBanner(`¡Oleada ${this.raid.wave} despejada! Siguiente oleada en 2s...`, 2.2);
        }
      }
      return;
    }

    if (dropTable) {
      // Exact Boss Drop Table for Sir Crocodile, Dios Enel, Almirante Akainu, Secret Boss!
      retroAudio.levelUp();
      this.drops.push({
        id: `db_${Date.now()}_${Math.random()}`,
        x: en.x,
        y: en.y - 10,
        vy: -200,
        kind: 'berry',
        amount: dropTable.berries,
        visual: 'chest',
        color: '#fbbf24',
        life: 45,
      });
      if (dropTable.rubies) {
        this.drops.push({
          id: `dr_${Date.now()}_${Math.random()}`,
          x: en.x + 28,
          y: en.y - 10,
          vy: -230,
          kind: 'ruby',
          amount: dropTable.rubies,
          visual: 'bag',
          color: '#ef4444',
          life: 45,
        });
      }
      let spread = -45;
      dropTable.entries.forEach((entry) => {
        if (Math.random() <= entry.chance) {
          const chosenId =
            entry.altTemplateId && Math.random() < 0.5 ? entry.altTemplateId : entry.templateId;
          const tpl = ITEM_TEMPLATES[chosenId];
          if (!tpl) return;
          const isRare = entry.chance < 0.2 || chosenId === 'contrato_grumete';
          this.drops.push({
            id: `di_${Date.now()}_${Math.random()}`,
            x: en.x + spread,
            y: en.y - 10,
            vy: -210 - Math.random() * 50,
            kind: 'item',
            templateId: chosenId,
            qty: entry.qty || 1,
            visual: entry.chance < 0.3 || chosenId === 'contrato_grumete' ? 'chest' : 'bag',
            color: RARITY_COLORS[tpl.rarity],
            life: 50,
          });
          spread += 34;

          // Record in drop history
          this.cb.onDropHistory?.({
            id: `dh_${Date.now()}_${Math.random()}`,
            bossName: def.name,
            itemName: `${entry.qty && entry.qty > 1 ? `${entry.qty}x ` : ''}${tpl.name}`,
            rarity: tpl.rarity,
            chancePct: Math.round(entry.chance * 100),
            isRare,
            timeLabel: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          });

          // Golden banner for rare drops (< 20%) & Contrato de Grumete from Dios Enel!
          if (isRare) {
            this.rareBanner = {
              title: chosenId === 'contrato_grumete'
                ? '¡CONTRATO DE GRUMETE OBTENIDO!'
                : `¡DROP RARO DE ${def.name.toUpperCase()}!`,
              subtitle: `${tpl.name} (${Math.round(entry.chance * 100)}% prob.)`,
              color: RARITY_COLORS[tpl.rarity],
            };
            this.rareBannerTimer = 5.5;
          }
        }
      });
      // Extra balanced multi-class gear drop roll on major bosses!
      const bonusGearId = rollBalancedBossGearDrop(def.level, Math.random() < 0.35);
      if (ITEM_TEMPLATES[bonusGearId]) {
        const bTpl = ITEM_TEMPLATES[bonusGearId];
        this.drops.push({
          id: `dib_${Date.now()}_${Math.random()}`,
          x: en.x + spread,
          y: en.y - 12,
          vy: -230,
          kind: 'item',
          templateId: bonusGearId,
          qty: 1,
          visual: 'chest',
          color: RARITY_COLORS[bTpl.rarity],
          life: 50,
        });
        this.cb.onDropHistory?.({
          id: `dhb_${Date.now()}_${Math.random()}`,
          bossName: def.name,
          itemName: bTpl.name,
          rarity: bTpl.rarity,
          chancePct: 100,
          isRare: bTpl.rarity === 'epico' || bTpl.rarity === 'legendario',
          timeLabel: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        });
      }
      const isLowLvl = this.player.level - def.level >= 10;
      const awardedExp = isLowLvl ? Math.max(1, Math.round(dropTable.exp * 0.1)) : dropTable.exp;
      if (isLowLvl) this.addText('10% XP (Nv. bajo)', en.x, en.y - def.height - 32, '#94a3b8', false);
      if (
        this.player.disciple &&
        this.player.disciple.mode !== 'HIDE' &&
        this.player.disciple.stamina > 0
      ) {
        const mult = DISCIPLE_TIER_META[this.player.disciple.tier || 'NORMAL'].expMult;
        const sharedPot = Math.max(10, Math.round(awardedExp * 0.25 * mult));
        this.discPendingPower += sharedPot;
        this.discPendingPot += sharedPot;
      }
      if (this.armaduraActive && this.player.hakiUnlocked) {
        this.cb.onGainArmaduraXp?.(120);
      }
      this.cb.onGainReward({ exp: awardedExp, bounty: dropTable.bounty, enemyKilledId: def.id });
      this.showBanner(`¡Derrotaste a ${def.name}! +${dropTable.bounty.toLocaleString('es-ES')} Bounty · Botín de clase variado`, 4.5);
      return;
    }

    const berryAmt = def.isBoss
      ? def.berries
      : Math.max(1, Math.round(def.berries * (0.55 + Math.random() * 0.9)));
    this.drops.push({ id: `d_${Date.now()}_${Math.random()}`, x: en.x, y: en.y - 10, vy: -180, kind: 'berry', amount: berryAmt, color: '#fbbf24', life: 24 });
    if (def.rubyChance > 0 && Math.random() < def.rubyChance) {
      this.drops.push({ id: `r_${Date.now()}_${Math.random()}`, x: en.x + 18, y: en.y - 10, vy: -220, kind: 'ruby', amount: def.isBoss ? 2 : 1, color: '#ef4444', life: 24 });
    }
    if (def.isBoss || Math.random() < 0.35) {
      const dropTpl = def.isBoss
        ? Math.random() < 0.05
          ? pickRandomDevilFruitTemplate(false)
          : Math.random() < 0.78
            ? rollBalancedBossGearDrop(def.level, false)
            : 'polvo_protector'
        : 'piedra_mejora';
      const dTpl = ITEM_TEMPLATES[dropTpl];
      this.drops.push({
        id: `i_${Date.now()}_${Math.random()}`,
        x: en.x - 18,
        y: en.y - 10,
        vy: -200,
        kind: 'item',
        templateId: dropTpl,
        visual: def.isBoss ? 'chest' : 'bag',
        color: dTpl ? RARITY_COLORS[dTpl.rarity] : RARITY_COLORS.raro,
        life: 28,
      });
    }
    const isLowLvl = this.player.level - def.level >= 10;
    const awardedExp = isLowLvl ? Math.max(1, Math.round(def.exp * 0.1)) : def.exp;
    if (isLowLvl) this.addText('10% XP (Nv. bajo)', en.x, en.y - def.height - 28, '#94a3b8', false);
    // Shared Disciple XP: 25% of Captain's kill potential when NOT in HIDE and NOT hungry (x1.25 Legendary!)
    if (
      this.player.disciple &&
      this.player.disciple.mode !== 'HIDE' &&
      this.player.disciple.stamina > 0
    ) {
      const mult = DISCIPLE_TIER_META[this.player.disciple.tier || 'NORMAL'].expMult;
      const sharedPot = Math.max(10, Math.round(awardedExp * 0.25 * mult));
      this.discPendingPower += sharedPot;
      this.discPendingPot += sharedPot;
    }
    if (this.armaduraActive && this.player.hakiUnlocked) {
      this.cb.onGainArmaduraXp?.(def.isBoss ? 90 : 18);
    }
    this.cb.onGainReward({ exp: awardedExp, bounty: def.bounty, enemyKilledId: def.id });
    if (def.isBoss) this.showBanner(`¡Derrotaste a ${def.name}! Recompensa +${def.bounty.toLocaleString('es-ES')} B`);
  }

  private defeatSeaKing() {
    this.seaKing.active = false;
    this.seaKing.aggro = false;
    this.seaKing.timerSec = 300;
    retroAudio.levelUp();
    this.triggerShake(0.45, 10);
    this.spawnRichBurst(this.seaKing.x, this.currentZone.groundY - 60, '#fbbf24', '#38bdf8', 36, 320);
    const tplId = Math.random() < 0.6 ? pickRandomDevilFruitTemplate(true) : rollBalancedBossGearDrop(90, true);
    this.cb.onGainReward({ berries: 9500, exp: 3600, bounty: 35000, itemTemplateId: tplId, enemyKilledId: 'rey_marino' });
    this.showBanner('¡VENCISTE AL REY MARINO COLOSAL! +฿9,500 · Botín legendario.', 5.5);
  }

  private damagePlayer(raw: number, source: string, attackKind: 'cut' | 'ranged' | 'other' = 'other', isBoss = false) {
    if (this.currentZone.isSafeZone || this.transitioning || this.invuln > 0) return;
    // Devil Fruit passive immunities
    const df = this.player.devilFruit;
    if (df === 'bara' && attackKind === 'cut') {
      this.addText('Inmune (Bara Bara)', this.px, this.py - 60, '#60a5fa', false);
      return;
    }
    if (df === 'gomu' && attackKind === 'ranged') {
      this.addText('Rebote (Gomu Gomu)', this.px, this.py - 60, '#e9d5ff', false);
      return;
    }
    if ((df === 'mera' || df === 'hie' || df === 'goro' || df === 'magu' || df === 'suna') && !isBoss && source !== 'Rey Marino') {
      this.addText('Intangible (Logia)', this.px, this.py - 60, DEVIL_FRUITS[df].auraColor, false);
      return;
    }
    if (this.observacionCharges > 0) {
      this.observacionCharges--;
      this.afterimages.push({ x: this.px, y: this.py, life: 0.4 });
      this.addText('Esquiva (Haki)', this.px, this.py - 60, '#38bdf8', false);
      return;
    }
    const d = computeDerived(this.player);
    if (Math.random() < d.evasion) {
      this.addText('Esquiva', this.px, this.py - 56, '#93c5fd', false);
      return;
    }
    if (this.castState?.kind === 'z_ultimate') {
      // Full invulnerability during Awakened [Z] ultimate animation!
      return;
    }
    // MMORPG percentage armor mitigation (never flat-blocks enemies to 3 dmg!)
    const mit = Math.min(0.72, d.defense / (d.defense + 65 + this.player.level * 6));
    const variance = 0.9 + Math.random() * 0.22;
    let dmg = Math.max(4, Math.round(raw * (1 - mit) * variance));
    if (this.armaduraActive) {
      // Armament Haki defensive hardening scales from -5% (Stage I) to -28% (Stage V)
      const hDef = getArmaduraProgress(this.player.armaduraXp).stageDef;
      dmg = Math.max(2, Math.round(dmg * (1 - hDef.dmgReduction)));
      if (this.player.hakiUnlocked && this.armaduraDefXpCd <= 0) {
        this.armaduraDefXpCd = 0.65;
        this.cb.onGainArmaduraXp?.(8);
      }
    }
    if (this.castState) {
      // Super-armor: 35% reduced damage during normal skill Stun Mode
      dmg = Math.max(2, Math.round(dmg * 0.65));
    }
    // Underleveled (8+ levels below zone minLevel) => x2.5 enemy damage!
    const pZone = this.currentZone;
    if (pZone.minLevel - this.player.level >= 8) {
      dmg = Math.round(dmg * 2.5);
    } else if (pZone.minPower > 0) {
      const pwr = computePower(this.player);
      if (pwr < pZone.minPower) {
        const ratio = Math.max(0.12, pwr / pZone.minPower);
        dmg = Math.round(dmg * Math.min(2.2, 1 + (1 - ratio) * 1.2));
      }
    }
    this.combatRegenDelay = 4.0;
    this.invuln = 0.45;
    this.addText(`-${dmg}`, this.px, this.py - 54, '#f87171', false);
    const nhp = Math.max(0, this.player.hp - dmg);
    this.cb.onHpMpWillFury({ hp: nhp, mp: this.player.mp, will: this.player.will, fury: this.player.fury });
    if (nhp <= 0) {
      // Awakened Tori Tori [Llama Eterna]: Auto-revive with 60% HP in blue fire explosion!
      if (df === 'tori' && this.isFruitAwakened() && this.zCooldown <= 0) {
        const revHp = Math.round(d.maxHp * 0.6);
        this.zCooldown = AWAKENINGS.tori.zCooldown;
        this.zMaxCooldown = AWAKENINGS.tori.zCooldown;
        this.invuln = 2.2;
        retroAudio.haki();
        retroAudio.levelUp();
        this.spawnBurst(this.px, this.py - 32, '#22d3ee', 38, 300);
        this.spawnBurst(this.px, this.py - 32, '#fde047', 24, 240);
        this.showBanner('¡RENACIMIENTO DEL FÉNIX! Reviviste con 60% HP', 4.0);
        this.cb.onHpMpWillFury({ hp: revHp, mp: this.player.mp, will: this.player.will, fury: 0 });
        return;
      }
      const safeId =
        this.player.lastSafeZoneId && ZONE_MAP[this.player.lastSafeZoneId]?.isSafeZone
          ? this.player.lastSafeZoneId
          : getSafeZoneFor(this.currentZone.id);
      const safeName = ZONE_MAP[safeId]?.name || 'Villa Molino · Puerto';
      this.showBanner(`Caíste ante ${source}. Regresas a ${safeName} con la vida restaurada.`, 3.5);
      this.handleRespawn(safeId);
    }
  }

  private applyWaterDamage(dmg: number, isFruitUser: boolean) {
    if (this.currentZone.isSafeZone || this.transitioning) return;
    this.combatRegenDelay = 3.5;
    this.addText(
      isFruitUser ? `-${dmg} (FRUTA x4)` : `-${dmg} (AGUA)`,
      this.px,
      this.py - 56,
      isFruitUser ? '#c084fc' : '#38bdf8',
      isFruitUser
    );
    const nhp = Math.max(0, this.player.hp - dmg);
    this.cb.onHpMpWillFury({ hp: nhp, mp: this.player.mp, will: this.player.will, fury: this.player.fury });
    if (nhp <= 0) {
      const safeId =
        this.player.lastSafeZoneId && ZONE_MAP[this.player.lastSafeZoneId]?.isSafeZone
          ? this.player.lastSafeZoneId
          : getSafeZoneFor(this.currentZone.id);
      const safeName = ZONE_MAP[safeId]?.name || 'Villa Molino · Puerto';
      this.showBanner(
        isFruitUser
          ? `Te debilitaste en el mar por tu Fruta del Diablo. Regresas a ${safeName}.`
          : `Te ahogaste en el mar. Regresas a ${safeName}.`,
        3.6
      );
      this.handleRespawn(safeId);
    }
  }

  private handleRespawn(targetSafeId?: ZoneId) {
    const safeId =
      targetSafeId ||
      (this.player.lastSafeZoneId && ZONE_MAP[this.player.lastSafeZoneId]?.isSafeZone
        ? this.player.lastSafeZoneId
        : getSafeZoneFor(this.currentZone.id));
    const safeZ = ZONE_MAP[safeId] || ZONES[0];
    this.onShip = false;
    this.pilotingShip = false;
    this.onShipDeck = false;
    this.inWater = false;
    this.cb.onPlayerDied();
    this.loadZone(safeZ.id, { x: Math.round((safeZ.startX + safeZ.endX) / 2), y: safeZ.groundY }, true);
  }

  private collectDrop(dr: DropItem) {
    const idx = this.drops.indexOf(dr);
    if (idx >= 0) this.drops.splice(idx, 1);
    retroAudio.coin();
    if (dr.kind === 'berry') {
      this.addText(`+${dr.amount} B`, dr.x, dr.y - 16, '#fbbf24', false);
      this.cb.onGainReward({ berries: dr.amount || 0 });
    } else if (dr.kind === 'ruby') {
      this.addText(`+${dr.amount} Rubí`, dr.x, dr.y - 16, '#f87171', false);
      this.cb.onGainReward({ rubies: dr.amount || 0 });
    } else if (dr.kind === 'quest' && dr.questId) {
      this.addText(`+1 ${dr.questItemName || 'Objeto de misión'}`, dr.x, dr.y - 20, '#6ee7b7', true);
      this.spawnBurst(dr.x, dr.y - 6, '#34d399', 12, 110);
      this.cb.onGainReward({ questItemId: dr.questId });
    } else if (dr.templateId) {
      const it = makeItem(dr.templateId, dr.qty || 1);
      this.addText(`+${it.qty > 1 ? `${it.qty}x ` : ''}${it.name}`, dr.x, dr.y - 16, RARITY_COLORS[it.rarity], false);
      this.cb.onGainReward({ item: it });
    }
  }

  private updateDrops(dt: number) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const dr = this.drops[i];
      dr.life -= dt;
      if (dr.kind === 'quest') {
        const dx = this.px - dr.x;
        const dy = this.py - 22 - dr.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 175 && dist > 1) {
          const pull = Math.min(360, 180 + (175 - dist) * 1.4);
          dr.x += (dx / dist) * pull * dt;
          dr.y += (dy / dist) * pull * dt;
          dr.vy = 0;
        } else {
          dr.vy += 650 * dt;
          dr.y += dr.vy * dt;
        }
      } else {
        dr.vy += 650 * dt;
        dr.y += dr.vy * dt;
      }
      const gy = this.currentZone.groundY - 8;
      if (dr.y > gy) {
        dr.y = gy;
        dr.vy = 0;
      }
      const pickupRange = dr.kind === 'quest' ? 52 : 42;
      if (Math.hypot(this.px - dr.x, this.py - dr.y) < pickupRange) {
        this.collectDrop(dr);
        continue;
      }
      if (dr.life <= 0) this.drops.splice(i, 1);
    }
  }

  private triggerFlash(color: string, duration = 0.14) {
    this.flashColor = color;
    this.flashMax = duration;
    this.flashTimer = duration;
  }

  private spawnBurst(x: number, y: number, color: string, count: number, spd: number) {
    if (this.particles.length > 260) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.7) * spd;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        size: 3 + Math.random() * 5,
        color,
        shape: Math.random() < 0.45 ? 'circle' : 'spark',
        gravity: 260,
        drag: 0.96,
        rot: a,
        vRot: (Math.random() - 0.5) * 8,
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  private spawnRichBurst(x: number, y: number, color: string, secondary: string, count: number, spd: number) {
    if (this.particles.length > 320) return;
    // Shockwave ring
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 22,
      color,
      shape: 'ring',
      gravity: 0,
      drag: 1,
      life: 0.34,
      maxLife: 0.34,
    });
    const shapes: NonNullable<Particle['shape']>[] = ['star', 'spark', 'shard', 'circle', 'smoke'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.25 + Math.random() * 0.85) * spd;
      const sh = shapes[i % shapes.length];
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - (sh === 'smoke' ? 85 : 35),
        size: sh === 'smoke' ? 10 + Math.random() * 10 : sh === 'star' ? 6 + Math.random() * 6 : 4 + Math.random() * 5,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? color : secondary,
        shape: sh,
        gravity: sh === 'smoke' ? -70 : sh === 'shard' ? 420 : 120,
        drag: sh === 'spark' ? 0.92 : 0.95,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        life: sh === 'smoke' ? 0.58 : 0.48 + Math.random() * 0.25,
        maxLife: sh === 'smoke' ? 0.58 : 0.48 + Math.random() * 0.25,
      });
    }
  }

  private spawnImplode(x: number, y: number, color: string, secondary: string, count: number) {
    if (this.particles.length > 320) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 54 + Math.random() * 48;
      const px = x + Math.cos(a) * dist;
      const py = y + Math.sin(a) * dist;
      const life = 0.22 + Math.random() * 0.1;
      this.particles.push({
        x: px,
        y: py,
        vx: ((x - px) / life) * 0.9,
        vy: ((y - py) / life) * 0.9,
        size: 3.5 + Math.random() * 4,
        color: i % 2 === 0 ? color : secondary,
        shape: i % 3 === 0 ? 'star' : 'circle',
        gravity: 0,
        drag: 1,
        rot: a,
        vRot: 10,
        life,
        maxLife: life,
      });
    }
  }

  private addText(text: string, x: number, y: number, color: string, crit: boolean) {
    if (!this.settings.damageNumbers) return;
    this.texts.push({ text, x: x + (Math.random() - 0.5) * 20, y, color, crit, life: 0.9 });
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.shape === 'ring') {
        p.size += dt * 310;
      } else {
        const drag = p.drag ?? 1;
        if (drag !== 1) {
          const factor = Math.pow(drag, dt * 60);
          p.vx *= factor;
          p.vy *= factor;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.gravity ?? 320) * dt;
        if (p.vRot) p.rot = (p.rot ?? 0) + p.vRot * dt;
      }
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      this.texts[i].life -= dt;
      this.texts[i].y -= 36 * dt;
      if (this.texts[i].life <= 0) this.texts.splice(i, 1);
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
  }

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const curZ = this.currentZone;

    // Sky gradient based on current zone
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, curZ.skyTop);
    grad.addColorStop(1, curZ ? curZ.skyBottom : '#bae6fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Glowing sun / celestial orb + diagonal light shafts
    const sunX = w * 0.78 - (this.camX * 0.015) % 120;
    const sunY = h * 0.16;
    const sunG = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    sunG.addColorStop(0, 'rgba(255,250,220,0.92)');
    sunG.addColorStop(0.22, 'rgba(253,224,71,0.38)');
    sunG.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
    ctx.fill();

    // Soft distant flocks of sea birds
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.6;
    for (let b = 0; b < 5; b++) {
      const bx = ((b * 260 + this.time * 28 - this.camX * 0.08) % (w + 120) + (w + 120)) % (w + 120) - 60;
      const by = 78 + (b % 3) * 34 + Math.sin(this.time * 2 + b) * 6;
      const wing = Math.sin(this.time * 7 + b * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + wing);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 8, by + wing);
      ctx.stroke();
    }

    // Layer 1 (0.1x Parallax): Distant fluffy clouds
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.strokeStyle = 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 340 - this.camX * 0.1 + this.time * 10) % (w + 300) + (w + 300)) % (w + 300) - 150;
      const cy = 65 + (i % 3) * 44;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.arc(cx + 24, cy - 8, 30, 0, Math.PI * 2);
      ctx.arc(cx + 50, cy, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 2 (0.4x Parallax): Distant mountain silhouettes & sailing pirate ships on horizon!
    const horizonY = h - 150;
    ctx.save();
    ctx.fillStyle = curZ?.theme === 'alabasta' ? 'rgba(180,83,9,0.28)' : curZ?.theme === 'marineford' ? 'rgba(51,65,85,0.24)' : 'rgba(14,116,144,0.24)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let mx = -120; mx <= w + 180; mx += 120) {
      const worldSample = mx + this.camX * 0.4;
      const peak = 58 + Math.abs(Math.sin(worldSample * 0.0055)) * 90 + Math.abs(Math.cos(worldSample * 0.011)) * 42;
      ctx.lineTo(mx, horizonY - peak);
    }
    ctx.lineTo(w + 180, h);
    ctx.closePath();
    ctx.fill();

    // Distant silhouette pirate ships gliding at 0.4x
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    for (let s = 0; s < 3; s++) {
      const shipX = ((s * 480 + this.time * 16 - this.camX * 0.4) % (w + 260) + (w + 260)) % (w + 260) - 130;
      const shipY = horizonY - 22 + Math.sin(this.time * 2 + s) * 3;
      ctx.beginPath();
      ctx.moveTo(shipX - 18, shipY);
      ctx.lineTo(shipX + 20, shipY);
      ctx.lineTo(shipX + 12, shipY + 9);
      ctx.lineTo(shipX - 12, shipY + 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(shipX - 1, shipY - 22, 2.5, 22);
      ctx.beginPath();
      ctx.moveTo(shipX + 1, shipY - 20);
      ctx.quadraticCurveTo(shipX + 14, shipY - 11, shipX + 1, shipY - 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Center world vertically + screen shake + Gura Gura 15° World Tilt!
    const offsetY = Math.round(h - 650);
    const sx = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const sy = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    ctx.save();
    if (this.worldTiltTimer > 0) {
      const amt = Math.min(1, this.worldTiltTimer / 0.6) * (15 * Math.PI / 180);
      ctx.translate(w / 2, h / 2);
      ctx.rotate(amt * Math.sin(this.worldTiltTimer * 3.2 > 0 ? 1 : 0));
      ctx.translate(-w / 2, -h / 2);
    }
    ctx.translate(-Math.round(this.camX) + sx, offsetY + sy);

    // Soft sunbeams / god rays over sea zones for crisp maritime depth
    if (curZ?.isSeaZone) {
      ctx.save();
      for (let r = 0; r < 5; r++) {
        const rx = this.camX + w * (0.15 + r * 0.19) + Math.sin(this.time * 0.4 + r) * 28;
        const rayG = ctx.createLinearGradient(rx, -20, rx + 70, SEA_Y);
        rayG.addColorStop(0, 'rgba(254,249,195,0.12)');
        rayG.addColorStop(1, 'rgba(254,249,195,0)');
        ctx.fillStyle = rayG;
        ctx.beginPath();
        ctx.moveTo(rx - 26, -20);
        ctx.lineTo(rx + 26, -20);
        ctx.lineTo(rx + 120, SEA_Y);
        ctx.lineTo(rx + 20, SEA_Y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Multi-layered shimmering ocean (frozen glistening ice during Ice Age!)
    const seaGrad = ctx.createLinearGradient(0, SEA_Y, 0, SEA_Y + 230);
    if (this.iceAgeTimer > 0) {
      seaGrad.addColorStop(0, '#e0f2fe');
      seaGrad.addColorStop(0.35, '#7dd3fc');
      seaGrad.addColorStop(1, '#0369a1');
    } else {
      seaGrad.addColorStop(0, '#0ea5e9');
      seaGrad.addColorStop(0.24, '#0284c7');
      seaGrad.addColorStop(0.58, '#0369a1');
      seaGrad.addColorStop(1, '#082338');
    }
    ctx.fillStyle = seaGrad;
    ctx.fillRect(this.camX - 40, SEA_Y, w + 80, 230);

    // Distant darker rolling swell band behind ships
    if (this.iceAgeTimer <= 0) {
      ctx.fillStyle = 'rgba(2,132,199,0.52)';
      ctx.beginPath();
      ctx.moveTo(this.camX - 40, SEA_Y + 12);
      for (let wx = Math.floor(this.camX / 48) * 48 - 48; wx < this.camX + w + 96; wx += 48) {
        ctx.lineTo(wx, SEA_Y + 2 + Math.sin(wx * 0.025 + this.time * 2.1) * 5);
      }
      ctx.lineTo(this.camX + w + 96, SEA_Y + 230);
      ctx.lineTo(this.camX - 40, SEA_Y + 230);
      ctx.closePath();
      ctx.fill();
    }

    // Sunlit sparkling ocean crest wave
    ctx.strokeStyle = this.iceAgeTimer > 0 ? '#ffffff' : '#bae6fd';
    ctx.lineWidth = this.iceAgeTimer > 0 ? 4 : 3.2;
    ctx.beginPath();
    for (let wx = Math.floor(this.camX / 36) * 36; wx < this.camX + w + 72; wx += 36) {
      const wy = this.iceAgeTimer > 0 ? SEA_Y : SEA_Y + Math.sin(wx * 0.038 + this.time * 3.4) * 5.5;
      if (wx === Math.floor(this.camX / 36) * 36) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    // Sun-glint reflections & floating navigation buoys/barrels on sea routes
    if (curZ?.isSeaZone && this.iceAgeTimer <= 0) {
      ctx.fillStyle = 'rgba(254,249,195,0.45)';
      for (let g = 0; g < 16; g++) {
        const gx = Math.floor((this.camX - 40) / 110) * 110 + g * 110 + Math.sin(this.time * 2 + g * 1.7) * 18;
        const gy = SEA_Y + 18 + (g % 4) * 14;
        const gw = 16 + Math.sin(this.time * 5 + g * 2.3) * 8;
        ctx.fillRect(gx, gy, Math.max(4, gw), 2.5);
      }
      // Subtle floating wooden buoys & barrels for crisp sailing speed perception
      for (let bx = SEA_MUELLE_LEFT_END + 240; bx < SEA_MUELLE_RIGHT_START - 200; bx += 420) {
        if (bx < this.camX - 80 || bx > this.camX + w + 80) continue;
        const bBob = Math.sin(this.time * 3.1 + bx * 0.02) * 3.5;
        ctx.save();
        ctx.translate(bx, SEA_Y + 4 + bBob);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-10, -8, 20, 14);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-9, -6, 18, 5);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-10, -2, 20, 2);
        // Tiny red-white buoy flag pole on alternate buoys
        if (Math.floor(bx / 420) % 2 === 0) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(-1, -26, 2.5, 20);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(1, -25, 10, 6);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(1, -22, 10, 2);
        }
        ctx.restore();
      }
    }

    // Render ONLY the active zone backdrop, chests & safe-zone banner
    drawIslandBackdrop(ctx, curZ, this.camX, w, this.time, this.iceAgeTimer > 0);
    if (!curZ.isSafeZone) {
      const hasChestQuest =
        this.player.activeQuestId === 'q1_cofres' ||
        this.player.activeQuestId?.endsWith('_cofres');
      curZ.chestXs.forEach((cx, i) => {
        const cid = `${curZ.id}_chest_${i}`;
        const cdRem = this.chestRespawnTimers.get(cid) || 0;
        if (cdRem > 0) {
          // Draw opened/empty wooden chest silhouette with respawn countdown
          const ratio = Math.max(0, Math.min(1, 1 - cdRem / this.chestRespawnSec));
          ctx.save();
          ctx.globalAlpha = 0.68;
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath();
          ctx.ellipse(cx, curZ.groundY + 1, 18, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          // Open lid tilted back
          ctx.fillStyle = '#451a03';
          ctx.fillRect(cx - 18, curZ.groundY - 31, 36, 9);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(cx - 16, curZ.groundY - 29, 32, 6);
          // Hollow dark body
          ctx.fillStyle = '#291002';
          ctx.fillRect(cx - 18, curZ.groundY - 21, 36, 21);
          ctx.fillStyle = '#5c2b0e';
          ctx.fillRect(cx - 16, curZ.groundY - 14, 32, 13);
          // Muted brass bands
          ctx.fillStyle = '#a16207';
          ctx.fillRect(cx - 14, curZ.groundY - 21, 2.5, 20);
          ctx.fillRect(cx + 11.5, curZ.groundY - 21, 2.5, 20);
          ctx.globalAlpha = 1;
          // Respawn progress bar + seconds label
          const bw = 38;
          ctx.fillStyle = 'rgba(15,23,42,0.82)';
          ctx.fillRect(cx - bw / 2, curZ.groundY - 40, bw, 5);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(cx - bw / 2 + 1, curZ.groundY - 39, (bw - 2) * ratio, 3);
          ctx.font = 'bold 10.5px "Inter", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0f172a';
          ctx.fillText(`${Math.ceil(cdRem)}s`, cx + 1, curZ.groundY - 44);
          ctx.fillStyle = '#fde68a';
          ctx.fillText(`${Math.ceil(cdRem)}s`, cx, curZ.groundY - 45);
          ctx.restore();
          return;
        }
        const bob = Math.sin(this.time * 4.5 + i) * 3;
        const pulse = 0.6 + Math.sin(this.time * 5 + i) * 0.4;
        ctx.save();
        // Golden aura beacon
        const cg = ctx.createRadialGradient(cx, curZ.groundY - 14, 4, cx, curZ.groundY - 14, hasChestQuest ? 42 : 30);
        cg.addColorStop(0, `rgba(251,191,36,${hasChestQuest ? 0.55 * pulse : 0.35 * pulse})`);
        cg.addColorStop(1, 'rgba(251,191,36,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, curZ.groundY - 14, hasChestQuest ? 42 : 30, 0, Math.PI * 2);
        ctx.fill();
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(cx, curZ.groundY + 1, 20, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Chest body
        ctx.fillStyle = '#451a03';
        ctx.fillRect(cx - 19, curZ.groundY - 27, 38, 27);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(cx - 17, curZ.groundY - 24, 34, 22);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(cx - 17, curZ.groundY - 25, 34, 9);
        // Gold bands & lock
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(cx - 18, curZ.groundY - 15, 36, 4);
        ctx.fillRect(cx - 14, curZ.groundY - 25, 3, 23);
        ctx.fillRect(cx + 11, curZ.groundY - 25, 3, 23);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(cx - 4, curZ.groundY - 17, 8, 9);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 1, curZ.groundY - 13, 2, 3);
        // Floating diamond beacon above chest
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(cx, curZ.groundY - 46 + bob);
        ctx.lineTo(cx + 6, curZ.groundY - 38 + bob);
        ctx.lineTo(cx, curZ.groundY - 30 + bob);
        ctx.lineTo(cx - 6, curZ.groundY - 38 + bob);
        ctx.closePath();
        ctx.fill();
        // Crisp label
        ctx.font = 'bold 11px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText('COFRE', cx + 1, curZ.groundY - 52 + bob);
        ctx.fillStyle = '#fef08a';
        ctx.fillText('COFRE', cx, curZ.groundY - 53 + bob);
        ctx.restore();
      });

      // Active Special World Events (STRICTLY in combat zones!)
      for (const ev of this.worldEvents) {
        if (!ev.active || ev.zoneId !== curZ.id) continue;
        this.drawWorldEventEntity(ctx, ev, curZ.groundY);
      }
    }

    // Wooden Muelles (at end of land islands leading to sea, and both ends of every sea zone!)
    if (curZ.isSeaZone) {
      this.drawMuelle(ctx, 0, SEA_MUELLE_LEFT_END, SEA_Y, 'left', 'Muelle de Salida');
      this.drawMuelle(ctx, SEA_MUELLE_RIGHT_START, curZ.endX, SEA_Y, 'right', 'Muelle de Llegada');
    } else if (!curZ.isSafeZone) {
      const seaPortal = curZ.portals.find((p) => isSeaZoneId(p.targetZoneId));
      if (seaPortal) {
        this.drawMuelle(ctx, curZ.endX - 210, curZ.endX, curZ.groundY, 'right', 'MUELLE · [E] Barco');
      }
    }

    // Glowing Zone Portals at map edges
    for (const p of curZ.portals) {
      this.drawPortal(ctx, p);
    }

    // NPCs strictly only in Safe Zones
    if (curZ.isSafeZone) {
      for (const n of this.npcs) {
        if (n.x < this.camX - 100 || n.x > this.camX + w + 100) continue;
        let marker: '!' | '?' | null = null;
        if (n.role === 'misiones') {
          const states = Object.values(this.player.questStates || {});
          const hasReady = states.some((s) => s?.done && !s?.claimed);
          marker = hasReady ? '?' : this.player.activeQuestId ? '!' : null;
        } else if (n.role === 'tablon') {
          marker = this.player.dailyDone ? '?' : '!';
        } else if (n.role === 'ray' && !this.player.hakiUnlocked && this.player.level >= 25) {
          marker = '!';
        } else if (n.role === 'vegapunk' && this.player.level >= 80 && this.player.devilFruit && !this.isFruitAwakened()) {
          marker = '!';
        }
        drawNpcSprite(ctx, n, marker, this.time);
      }
    }

    // Wild Devil Fruit Tree (only if spawned in the current combat zone)
    if (this.wildFruit.active && this.wildFruit.zoneId === curZ.id) {
      drawWildFruitTree(ctx, this.wildFruit.fruitId, this.wildFruit.x, this.wildFruit.y, this.time);
    }

    // Ground hazards (Sand tornadoes, Akainu burning lava patches, Raigo & Meteor warning markers)
    for (const hz of this.hazards) {
      ctx.save();
      if (hz.kind === 'lava' || hz.kind === 'player_magma') {
        ctx.fillStyle = hz.kind === 'player_magma' ? 'rgba(249,115,22,0.72)' : 'rgba(220,38,38,0.62)';
        ctx.fillRect(hz.x - hz.r, hz.y - 10, hz.r * 2, 14);
        ctx.fillStyle = hz.kind === 'player_magma' ? '#fde047' : '#f97316';
        for (let f = -hz.r + 10; f < hz.r; f += 18) {
          ctx.beginPath();
          ctx.arc(hz.x + f, hz.y - 10 - Math.abs(Math.sin(this.time * 10 + f)) * 8, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (hz.kind === 'tornado') {
        ctx.fillStyle = 'rgba(217,119,6,0.48)';
        ctx.beginPath();
        ctx.moveTo(hz.x - 16, hz.y);
        ctx.lineTo(hz.x - 68, hz.y - 180);
        ctx.lineTo(hz.x + 68, hz.y - 180);
        ctx.lineTo(hz.x + 16, hz.y);
        ctx.closePath();
        ctx.fill();
        // Swirling pixel sand rings inside Sables tornado
        for (let b = 0; b < 6; b++) {
          const bw = 24 + b * 14;
          const by = hz.y - 20 - b * 28;
          ctx.fillStyle = b % 2 === 0 ? 'rgba(254,243,199,0.72)' : 'rgba(245,158,11,0.75)';
          ctx.fillRect(hz.x - bw / 2 + Math.sin(this.time * 14 + b) * 10, by, bw, 5);
        }
      } else if (hz.kind === 'raigo_warn') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(hz.x, hz.y - 4, hz.r, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        const dropY = hz.y - 420 * (hz.life / hz.maxLife);
        ctx.fillStyle = '#0f172a';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(hz.x, dropY, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(hz.x, dropY, 26, 0, Math.PI * 2);
        ctx.fill();
      } else if (hz.kind === 'meteor_warn') {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(hz.x, hz.y - 4, hz.r, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        const dropY = hz.y - 380 * (hz.life / hz.maxLife);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(hz.x - 10, dropY - 56, 20, 56);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(hz.x, dropY, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(hz.x, dropY, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (hz.kind === 'boss_aoe_warn') {
        const col = hz.color || '#ef4444';
        const prog = Math.max(0, Math.min(1, 1 - hz.life / Math.max(0.01, hz.maxLife)));
        const pulse = 0.65 + Math.sin(this.time * 22) * 0.35;
        // Ground danger fill growing toward outer boundary
        ctx.globalAlpha = 0.16 + prog * 0.28;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(hz.x, hz.y - 4, hz.r, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.48 + prog * 0.42;
        ctx.beginPath();
        ctx.ellipse(hz.x, hz.y - 4, hz.r * prog, 18 * prog, 0, 0, Math.PI * 2);
        ctx.fill();
        // Crisp dashed outer warning border
        ctx.globalAlpha = Math.min(1, pulse + 0.2);
        ctx.strokeStyle = prog > 0.72 ? '#fef08a' : col;
        ctx.lineWidth = prog > 0.72 ? 3.5 : 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(hz.x, hz.y - 4, hz.r, 18, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Vertical telegraph light pillar right before detonation
        if (prog > 0.55) {
          ctx.globalAlpha = (prog - 0.55) * 0.75;
          const beamW = hz.r * 0.45 * (1 - (prog - 0.55) * 0.6);
          ctx.fillStyle = col;
          ctx.fillRect(hz.x - beamW / 2, hz.y - 260, beamW, 260);
        }
        if (hz.label) {
          ctx.globalAlpha = 1;
          ctx.textAlign = 'center';
          ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#091522';
          ctx.fillText(hz.label, hz.x + 1, hz.y - 28 + 1);
          ctx.fillStyle = prog > 0.72 ? '#fef08a' : '#fca5a5';
          ctx.fillText(hz.label, hz.x, hz.y - 28);
        }
      }
      ctx.restore();
    }

    // Ope Ope ROOM cyan dome
    if (this.roomEffect) {
      const rm = this.roomEffect;
      ctx.save();
      ctx.globalAlpha = Math.min(0.32, rm.life / rm.maxLife * 0.4);
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(rm.x, rm.y, rm.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Drops (custom procedural swirl Devil Fruit icon or radiant bag/chest!)
    for (const dr of this.drops) {
      const bob = Math.sin(this.time * 6 + dr.x) * 3;
      if (dr.kind === 'quest') {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 7 + dr.x);
        ctx.save();
        // Vertical emerald-gold quest beacon
        const beamGrad = ctx.createLinearGradient(dr.x, dr.y - 76, dr.x, dr.y + 8);
        beamGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
        beamGrad.addColorStop(1, `rgba(52, 211, 153, ${0.28 + pulse * 0.22})`);
        ctx.fillStyle = beamGrad;
        ctx.fillRect(dr.x - 10, dr.y - 76, 20, 84);
        // Glowing orb + ring
        ctx.fillStyle = `rgba(16, 185, 129, ${0.32 + pulse * 0.25})`;
        ctx.beginPath();
        ctx.arc(dr.x, dr.y - 6 + bob, 16 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#064e3b';
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dr.x, dr.y - 6 + bob, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Quest item icon
        ctx.font = '14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(dr.questItemIcon || '✦', dr.x, dr.y - 5 + bob);
        // Item name badge above beacon
        if (dr.questItemName) {
          ctx.font = 'bold 10px system-ui, sans-serif';
          const tw = ctx.measureText(dr.questItemName).width;
          ctx.fillStyle = 'rgba(6, 24, 28, 0.88)';
          ctx.fillRect(dr.x - tw / 2 - 6, dr.y - 34 + bob, tw + 12, 14);
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 1;
          ctx.strokeRect(dr.x - tw / 2 - 6, dr.y - 34 + bob, tw + 12, 14);
          ctx.fillStyle = '#a7f3d0';
          ctx.fillText(dr.questItemName, dr.x, dr.y - 26.5 + bob);
        }
        ctx.restore();
      } else if (dr.templateId?.startsWith('fruta_')) {
        const fruitId = dr.templateId.replace('fruta_', '') as keyof typeof DEVIL_FRUITS;
        drawDevilFruitIcon(ctx, fruitId, dr.x, dr.y - 6 + bob, 32);
      } else if (dr.visual === 'chest' || dr.visual === 'bag') {
        drawLootDrop(ctx, dr.visual, dr.color, dr.x, dr.y, this.time);
      } else {
        ctx.fillStyle = dr.color;
        ctx.beginPath();
        ctx.arc(dr.x, dr.y + bob, dr.kind === 'item' ? 8 : 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Enemies on land zones render directly; on sea zones they render in layered order around boats & player ship!
    if (!curZ.isSeaZone) {
      for (const en of this.enemies) {
        this.drawSingleEnemy(ctx, en, w);
      }
    }

    // Enemy Pirate War Galleons, Floating Crates, Sea King & Kraken — STRICTLY in Sea Zones (mar_1..mar_6)!
    if (curZ.isSeaZone) {
      // Atmospheric sea storm overlay & slanted rain streaks
      if (this.seaStorm.active) {
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.28)';
        ctx.fillRect(this.camX - 20, 0, w + 40, h);
        ctx.strokeStyle = 'rgba(186,230,253,0.42)';
        ctx.lineWidth = 1.4;
        const rainSlant = this.seaStorm.dir * 26;
        ctx.beginPath();
        for (let i = 0; i < 64; i++) {
          const rx = this.camX + ((i * 89 + this.time * (this.seaStorm.dir * 280)) % (w + 160) + (w + 160)) % (w + 160) - 80;
          const ry = ((i * 67 + this.time * 540) % (h + 60)) - 30;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + rainSlant, ry + 34);
        }
        ctx.stroke();
        ctx.restore();
      }
      // Floating shipwreck barrels & golden chests
      for (const c of this.seaCrates) {
        if (c.x < this.camX - 100 || c.x > this.camX + w + 100) continue;
        drawSeaCrate(ctx, c.x, SEA_Y + 4, c.kind, this.time, c.bobSeed);
      }
      // Redesigned Enemy Pirate War Galleons & Ghost Galleons (crewCount: 0 because REAL crew render ON TOP right after!)
      for (const b of this.boats) {
        if (b.hp <= 0) continue;
        if (b.x < this.camX - 220 || b.x > this.camX + w + 220) continue;
        drawShipSprite(ctx, 2, b.x, SEA_Y, b.dir > 0 ? 1 : -1, true, this.time, 0.55, {
          crewCount: 0,
          boarding: b.boardingTimer > 0,
          isGhost: Boolean(b.isGhost),
          muzzleFlash: b.muzzleFlash,
        });
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = b.isGhost ? '#5eead4' : '#fca5a5';
        ctx.fillText(
          b.isGhost
            ? `Galeón Fantasma · ${b.crewOnDeck} trip.`
            : `Galeón Pirata · ${b.crewOnDeck} trip.`,
          b.x,
          SEA_Y - 162,
        );
        ctx.fillStyle = 'rgba(2,6,23,0.85)';
        ctx.fillRect(b.x - 46, SEA_Y - 156, 92, 9);
        ctx.fillStyle = b.isGhost ? '#14b8a6' : '#ef4444';
        ctx.fillRect(b.x - 45, SEA_Y - 155, Math.max(2, 90 * (b.hp / b.maxHp)), 7);
        ctx.restore();
      }
      // Render enemies mounted ON enemy galleon decks + swimming/airborne raiders right on top of boats & water!
      for (const en of this.enemies) {
        if (en.onPlayerShip) continue;
        this.drawSingleEnemy(ctx, en, w);
      }
      if (this.seaKing.active && this.seaKing.zoneId === curZ.id) {
        drawSeaKing(ctx, this.seaKing.x, SEA_Y + 8, this.seaKing.hp, this.seaKing.maxHp, this.time, {
          aggro: this.seaKing.aggro,
          hitFlash: this.seaKing.hitFlash > 0,
          enraged: this.seaKing.hp < this.seaKing.maxHp * 0.5,
          dir: this.seaKing.dir,
          variant: this.seaKing.zoneId,
          attackAnim: this.seaKing.attackAnim,
        });
      }
      if (this.kraken.active && this.kraken.zoneId === curZ.id) {
        drawKraken(ctx, this.kraken.x, SEA_Y + 8, this.kraken.hp, this.kraken.maxHp, this.time, {
          aggro: this.kraken.aggro,
          hitFlash: this.kraken.hitFlash > 0,
          enraged: this.kraken.hp < this.kraken.maxHp * 0.5,
          dir: this.kraken.dir,
          attackAnim: this.kraken.attackAnim,
        });
      }
    }

    // Afterimages (Haki Observation / Dash)
    for (const af of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = af.life;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(af.x - 14, af.y - 48, 28, 48);
      ctx.restore();
    }

    // Local Disciple / Grumete Aprendiz (hidden in HIDE mode, KO respawn cooldown, or Formación Dúo)
    if (
      this.player.disciple &&
      this.player.disciple.mode !== 'HIDE' &&
      !(this.player.disciple.respawnUntil && this.player.disciple.respawnUntil > Date.now()) &&
      !(this.player.disciple.duoActiveUntil && this.player.disciple.duoActiveUntil > Date.now())
    ) {
      const disc = this.player.disciple;
      const dd = computeDiscipleDerived(disc, this.discHakiTimer > 0, this.discFuriaTimer > 0);
      drawDiscipleSprite(ctx, {
        name: disc.name,
        classType: disc.classType,
        tier: disc.tier || 'NORMAL',
        x: this.discX,
        y: this.discY,
        facing: this.discFacing,
        moving: this.discMoving,
        swinging: this.discSwingTimer > 0,
        swingProgress: this.discSwingTimer > 0 ? 1 - this.discSwingTimer / Math.max(0.01, this.discSwingMax) : 0,
        hpRatio: disc.hp / Math.max(1, dd.maxHp),
        time: this.time,
        hakiActive: this.discHakiTimer > 0,
        furiaActive: this.discFuriaTimer > 0,
        hurtFlash: this.discHurtTimer > 0,
        devilFruit: disc.devilFruit || null,
        phoenixActive: this.discPhoenixTimer > 0,
        equipment: disc.equipment,
      });
    }

    // Pet
    if (this.player.activePet) {
      drawPetSprite(ctx, this.player.activePet, this.petPos.x, this.petPos.y, this.time);
    }

    // Gomu Gomu stretching punch visual (x3 giant fist + black Conqueror's lightning when Awakened!)
    if (this.stretchVisual > 0) {
      const isG5 = this.isFruitAwakened() && this.player.devilFruit === 'gomu';
      ctx.strokeStyle = isG5 ? '#a855f7' : '#ffffff';
      ctx.lineWidth = isG5 ? 4 : 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(this.px + this.facing * 24, this.py - 28 + i * (isG5 ? 24 : 11));
        ctx.lineTo(this.px + this.facing * (isG5 ? 360 : 255), this.py - 28 + i * (isG5 ? 24 : 11));
        ctx.stroke();
      }
      ctx.strokeStyle = isG5 ? '#f8fafc' : '#f4c69c';
      ctx.lineWidth = isG5 ? 24 : 10;
      ctx.beginPath();
      ctx.moveTo(this.px, this.py - 28);
      ctx.lineTo(this.px + this.facing * (isG5 ? 350 : 260), this.py - 28);
      ctx.stroke();
      ctx.fillStyle = isG5 || this.armaduraActive ? '#111827' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(this.px + this.facing * (isG5 ? 365 : 265), this.py - 28, isG5 ? 46 : 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Erupting volcanoes (Magu Magu Juicio Volcánico)
    for (const v of this.volcanoes) {
      const t = v.life / v.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.moveTo(v.x - 42, v.y);
      ctx.lineTo(v.x - 18, v.y - 62);
      ctx.lineTo(v.x + 18, v.y - 62);
      ctx.lineTo(v.x + 42, v.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(v.x - 14, v.y - 260 * t, 28, 200 * t);
      ctx.restore();
    }

    // Remote Online Players in the SAME zone (smooth interpolation, real ship, real equipment, Haki/Fruit/Phoenix auras!)
    if (this.settings.showOtherPlayers) {
      for (const rp of this.remotePlayers) {
        if (rp.zoneId !== curZ.id) continue;
        // Smooth lerp movement so remote players glide cleanly instead of teleporting every tick
        let rpPos = this.remotePlayerPos.get(rp.id);
        if (!rpPos || Math.hypot(rp.x - rpPos.x, rp.y - rpPos.y) > 360) {
          rpPos = { x: rp.x, y: rp.y, swingTimer: rp.swinging ? 0.22 : 0 };
        } else {
          rpPos.x += (rp.x - rpPos.x) * 0.28;
          rpPos.y += (rp.y - rpPos.y) * 0.28;
          if (rp.swinging) rpPos.swingTimer = Math.max(rpPos.swingTimer, 0.16);
          else rpPos.swingTimer = Math.max(0, rpPos.swingTimer - 0.016);
        }
        this.remotePlayerPos.set(rp.id, rpPos);
        if (rpPos.x < this.camX - 160 || rpPos.x > this.camX + w + 160) continue;

        if (rp.onShip && curZ.isSeaZone) {
          const clampedTier = Math.min(4, Math.max(1, Math.round(rp.shipTier || 1))) as ShipTier;
          drawShipSprite(ctx, clampedTier, rpPos.x, SEA_Y, rp.facing, false, this.time, rp.moving ? 0.65 : 0);
        }

        const syntheticEquip: PlayerData['equipment'] = {};
        (['arma', 'sombrero', 'abrigo', 'pantalon', 'botas', 'amuleto'] as EquipSlot[]).forEach((slot) => {
          const ev = rp.equipment?.[slot];
          if (ev) {
            syntheticEquip[slot] = {
              uid: `rp_${rp.id}_${slot}`,
              templateId: ev.templateId || '',
              name: '',
              kind: 'equipo',
              rarity: ev.rarity,
              slot,
              levelReq: 1,
              color: ev.color,
              shape: ev.shape,
              upgradeLevel: ev.upgradeLevel,
              qty: 1,
              price: 0,
              desc: '',
            };
          }
        });
        const syntheticPlayer: PlayerData = {
          ...this.player,
          name: rp.name,
          classId: rp.classId,
          level: rp.level,
          avatarStyle: rp.avatarStyle,
          hairColor: rp.hairColor,
          devilFruit: rp.devilFruit,
          equipment: syntheticEquip,
        };
        drawChibiPlayer(ctx, syntheticPlayer, {
          x: rpPos.x,
          y: rpPos.y,
          facing: rp.facing,
          walkPhase: rp.moving ? this.time * 9 : 0,
          moving: rp.moving,
          vy: 0,
          squashX: 1,
          squashY: 1,
          swingTimer: rpPos.swingTimer,
          combo: 1,
          invulnTimer: 0,
          armaduraActive: Boolean(rp.armaduraActive),
          armaduraStage: rp.armaduraStage || 1,
          observacionCharges: rp.observacionActive ? 1 : 0,
          awakened: Boolean(rp.awakened),
          fruitAwakened: Boolean(rp.fruitAwakened),
          zActiveFruit: rp.zActiveFruit || null,
          inWater: false,
          isSeparate: false,
          groundY: curZ.isSeaZone ? SEA_Y - 14 : curZ.groundY,
          time: this.time,
          emote: this.settings.showEmotes && rp.emote && Date.now() < rp.emoteUntil ? rp.emote : null,
          phoenixFormTimer: rp.phoenixActive ? 5 : 0,
        });
        // Remote Captain Formación Dúo aura
        if (rp.isFused) {
          drawFusionAura(ctx, rpPos.x, rpPos.y, rp.fusedTier || 'NORMAL', this.time);
        }
        // Remote Disciple / Grumete with smooth lerp interpolation, gear, fruit aura & legendary auras
        if (rp.disciple && !rp.isFused && rp.disciple.mode !== 'HIDE') {
          const rd = rp.disciple;
          const prev = this.remoteDisciplePos.get(rp.id) || { x: rd.x, y: rd.y, atkVfxCd: 0, swingPhase: 0 };
          prev.x += (rd.x - prev.x) * 0.22;
          prev.y += (rd.y - prev.y) * 0.22;
          if (prev.atkVfxCd > 0) prev.atkVfxCd -= 0.016;
          if (rd.animState === 'attack') {
            prev.swingPhase = (prev.swingPhase + 0.065) % 1;
            if (prev.atkVfxCd <= 0) {
              prev.atkVfxCd = 0.55;
              const dMeta = DISCIPLE_TIER_META[rd.tier || 'NORMAL'];
              const dfAura = rd.devilFruit ? DEVIL_FRUITS[rd.devilFruit]?.auraColor : undefined;
              this.activeVfx.push({
                id: this.vfxIdSeq++,
                kind: rd.discipleClass === 'SWORDSMAN' ? 'air_slash' : 'flash_dash',
                x: prev.x + (rd.facing === 'left' ? -24 : 24),
                y: prev.y - 24,
                facing: rd.facing === 'left' ? -1 : 1,
                color: dfAura || dMeta.auraPrimary,
                secondaryColor: dMeta.auraSecondary,
                radius: 48,
                life: 0.28,
                maxLife: 0.28,
              });
            }
          } else {
            prev.swingPhase = 0;
          }
          this.remoteDisciplePos.set(rp.id, prev);
          drawDiscipleSprite(ctx, {
            name: rd.name,
            classType: rd.discipleClass,
            tier: rd.tier || 'NORMAL',
            x: prev.x,
            y: prev.y,
            facing: rd.facing === 'left' ? -1 : 1,
            moving: rd.animState === 'walk',
            swinging: rd.animState === 'attack',
            swingProgress: prev.swingPhase,
            hpRatio: rd.hpRatio,
            time: this.time,
            devilFruit: rd.devilFruit || null,
            phoenixActive: Boolean(rd.phoenixActive),
            equipment: rd.equipment,
            ownerName: this.settings.showRemoteNames ? rp.name : undefined,
          });
        } else {
          this.remoteDisciplePos.delete(rp.id);
        }
        const isDuelRival = this.duelOpponentId === rp.id;
        if (this.settings.showRemoteNames || isDuelRival) {
          ctx.save();
          ctx.font = 'bold 11px "Inter", sans-serif';
          ctx.textAlign = 'center';
          const tag = isDuelRival ? `⚔ ${rp.name}` : `Nv.${rp.level} ${rp.name}`;
          const tw = Math.max(82, ctx.measureText(tag).width + 16);
          ctx.fillStyle = isDuelRival ? 'rgba(127,29,29,0.88)' : 'rgba(2,6,23,0.75)';
          ctx.fillRect(rpPos.x - tw / 2, rpPos.y - 84, tw, 16);
          if (isDuelRival) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(rpPos.x - tw / 2, rpPos.y - 84, tw, 16);
          }
          ctx.fillStyle = isDuelRival ? '#fecaca' : '#38bdf8';
          ctx.fillText(tag, rpPos.x, rpPos.y - 72);
          // Mini HP bar above duel rival or party mate
          if (isDuelRival || (this.myPartyId && rp.partyId === this.myPartyId)) {
            const hpPct = Math.max(0, Math.min(1, rp.hp / Math.max(1, rp.maxHp)));
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(rpPos.x - 32, rpPos.y - 91, 64, 5);
            ctx.fillStyle = isDuelRival ? '#ef4444' : '#4ade80';
            ctx.fillRect(rpPos.x - 31, rpPos.y - 90, 62 * hpPct, 3);
          }
          ctx.restore();
        }
      }
    }

    // Player Ship (independent physical vessel inside sea zones — you can drive OR walk/fight on its deck!)
    const isMoving = Math.abs(this.vx) > 25;
    const activeEmote = this.settings.showEmotes && this.localEmote && this.time < this.localEmoteUntil ? this.localEmote : null;
    if (curZ.isSeaZone) {
      const deckHW = this.getShipDeckHalfW();
      const shipSpdRatio = Math.min(1, Math.abs(this.shipVx) / 420);
      drawShipSprite(ctx, this.player.shipTier, this.shipX, SEA_Y, this.shipDir, false, this.time, shipSpdRatio);
      // Subtle walkable deck platform cue & [E] helm prompt
      if (!this.pilotingShip) {
        ctx.save();
        ctx.strokeStyle = 'rgba(125,211,252,0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(this.shipX - deckHW, SEA_Y - 14);
        ctx.lineTo(this.shipX + deckHW, SEA_Y - 14);
        ctx.stroke();
        ctx.setLineDash([]);
        if (Math.abs(this.px - this.shipX) <= deckHW + 58) {
          ctx.font = 'bold 11.5px "Inter", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(7,17,29,0.9)';
          ctx.beginPath();
          ctx.roundRect(this.shipX - 58, SEA_Y - 118, 116, 20, 6);
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText('[E] Manejar Barco', this.shipX, SEA_Y - 104);
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.font = 'bold 11px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(7,17,29,0.88)';
        ctx.beginPath();
        ctx.roundRect(this.shipX - 64, SEA_Y - 118, 128, 20, 6);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillText('[E] Soltar Timón', this.shipX, SEA_Y - 104);
        ctx.restore();
      }
      // Draw enemies boarding right ON TOP of the player's ship deck!
      for (const en of this.enemies) {
        if (en.onPlayerShip) this.drawSingleEnemy(ctx, en, w);
      }
    }

    if (this.player.disciple?.duoActiveUntil && this.player.disciple.duoActiveUntil > Date.now()) {
      drawFusionAura(ctx, this.px, this.py, this.player.disciple.tier || 'NORMAL', this.time);
    }

    drawChibiPlayer(ctx, this.player, {
      x: this.px,
      y: this.py,
      facing: this.facing,
      walkPhase: this.pilotingShip ? 0 : this.walkPhase,
      moving: !this.pilotingShip && isMoving,
      vy: this.vy,
      squashX: this.pilotingShip ? 1 : this.squashX,
      squashY: this.pilotingShip ? 1 : this.squashY,
      swingTimer: this.swingTimer,
      swingDuration: this.swingDuration,
      combo: this.combo,
      invulnTimer: this.invuln,
      armaduraActive: this.armaduraActive,
      armaduraStage: getArmaduraProgress(this.player.armaduraXp).stage,
      observacionCharges: this.observacionCharges,
      awakened: this.awakenedTime > 0,
      fruitAwakened: this.isFruitAwakened(),
      zActiveFruit: this.zActiveFruit,
      inWater: this.inWater,
      isSeparate: this.separateTimer > 0,
      groundY: curZ.isSeaZone ? SEA_Y - 14 : curZ.groundY,
      time: this.time,
      castPhase: this.castState ? (this.castState.released ? 'release' : 'windup') : null,
      castMasteryLevel: this.castState?.masteryLevel,
      castColor: this.castState?.color,
      castSecondary: this.castState?.secondary,
      castAccent: this.castState?.accent,
      castFlourishTimer: this.masteryFlourishTimer,
      emote: activeEmote,
      phoenixFormTimer: this.phoenixFormTimer,
    });

    // Golden Level Up Light Pillar!
    if (this.levelUpTimer > 0) {
      const lt = this.levelUpTimer / 2.2;
      ctx.save();
      const lg = ctx.createLinearGradient(this.px - 46, 0, this.px + 46, 0);
      lg.addColorStop(0, 'rgba(253,224,71,0)');
      lg.addColorStop(0.5, `rgba(253,224,71,${Math.min(0.62, lt * 0.85)})`);
      lg.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(this.px - 46, this.py - 520, 92, 530);
      ctx.restore();
    }

    // Fading Slash Trail Arcs (distinct per 3-hit M1 combo!)
    for (const tr of this.slashTrails) {
      ctx.save();
      const a = Math.max(0, tr.life / tr.maxLife);
      const step = tr.comboStep || 1;
      ctx.globalAlpha = a * 0.92;
      ctx.translate(tr.x, tr.y);
      ctx.scale(tr.facing, step === 2 ? -1 : 1);
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = (step === 3 ? 14 : 10) * a;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (step === 3) {
        ctx.arc(0, 0, tr.r, -Math.PI * 0.72, Math.PI * 0.62);
      } else {
        ctx.arc(0, 0, tr.r, -Math.PI * 0.54, Math.PI * 0.44);
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (step === 3 ? 5 : 4) * a;
      ctx.beginPath();
      ctx.arc(0, 0, tr.r + 3, step === 3 ? -Math.PI * 0.62 : -Math.PI * 0.44, step === 3 ? Math.PI * 0.5 : Math.PI * 0.36);
      ctx.stroke();
      if (step === 3) {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 3 * a;
        ctx.beginPath();
        ctx.arc(0, 0, tr.r - 10, -Math.PI * 0.55, Math.PI * 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Enkai: Prominencia hovering blue star
    if (this.enkaiTimer > 0) {
      const ex = this.px;
      const ey = this.py - 148 + Math.sin(this.time * 4) * 8;
      const eg = ctx.createRadialGradient(ex, ey, 8, ex, ey, 72);
      eg.addColorStop(0, '#ffffff');
      eg.addColorStop(0.4, '#38bdf8');
      eg.addColorStop(1, 'rgba(37,99,235,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, 72, 0, Math.PI * 2);
      ctx.fill();
    }

    // Puncture Wille giant screen-piercing sword beam
    if (this.punctureTimer > 0) {
      ctx.save();
      const a = Math.min(1, this.punctureTimer * 1.4);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(this.camX - 40, this.py - 46, w + 80, 32);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(this.camX - 40, this.py - 36, w + 80, 12);
      ctx.restore();
    }

    // Sabio Vegapunk Awakening Ritual lightning bolts & shockwave rings!
    if (this.ritualTimer > 0) {
      const rt = this.ritualTimer;
      ctx.save();
      const ringR = (2.8 - rt) * 190;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6 * (rt / 2.8);
      ctx.beginPath();
      ctx.arc(this.px, this.py - 30, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4 * (rt / 2.8);
      ctx.beginPath();
      ctx.arc(this.px, this.py - 30, ringR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const lx = this.px + Math.sin(this.time * 18 + i * 2) * 90;
        ctx.strokeStyle = i % 2 === 0 ? '#fde047' : '#e0f2fe';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lx, this.py - 420);
        ctx.lineTo(lx - 18, this.py - 220);
        ctx.lineTo(lx + 18, this.py - 120);
        ctx.lineTo(this.px, this.py - 20);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Bespoke Anime Skill VFX
    for (const vfx of this.activeVfx) {
      drawSkillVfx(ctx, vfx, this.time);
    }

    // Stun Mode Cast Overlay (magic circle, vignette, speed lines, callout & charge bar)
    if (this.castState) {
      const cs = this.castState;
      const phase = cs.released ? 'release' : 'windup';
      const progress = cs.released
        ? Math.min(1, (cs.elapsed - cs.windup) / cs.release)
        : Math.min(1, cs.elapsed / cs.windup);
      drawCastOverlay(
        ctx,
        this.px,
        this.py,
        w,
        h,
        this.camX,
        cs.color,
        cs.secondary,
        cs.name,
        phase,
        progress,
        cs.isHeavy,
        this.time,
        cs.masteryLevel,
        cs.accent,
      );
    }

    // Falling lava meteors (Magu Magu)
    for (const m of this.meteors) {
      ctx.save();
      const mg = ctx.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r * 1.45);
      mg.addColorStop(0, '#fef08a');
      mg.addColorStop(0.5, '#ef4444');
      mg.addColorStop(1, 'rgba(127,29,29,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7f1d1d';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(m.x, m.y - 4, m.r * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Upgraded Projectiles with custom boss Devil Fruit/signature shapes & glowing comet tails
    for (const pr of this.projectiles) {
      ctx.save();
      const dir = pr.vx >= 0 ? 1 : -1;
      if (pr.kind === 'sand_wave') {
        ctx.translate(pr.x, pr.y);
        ctx.scale(dir, 1);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(-32, -8, 44, 16);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-20, -18, 30, 12);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-8, -26, 18, 8);
        ctx.restore();
        continue;
      }
      if (pr.kind === 'magma_fist') {
        ctx.translate(pr.x, pr.y);
        ctx.scale(dir, 1);
        ctx.fillStyle = 'rgba(220,38,38,0.45)';
        ctx.fillRect(-48, -20, 48, 40);
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(-16, -24, 38, 48);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-12, -20, 30, 40);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-4, -14, 18, 28);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(6, -8, 8, 16);
        ctx.restore();
        continue;
      }
      if (pr.kind === 'slash_wave') {
        ctx.translate(pr.x, pr.y);
        ctx.scale(dir, 1);
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(-8, 0, pr.r * 1.4, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-6, 0, pr.r * 1.4, -Math.PI * 0.38, Math.PI * 0.38);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      if (pr.kind === 'knife') {
        ctx.translate(pr.x, pr.y);
        ctx.rotate(this.time * 18 * dir);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-12, -4, 24, 8);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-9, -2, 18, 4);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-12, -3, 6, 6);
        ctx.restore();
        continue;
      }
      if (pr.kind === 'laser') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(pr.x - dir * 28, pr.y - 5, 36, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(pr.x - dir * 24, pr.y - 2, 28, 4);
        ctx.restore();
        continue;
      }

      const tailLen = pr.isCannon ? 34 : pr.isAoe ? 56 : 38;
      const tg = ctx.createLinearGradient(pr.x - dir * tailLen, pr.y, pr.x, pr.y);
      tg.addColorStop(0, 'rgba(255,255,255,0)');
      tg.addColorStop(1, pr.color);
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(pr.x, pr.y - pr.r * 0.85);
      ctx.lineTo(pr.x - dir * tailLen, pr.y);
      ctx.lineTo(pr.x, pr.y + pr.r * 0.85);
      ctx.closePath();
      ctx.fill();

      const pg = ctx.createRadialGradient(pr.x, pr.y, pr.r * 0.1, pr.x, pr.y, pr.r * 1.5);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.45, pr.color);
      pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r * 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pr.color;
      ctx.strokeStyle = pr.isAoe ? '#ffffff' : '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(pr.x + dir * pr.r * 0.2, pr.y - pr.r * 0.15, pr.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Multi-shape Anime Particles (star, spark, shard, smoke, ring, circle)
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.shape === 'smoke' ? a * 0.48 : a;
      ctx.translate(p.x, p.y);
      if (p.rot) ctx.rotate(p.rot);
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 6 * a;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'star') {
        const s = p.size * (0.6 + a * 0.6);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.moveTo(0, -s * 0.28);
          ctx.lineTo(s * 1.35, 0);
          ctx.lineTo(0, s * 0.28);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'spark') {
        const s = p.size * (0.65 + a * 0.5);
        ctx.fillStyle = p.color;
        ctx.fillRect(-s * 1.6, -s * 0.28, s * 3.2, s * 0.56);
      } else if (p.shape === 'shard') {
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.2);
        ctx.lineTo(s * 0.65, 0);
        ctx.lineTo(0, s * 0.9);
        ctx.lineTo(-s * 0.65, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'circle' || p.shape === 'smoke') {
        const s = p.shape === 'smoke' ? p.size * (1.2 - a * 0.4) : p.size * (0.5 + a * 0.6);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Floating Damage Numbers
    ctx.textAlign = 'center';
    for (const ft of this.texts) {
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = ft.crit ? 'bold 20px "JetBrains Mono", monospace' : 'bold 14px "JetBrains Mono", monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Brief explosive anime screen flash on skill release
    if (this.flashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = (this.flashTimer / this.flashMax) * 0.34;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Alabasta Sandstorm overlay
    if (this.sandstormActive) {
      ctx.save();
      ctx.fillStyle = 'rgba(217,119,6,0.18)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(254,243,199,0.5)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 97 - this.time * 480) % (w + 140) + (w + 140)) % (w + 140) - 70;
        const sy = (i * 53 + Math.sin(this.time * 3 + i) * 18) % h;
        ctx.fillRect(sx, sy, 48, 2);
      }
      ctx.restore();
    }

    // Crisp Nautical Route Progress Bar when sailing between islands!
    if (this.currentZone.isSeaZone) {
      const z = this.currentZone;
      const leftLabel = z.portals.find((p) => p.side === 'left')?.label || 'Origen';
      const rightLabel = z.portals.find((p) => p.side === 'right')?.label || 'Destino';
      const barW = Math.min(360, w - 48);
      const bx = Math.round((w - barW) / 2);
      const by = 64;
      const progress = Math.max(0, Math.min(1, (this.shipX - SEA_MUELLE_LEFT_END) / Math.max(1, SEA_MUELLE_RIGHT_START - SEA_MUELLE_LEFT_END)));

      ctx.save();
      ctx.fillStyle = 'rgba(7,19,32,0.82)';
      ctx.strokeStyle = 'rgba(251,191,36,0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx - 16, by - 14, barW + 32, 36, 10);
      ctx.fill();
      ctx.stroke();

      // Track dotted nautical line
      ctx.strokeStyle = 'rgba(125,211,252,0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(bx + 12, by + 10);
      ctx.lineTo(bx + barW - 12, by + 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Filled progress track
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 12, by + 10);
      ctx.lineTo(bx + 12 + (barW - 24) * progress, by + 10);
      ctx.stroke();

      // Endpoint island dots
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(bx + 12, by + 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(bx + barW - 12, by + 10, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Tiny moving ship marker
      const shipPx = bx + 12 + (barW - 24) * progress;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(shipPx - 6, by + 8);
      ctx.lineTo(shipPx + 7, by + 8);
      ctx.lineTo(shipPx + 4, by + 13);
      ctx.lineTo(shipPx - 4, by + 13);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(shipPx, by + 7);
      ctx.lineTo(shipPx, by - 1);
      ctx.lineTo(shipPx + 6, by + 4);
      ctx.closePath();
      ctx.fill();

      // Labels
      ctx.font = 'bold 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'left';
      ctx.fillText(leftLabel, bx, by - 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(rightLabel, bx + barW, by - 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillText(`${Math.round(progress * 100)}%`, bx + barW / 2, by - 2);
      ctx.restore();
    }
  }

  private drawSingleEnemy(ctx: CanvasRenderingContext2D, en: EnemyInst, w: number) {
    if (!en.alive) {
      if (BOSS_DROP_TABLES[en.defId]) {
        const def = ENEMIES[en.defId];
        const z = this.currentZone;
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.fillRect(en.homeX - 32, z.groundY - 14, 64, 14);
        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'center';
        ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${def.name}`, en.homeX, z.groundY - 40);
        ctx.font = 'bold 15px "JetBrains Mono", monospace';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`Reaparece en ${Math.ceil(en.respawn)}s`, en.homeX, z.groundY - 22);
        ctx.restore();
      }
      return;
    }
    if (en.x < this.camX - 160 || en.x > this.camX + w + 160) return;
    const dyingProg = en.dyingTimer && en.dyingTimer > 0 && en.dyingMax && en.dyingMax > 0
      ? Math.max(0, Math.min(1, 1 - en.dyingTimer / en.dyingMax))
      : 0;
    const eDef = ENEMIES[en.defId];
    if (!eDef) return;
    drawEnemySprite(ctx, eDef, en.x, en.y, en.facing, en.hp, en.maxHp, en.walkPhase, en.frozen, en.hitFlash, {
      idleTime: en.idleTime ?? this.time,
      hitRecoil: en.hitRecoil,
      attackAnim: en.attackAnim,
      skillAnim: en.skillAnim,
      skillMax: en.skillMax,
      skillKind: en.skillKind,
      obsFlash: en.obsFlash,
      logiaFlash: en.logiaFlash,
      guardTimer: en.guardTimer,
      guardMax: en.guardMax,
      phase2: en.phase2,
      dyingProgress: dyingProg,
      race: en.race,
      isSwimming: Boolean(en.isSwimming),
      swimPhase: en.swimPhase,
    });
    // Floating compact status debuff badges over affected enemies
    const badges: { label: string; color: string }[] = [];
    if (en.burnTimer && en.burnTimer > 0) badges.push({ label: en.burnLabel === 'Llama Azul' ? 'FÉNIX' : 'QUEM', color: en.burnColor || '#fb923c' });
    if (en.shockTimer && en.shockTimer > 0) badges.push({ label: 'RAYO', color: '#fde047' });
    else if (en.frozen > 0) badges.push({ label: 'HIEL', color: '#67e8f9' });
    if (en.bleedTimer && en.bleedTimer > 0) badges.push({ label: 'SANG', color: '#f87171' });
    if (en.armorBreakTimer && en.armorBreakTimer > 0) badges.push({ label: 'FRAC', color: '#e2e8f0' });
    if (en.vulnTimer && en.vulnTimer > 0) badges.push({ label: 'VULN', color: '#22d3ee' });
    if (en.blindTimer && en.blindTimer > 0) badges.push({ label: 'AREN', color: '#f59e0b' });
    if (en.poisonTimer > 0) badges.push({ label: 'VEN', color: '#4ade80' });
    if (badges.length > 0) {
      const shown = badges.slice(0, 3);
      const raceMeta = RACE_META[en.race || 'humano'];
      const hAdj = eDef.isBoss ? eDef.height : eDef.height * (raceMeta?.scaleMult ?? 1);
      const by = en.y - hAdj - (en.race && en.race !== 'humano' ? 44 : 26) + (en.isSwimming ? 16 : 0);
      const totalW = shown.length * 36 - 4;
      ctx.save();
      ctx.font = 'bold 8.5px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      shown.forEach((b, idx) => {
        const bx = en.x - totalW / 2 + idx * 36;
        ctx.fillStyle = 'rgba(6, 15, 28, 0.88)';
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx, by - 7, 32, 13, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = b.color;
        ctx.fillText(b.label, bx + 16, by);
      });
      ctx.restore();
    }
  }

  private drawMuelle(
    ctx: CanvasRenderingContext2D,
    xStart: number,
    xEnd: number,
    surfaceY: number,
    side: 'left' | 'right',
    label: string
  ) {
    const deckY = surfaceY - 14;
    const width = xEnd - xStart;
    ctx.save();
    // Diagonal wooden cross-bracing between pilings
    ctx.strokeStyle = '#3b1e0a';
    ctx.lineWidth = 4;
    for (let px = xStart + 22; px < xEnd - 64; px += 52) {
      ctx.beginPath();
      ctx.moveTo(px, deckY + 6);
      ctx.lineTo(px + 52, deckY + 46);
      ctx.moveTo(px + 52, deckY + 6);
      ctx.lineTo(px, deckY + 46);
      ctx.stroke();
    }
    // Vertical wooden pilings plunging deep into the sea
    for (let px = xStart + 22; px < xEnd - 12; px += 52) {
      ctx.fillStyle = '#3f220e';
      ctx.fillRect(px - 7, deckY, 14, 150);
      ctx.fillStyle = '#5c3416';
      ctx.fillRect(px - 5, deckY, 4, 150);
      // Mooring cap bollard on top
      ctx.fillStyle = '#78350f';
      ctx.fillRect(px - 8, deckY - 16, 16, 16);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px - 9, deckY - 18, 18, 4);
      // Brass cap band & coiled mooring rope on alternating bollards
      ctx.fillStyle = '#d97706';
      ctx.fillRect(px - 8, deckY - 7, 16, 2);
    }
    // Thick wooden pier deck plank beam with sunlit top bevel
    ctx.fillStyle = '#451a03';
    ctx.fillRect(xStart, deckY - 4, width, 16);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(xStart, deckY - 6, width, 9);
    ctx.fillStyle = '#c2813f';
    ctx.fillRect(xStart, deckY - 6, width, 2);
    // Plank seams
    ctx.fillStyle = '#78350f';
    for (let sx = xStart; sx < xEnd; sx += 18) {
      ctx.fillRect(sx, deckY - 6, 2, 11);
    }
    // Rope handrail between bollards
    ctx.strokeStyle = '#d6b47c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let px = xStart + 22; px < xEnd - 64; px += 52) {
      ctx.moveTo(px, deckY - 12);
      ctx.quadraticCurveTo(px + 26, deckY - 3, px + 52, deckY - 12);
    }
    ctx.stroke();
    // Warm harbor lantern post + iron cage + shimmering reflection on sea surface
    const lx = side === 'left' ? xEnd - 24 : xStart + 24;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(lx - 3, deckY - 64, 6, 60);
    ctx.fillRect(lx - 7, deckY - 72, 14, 10);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(lx, deckY - 67, 5, 0, Math.PI * 2);
    ctx.fill();
    const lg = ctx.createRadialGradient(lx, deckY - 67, 2, lx, deckY - 67, 42);
    lg.addColorStop(0, 'rgba(253,224,71,0.58)');
    lg.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, deckY - 67, 42, 0, Math.PI * 2);
    ctx.fill();
    // Water reflection shimmer under dock lantern
    ctx.fillStyle = 'rgba(253,224,71,0.3)';
    for (let ry = 0; ry < 4; ry++) {
      const rw = 16 - ry * 3 + Math.sin(this.time * 4 + ry) * 3;
      ctx.fillRect(lx - rw / 2, surfaceY + 8 + ry * 7, rw, 2.5);
    }
    // Floating wooden pier sign
    const signX = Math.round((xStart + xEnd) / 2);
    ctx.font = 'bold 11.5px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7,17,29,0.9)';
    ctx.beginPath();
    ctx.roundRect(signX - 74, deckY - 96, 148, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillText(label, signX, deckY - 81);
    ctx.restore();
  }

  private drawPortal(ctx: CanvasRenderingContext2D, p: PortalDef) {
    const unlock = getZoneUnlockStatus(this.player, p.targetZoneId);
    const unlocked = unlock.unlocked;
    const baseCol = unlocked ? p.color || '#38bdf8' : '#ef4444';
    const pulse = 0.85 + Math.sin(this.time * 4.2) * 0.15;
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));

    // Glowing radial aura on the ground
    const glow = ctx.createRadialGradient(0, -48, 8, 0, -48, 76);
    glow.addColorStop(0, unlocked ? 'rgba(255,255,255,0.45)' : 'rgba(248,113,113,0.4)');
    glow.addColorStop(0.45, unlocked ? `${baseCol}55` : 'rgba(239,68,68,0.28)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -48, 76 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Base pedestal ring on ground
    ctx.fillStyle = `${baseCol}44`;
    ctx.strokeStyle = baseCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -2, 38 * pulse, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Swirling vertical portal arch ring
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0, -52, 28, 48, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = baseCol;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, -52, 28, 48, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright vortex ellipse
    ctx.fillStyle = unlocked ? `${baseCol}66` : 'rgba(127,29,29,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -52, 20 * pulse, 38 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -this.time * 28;
    ctx.beginPath();
    ctx.ellipse(0, -52, 16, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Orbiting pixel sparkles
    for (let i = 0; i < 4; i++) {
      const ang = this.time * 3 + (i * Math.PI) / 2;
      const sx = Math.cos(ang) * 32;
      const sy = -52 + Math.sin(ang) * 52;
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#ffffff';
      ctx.fillRect(Math.round(sx - 2), Math.round(sy - 2), 4, 4);
    }

    // Floating destination pill label (shows quest unlock status, never level lock!)
    const arrow = p.side === 'left' ? '◀ ' : ' ▶';
    const title = p.side === 'left' ? `${arrow}${p.label}` : `${p.label}${arrow}`;
    const sub = unlocked
      ? `Abierto · Nv. rec. ${p.minLevel}`
      : `🔒 ${unlock.reqIslandName} (${unlock.claimed}/${unlock.total} misiones)`;
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const wBox = Math.max(138, ctx.measureText(title).width + 22, ctx.measureText(sub).width + 18);
    const bob = Math.sin(this.time * 3) * 3;
    ctx.fillStyle = 'rgba(9,21,34,0.9)';
    ctx.strokeStyle = baseCol;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-wBox / 2, -138 + bob, wBox, 36, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = unlocked ? '#fef08a' : '#fca5a5';
    ctx.fillText(title, 0, -123 + bob);
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.fillStyle = unlocked ? '#86efac' : '#fde68a';
    ctx.fillText(sub, 0, -109 + bob);

    ctx.restore();
  }

  private drawWorldEventEntity(ctx: CanvasRenderingContext2D, ev: WorldEventState, groundY: number) {
    const bob = Math.sin(this.time * 3.8) * 5;
    const pulse = 0.8 + Math.sin(this.time * 5.2) * 0.2;
    const flashing = (this.eventHitFlash.get(ev.id) || 0) > this.time;
    ctx.save();
    ctx.translate(Math.round(ev.x), Math.round(groundY));

    if (ev.kind === 'excursion') {
      // Glowing golden caravan of 3 treasure chests
      const aura = ctx.createRadialGradient(0, -24, 10, 0, -24, 92 * pulse);
      aura.addColorStop(0, 'rgba(251,191,36,0.48)');
      aura.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -24, 92 * pulse, 0, Math.PI * 2);
      ctx.fill();

      [-38, 0, 38].forEach((ox, idx) => {
        const yOff = idx === 1 ? -6 : 0;
        ctx.fillStyle = '#451a03';
        ctx.fillRect(ox - 18, -28 + yOff, 36, 28);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(ox - 16, -25 + yOff, 32, 23);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(ox - 17, -16 + yOff, 34, 4);
        ctx.fillRect(ox - 4, -19 + yOff, 8, 9);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(ox - 2, -17 + yOff, 4, 5);
      });

      // Vertical sky beam so players spot it easily
      const beam = ctx.createLinearGradient(-22, -260, 22, -260);
      beam.addColorStop(0, 'rgba(253,224,71,0)');
      beam.addColorStop(0.5, 'rgba(253,224,71,0.22)');
      beam.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = beam;
      ctx.fillRect(-26, -260, 52, 260);

      ctx.font = 'bold 12px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(2,6,23,0.88)';
      ctx.beginPath();
      ctx.roundRect(-108, -92 + bob, 216, 38, 8);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillText(`★ ${ev.title}`, 0, -75 + bob);
      ctx.font = 'bold 11px "Inter", sans-serif';
      ctx.fillStyle = '#86efac';
      ctx.fillText('Acércate para reclamar botín', 0, -61 + bob);
      ctx.restore();
      return;
    }

    // World Boss / Expedition Guardian — fully animated towering boss matching island bosses!
    const rt = this.getOrCreateEventRuntime(ev);
    const isWorldBoss = ev.kind === 'world_boss';
    const scale = isWorldBoss ? 1.44 : 1.18;
    const t = this.time;
    const atkProg = rt.attackAnim > 0 ? Math.max(0, Math.min(1, 1 - rt.attackAnim / 0.45)) : 0;
    const skillProg = rt.skillAnim > 0 ? Math.max(0, Math.min(1, 1 - rt.skillAnim / Math.max(0.1, rt.skillMax))) : 0;
    const isCasting = rt.skillAnim > 0;
    const recoil = rt.hitRecoil;
    const isFlashing = rt.hitFlash > 0 || flashing;
    const enraged = rt.enraged;
    const walkSwing = Math.sin(rt.walkPhase) * 9;
    const breathe = Math.sin(t * (enraged ? 7.5 : 3.8)) * (enraged ? 3.5 : 2.2);
    const levitate =
      isCasting && (rt.skillKind === 'storm_raigo' || rt.skillKind === 'ghost_tp' || rt.skillKind === 'phoenix_meteor' || rt.skillKind === 'admiral_meteor')
        ? -Math.sin(skillProg * Math.PI) * 18
        : 0;
    const drawX = Math.round(rt.x);
    const jitterX = recoil > 0 ? Math.round(Math.sin(t * 70) * 5 * recoil) : 0;

    ctx.restore();
    ctx.save();
    ctx.translate(drawX + jitterX, Math.round(groundY));

    // Dynamic ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, -2, (isWorldBoss ? 52 : 40) * pulse, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Skill-specific ground shockwave rings!
    if (isCasting) {
      ctx.save();
      if (rt.skillKind === 'haki_conq') {
        const r = 34 + skillProg * (isWorldBoss ? 220 : 175);
        ctx.globalAlpha = Math.max(0, 1 - skillProg);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, -6, r, r * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, -6, r * 0.84, r * 0.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (rt.skillKind === 'kraken_slam' || rt.skillKind === 'slam') {
        const r = 28 + skillProg * 165;
        ctx.globalAlpha = Math.max(0, 0.9 - skillProg * 0.8);
        ctx.strokeStyle = ev.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, -5, r, r * 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const r = 38 + Math.sin(skillProg * Math.PI) * 74;
        ctx.globalAlpha = 0.78 * (1 - skillProg * 0.4);
        ctx.strokeStyle = ev.accent;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, -6, r, r * 0.22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Observation Haki cyan dodge ring
    if (rt.obsFlash > 0) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.globalAlpha = Math.min(1, rt.obsFlash * 2.2);
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(0, -72, 48 + (0.48 - rt.obsFlash) * 44, 62, 0, t * 7, t * 7 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Radiant boss aura (intensifies dramatically when enraged!)
    const aura = ctx.createRadialGradient(0, -66 + levitate, 14, 0, -66 + levitate, (enraged ? 132 : 110) * pulse);
    aura.addColorStop(0, isFlashing ? 'rgba(255,255,255,0.75)' : enraged ? 'rgba(239,68,68,0.58)' : `${ev.accent}66`);
    aura.addColorStop(0.5, enraged ? 'rgba(220,38,38,0.34)' : `${ev.color}44`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -66 + levitate, (enraged ? 132 : 110) * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Rotating ground sigil ring
    ctx.save();
    ctx.strokeStyle = enraged ? '#ef4444' : ev.accent;
    ctx.lineWidth = enraged ? 3.5 : 2.5;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -t * (enraged ? 64 : 32);
    ctx.beginPath();
    ctx.ellipse(0, -2, (isWorldBoss ? 58 : 48) * pulse, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Boss body with facing, squash/stretch, hit recoil & attack lunge!
    ctx.save();
    ctx.translate(0, Math.round(levitate));
    const sx = 1 + recoil * 0.14 + (rt.attackAnim > 0 ? Math.sin(atkProg * Math.PI) * 0.12 : 0);
    const sy = 1 - recoil * 0.1 - (rt.attackAnim > 0 ? Math.sin(atkProg * Math.PI) * 0.08 : 0);
    ctx.scale(rt.facing * scale * sx, scale * sy);
    if (recoil > 0) ctx.rotate(-0.22 * recoil);
    else if (rt.attackAnim > 0) ctx.rotate(atkProg < 0.35 ? -0.16 : 0.22 * (1 - atkProg * 0.55));
    else if (isCasting) ctx.rotate(Math.sin(skillProg * Math.PI) * -0.09);

    const capeWave = Math.sin(t * (enraged || isCasting ? 13 : 5)) * (enraged || isCasting ? 9 : 4);
    const lowerTitle = ev.title.toLowerCase();
    const bossKey = ev.bossKey || (
      lowerTitle.includes('doflamingo') ? 'doflamingo'
        : lowerTitle.includes('barba blanca') ? 'barba_blanca'
          : lowerTitle.includes('barba negra') ? 'barba_negra'
            : lowerTitle.includes('kaido') ? 'kaido'
              : lowerTitle.includes('big mom') ? 'big_mom'
                : ''
    );

    if (bossKey === 'doflamingo') {
      // Feathered pink flamingo coat
      ctx.fillStyle = isFlashing ? '#ffffff' : '#ec4899';
      ctx.beginPath();
      ctx.moveTo(-26, -74 + breathe);
      ctx.lineTo(-42 - capeWave, -18);
      ctx.lineTo(-10 - capeWave * 0.4, -22);
      ctx.lineTo(18, -74 + breathe);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f9a8d4';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-30 + i * 16, -72 + breathe - (i % 2) * 4, 14, 12);
      }
      // Ito Ito no Mi string arcs
      ctx.strokeStyle = isFlashing ? '#ffffff' : '#fbcfe8';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-24, -46 + i * 12);
        ctx.quadraticCurveTo(0, -68 + Math.sin(t * 10 + i) * 14, 34, -38 + i * 10);
        ctx.stroke();
      }
      // Legs & white shirt/chest
      ctx.fillStyle = isFlashing ? '#e2e8f0' : '#be185d';
      ctx.fillRect(-13 + walkSwing * 0.45, -24, 10, 24);
      ctx.fillRect(4 - walkSwing * 0.45, -24, 10, 24);
      ctx.fillStyle = '#111827';
      ctx.fillRect(-14 + walkSwing * 0.45, -8, 12, 8);
      ctx.fillRect(3 - walkSwing * 0.45, -8, 12, 8);
      ctx.fillStyle = isFlashing ? '#ffffff' : '#f8fafc';
      ctx.fillRect(-18, -68 + breathe, 36, 44);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-18, -28 + breathe, 36, 5);
      // Head, blonde spiky hair & iconic white sunglasses
      ctx.fillStyle = isFlashing ? '#ffffff' : '#fed7aa';
      ctx.fillRect(-13, -90 + breathe, 26, 22);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-15, -98 + breathe, 30, 10);
      ctx.fillRect(-18, -104 + breathe, 8, 8);
      ctx.fillRect(10, -104 + breathe, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-12, -83 + breathe, 24, 7);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(-10, -81 + breathe, 9, 4);
      ctx.fillRect(1, -81 + breathe, 9, 4);
    } else if (bossKey === 'barba_blanca') {
      // Towering white captain coat & Gura Gura aura cracks
      ctx.fillStyle = isFlashing ? '#ffffff' : '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-26, -78 + breathe);
      ctx.lineTo(-46 - capeWave, -10);
      ctx.lineTo(-8 - capeWave * 0.4, -14);
      ctx.lineTo(22, -78 + breathe);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(26, -62 + breathe);
      ctx.lineTo(42, -52);
      ctx.lineTo(30, -40);
      ctx.lineTo(48, -28);
      ctx.stroke();
      // Legs & massive bare chest with bandana
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-16 + walkSwing * 0.4, -24, 13, 24);
      ctx.fillRect(4 - walkSwing * 0.4, -24, 13, 24);
      ctx.fillStyle = isFlashing ? '#ffffff' : '#fdba74';
      ctx.fillRect(-26, -74 + breathe, 52, 50);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-26, -30 + breathe, 52, 7);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-15, -96 + breathe, 30, 8);
      ctx.fillStyle = isFlashing ? '#ffffff' : '#fed7aa';
      ctx.fillRect(-14, -89 + breathe, 28, 21);
      // Iconic white crescent mustache
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -76 + breathe);
      ctx.quadraticCurveTo(-20, -72 + breathe, -30, -88 + breathe);
      ctx.quadraticCurveTo(-18, -80 + breathe, 0, -80 + breathe);
      ctx.quadraticCurveTo(18, -80 + breathe, 30, -88 + breathe);
      ctx.quadraticCurveTo(20, -72 + breathe, 0, -76 + breathe);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-9, -84 + breathe, 6, 4);
      ctx.fillRect(3, -84 + breathe, 6, 4);
    } else if (bossKey === 'barba_negra') {
      // Dark Yami Yami vortex swirling around Blackbeard
      ctx.save();
      ctx.fillStyle = 'rgba(88,28,135,0.52)';
      ctx.beginPath();
      ctx.arc(0, -48 + breathe, 44 + Math.sin(t * 7) * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = isFlashing ? '#ffffff' : '#111827';
      ctx.beginPath();
      ctx.moveTo(-24, -74 + breathe);
      ctx.lineTo(-42 - capeWave, -12);
      ctx.lineTo(-8 - capeWave * 0.4, -14);
      ctx.lineTo(20, -74 + breathe);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-16 + walkSwing * 0.4, -24, 13, 24);
      ctx.fillRect(4 - walkSwing * 0.4, -24, 13, 24);
      ctx.fillStyle = isFlashing ? '#ffffff' : '#7f1d1d';
      ctx.fillRect(-24, -70 + breathe, 48, 46);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-24, -30 + breathe, 48, 7);
      // Head, thick black beard & captain hat
      ctx.fillStyle = isFlashing ? '#ffffff' : '#d97706';
      ctx.fillRect(-14, -92 + breathe, 28, 22);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-16, -77 + breathe, 32, 16);
      ctx.fillRect(-20, -100 + breathe, 40, 9);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-6, -106 + breathe, 12, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-9, -84 + breathe, 6, 4);
      ctx.fillRect(3, -84 + breathe, 6, 4);
    } else if (bossKey === 'kaido') {
      // Purple-black feathered Yonko cape + dragon lightning
      ctx.fillStyle = isFlashing ? '#ffffff' : '#1e1b4b';
      ctx.beginPath();
      ctx.moveTo(-28, -80 + breathe);
      ctx.lineTo(-48 - capeWave, -10);
      ctx.lineTo(-8 - capeWave * 0.5, -16);
      ctx.lineTo(24, -80 + breathe);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-34, -88 + breathe);
      ctx.lineTo(-22 + Math.sin(t * 24) * 5, -56);
      ctx.lineTo(-32, -26);
      ctx.stroke();
      // Massive legs & horned dragon-king torso
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-18 + walkSwing * 0.35, -24, 15, 24);
      ctx.fillRect(5 - walkSwing * 0.35, -24, 15, 24);
      ctx.fillStyle = isFlashing ? '#ffffff' : '#0284c7';
      ctx.fillRect(-28, -76 + breathe, 56, 52);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-28, -28 + breathe, 56, 8);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(-20, -68 + breathe, 18, 22);
      // Long curved black horns & fierce face
      ctx.fillStyle = isFlashing ? '#ffffff' : '#f5d0a9';
      ctx.fillRect(-15, -96 + breathe, 30, 22);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-18, -102 + breathe, 36, 9);
      ctx.beginPath();
      ctx.moveTo(-14, -98 + breathe);
      ctx.quadraticCurveTo(-30, -110 + breathe, -26, -124 + breathe);
      ctx.quadraticCurveTo(-20, -108 + breathe, -8, -100 + breathe);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(14, -98 + breathe);
      ctx.quadraticCurveTo(30, -110 + breathe, 26, -124 + breathe);
      ctx.quadraticCurveTo(20, -108 + breathe, 8, -100 + breathe);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-10, -88 + breathe, 7, 4);
      ctx.fillRect(3, -88 + breathe, 7, 4);
    } else if (bossKey === 'big_mom') {
      // Prometheus (burning sun) & Zeus (storm cloud) orbiting Big Mom
      const py = -96 + Math.sin(t * 4.5) * 6;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(-44, py, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(-44, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(42, -92 + Math.cos(t * 4) * 5, 11, 0, Math.PI * 2);
      ctx.fill();
      // Giant striped pink dress
      ctx.fillStyle = isFlashing ? '#ffffff' : '#ec4899';
      ctx.beginPath();
      ctx.moveTo(-22, -72 + breathe);
      ctx.lineTo(-36, -2);
      ctx.lineTo(36, -2);
      ctx.lineTo(22, -72 + breathe);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(-16, -64 + breathe, 32, 48);
      // Curly pink hair, face & Napoleon bicorne hat
      ctx.fillStyle = isFlashing ? '#ffffff' : '#f472b6';
      ctx.fillRect(-24, -98 + breathe, 48, 28);
      ctx.fillStyle = isFlashing ? '#ffffff' : '#fde68a';
      ctx.fillRect(-14, -92 + breathe, 28, 20);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.moveTo(-24, -96 + breathe);
      ctx.lineTo(0, -118 + breathe);
      ctx.lineTo(24, -96 + breathe);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-5, -109 + breathe, 10, 8);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-10, -84 + breathe, 6, 4);
      ctx.fillRect(4, -84 + breathe, 6, 4);
    } else {
      // Billowing royal/pirate cape behind Expedition Guardian
      ctx.fillStyle = isFlashing ? '#ffffff' : enraged ? '#991b1b' : ev.color;
      ctx.beginPath();
      ctx.moveTo(-18, -72 + breathe);
      ctx.lineTo(-34 - capeWave, -14);
      ctx.lineTo(-10 - capeWave * 0.5, -18);
      ctx.lineTo(14, -72 + breathe);
      ctx.closePath();
      ctx.fill();

      if (lowerTitle.includes('kraken')) {
        for (let i = 0; i < 3; i++) {
          const wave = Math.sin(t * 6 + i * 2) * 8;
          ctx.strokeStyle = isFlashing ? '#ffffff' : '#0284c7';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(-16, -24 - i * 8);
          ctx.quadraticCurveTo(-40, -32 - i * 8 + wave, -48 - i * 4, -50 - i * 10 - wave);
          ctx.stroke();
        }
      } else if (lowerTitle.includes('tormenta') || lowerTitle.includes('poneglyph')) {
        ctx.strokeStyle = isFlashing ? '#ffffff' : '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-26, -80 + breathe);
        ctx.lineTo(-18 + Math.sin(t * 25) * 6, -54);
        ctx.lineTo(-28, -32);
        ctx.stroke();
      } else if (lowerTitle.includes('fénix') || lowerTitle.includes('fenix') || lowerTitle.includes('almirante')) {
        for (let i = 0; i < (enraged || isCasting ? 6 : 3); i++) {
          const p = (t * 2.1 + i * 0.22) % 1;
          ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#fde047';
          ctx.fillRect(Math.sin(t * 5 + i * 2) * 20 - 3, -24 - p * 68, 6, 6);
        }
      }

      ctx.fillStyle = isFlashing ? '#e2e8f0' : '#0f172a';
      ctx.fillRect(-15 + walkSwing * 0.45, -24, 12, 24);
      ctx.fillRect(4 - walkSwing * 0.45, -24, 12, 24);
      ctx.fillStyle = ev.accent;
      ctx.fillRect(-16 + walkSwing * 0.45, -8, 14, 8);
      ctx.fillRect(3 - walkSwing * 0.45, -8, 14, 8);

      ctx.fillStyle = isFlashing ? '#ffffff' : '#0f172a';
      ctx.fillRect(-22, -70 + breathe, 44, 48);
      ctx.fillStyle = isFlashing ? '#ffffff' : ev.color;
      ctx.fillRect(-20, -64 + breathe, 40, 32);
      ctx.fillStyle = enraged ? '#fde047' : ev.accent;
      ctx.fillRect(-9, -56 + breathe, 18, 13);

      ctx.fillStyle = isFlashing ? '#ffffff' : ev.accent;
      ctx.fillRect(-32, -68 + breathe, 12, 16);
      ctx.fillRect(20, -68 + breathe, 12, 16);

      ctx.fillStyle = isFlashing ? '#ffffff' : lowerTitle.includes('xebec') ? '#ddd6fe' : '#f8fafc';
      ctx.fillRect(-14, -92 + breathe, 28, 22);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-16, -98 + breathe, 32, 8);
      ctx.fillStyle = enraged ? '#ef4444' : ev.accent;
      ctx.fillRect(-18, -112 + breathe, 6, 16);
      ctx.fillRect(12, -112 + breathe, 6, 16);
      ctx.fillRect(-5, -110 + breathe, 10, 14);

      ctx.fillStyle = enraged ? '#fef08a' : isWorldBoss ? '#ef4444' : '#38bdf8';
      ctx.fillRect(-10, -84 + breathe, 7, 4);
      ctx.fillRect(3, -84 + breathe, 7, 4);
    }

    // Animated giant weapon (raises overhead when casting, slashes violently on attackAnim!)
    ctx.save();
    ctx.translate(22, -52 + breathe);
    const wpnAngle =
      rt.attackAnim > 0
        ? atkProg < 0.35
          ? -1.6 + atkProg * 1.4
          : -1.1 + (atkProg - 0.35) * 4.4
        : isCasting
          ? -1.3 + Math.sin(t * 18) * 0.14
          : Math.sin(t * 3.5) * 0.14 - 0.15;
    ctx.rotate(wpnAngle);
    ctx.fillStyle = isFlashing ? '#ffffff' : ev.accent;
    ctx.fillRect(-4, -56, 9, 68);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -56, 3, 60);
    // Slash arc trail when swinging!
    if (rt.attackAnim > 0 && atkProg >= 0.32) {
      ctx.strokeStyle = enraged ? '#ef4444' : ev.accent;
      ctx.lineWidth = 6;
      ctx.globalAlpha = Math.max(0, 1 - atkProg);
      ctx.beginPath();
      ctx.arc(0, -18, 48, -1.2, 0.9);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // Floating shared server HP bar + event badge
    const hpRatio = ev.maxHp > 0 ? Math.max(0, Math.min(1, ev.hp / ev.maxHp)) : 0;
    const barW = 200;
    const topY = -176 - (isWorldBoss ? 28 : 4);
    ctx.fillStyle = 'rgba(2,6,23,0.92)';
    ctx.beginPath();
    ctx.roundRect(-barW / 2 - 12, topY - 22, barW + 24, 44, 8);
    ctx.fill();
    ctx.strokeStyle = enraged ? '#ef4444' : ev.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = 'bold 12px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = enraged ? '#fca5a5' : ev.accent;
    const tag = isWorldBoss ? 'JEFE MUNDIAL' : 'EXPEDICIÓN';
    ctx.fillText(`${enraged ? '★ FURIA · ' : ''}${tag} · ${ev.title}`, 0, topY - 6);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-barW / 2, topY + 2, barW, 12);
    ctx.fillStyle = enraged ? '#ef4444' : ev.color;
    ctx.fillRect(-barW / 2, topY + 2, Math.round(barW * hpRatio), 12);
    ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${ev.hp.toLocaleString('es-ES')} / ${ev.maxHp.toLocaleString('es-ES')}`, 0, topY + 11.5);

    // Skill cast telegraph label floating above the bar
    if (rt.skillLabelTimer > 0 && rt.skillLabel) {
      ctx.font = 'bold 11.5px "Inter", sans-serif';
      ctx.fillStyle = 'rgba(15,23,42,0.92)';
      ctx.beginPath();
      ctx.roundRect(-84, topY - 46, 168, 20, 6);
      ctx.fill();
      ctx.strokeStyle = ev.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`⚡ ${rt.skillLabel}`, 0, topY - 32);
    }

    ctx.restore();
  }

  public dispose() {
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    this.transitionTimers.forEach((id) => window.clearTimeout(id));
    this.transitionTimers = [];
    retroAudio.stopBgm();
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
  }
}
