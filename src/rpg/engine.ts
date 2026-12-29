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
  NPCS,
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
  getSafeZoneFor,
  getSkillMultipliers,
  getSkillProgress,
  getZoneUnlockStatus,
  isSeaZoneId,
  makeItem,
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
  drawLootDrop,
  drawNpcSprite,
  drawPetSprite,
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
  RemoteEquipVisual,
  RemotePlayerState,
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
  kind: 'berry' | 'ruby' | 'item';
  amount?: number;
  qty?: number;
  templateId?: string;
  item?: ItemInstance;
  visual?: 'bag' | 'chest';
  color: string;
  life: number;
}

interface GroundHazard {
  kind: 'lava' | 'tornado' | 'raigo_warn' | 'meteor_warn' | 'player_magma';
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  dmg: number;
  tick: number;
  source: string;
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
}

export interface EngineCallbacks {
  onHud: (h: HudState) => void;
  onGainReward: (r: { exp?: number; berries?: number; rubies?: number; bounty?: number; itemTemplateId?: string; item?: ItemInstance; enemyKilledId?: string; chestId?: string }) => void;
  onGainSkillMastery?: (skillId: string, amount: number) => void;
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
  }) => void;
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
  private combo = 0;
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
  private meteors: { x: number; y: number; vy: number; r: number; dmg: number; crit: boolean; color: string; skillId?: string }[] = [];

  private armaduraActive = false;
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

  public summonSecretBossNow(fromItem = false): boolean {
    if (this.currentZone.isSafeZone || this.currentZone.isSeaZone) {
      this.showBanner('La Brújula de Leyendas solo funciona en una isla de combate.', 3.2);
      return false;
    }
    const existing = this.enemies.find((e) => e.alive && e.defId === 'boss_leyenda_secreta');
    if (existing) {
      this.showBanner('¡La Sombra del Rey Antiguo ya está en esta isla!', 3.0);
      return false;
    }
    const bTpl = ENEMIES.boss_leyenda_secreta;
    const z = this.currentZone;
    const bx = Math.max(z.startX + 180, Math.min(z.endX - 180, this.px + (this.px > z.endX - 500 ? -280 : 280)));
    this.enemies.push({
      id: `secret_boss_${Date.now()}`,
      defId: bTpl.id,
      homeX: bx,
      x: bx,
      y: z.groundY,
      vx: 0,
      facing: bx > this.px ? -1 : 1,
      hp: bTpl.maxHp,
      maxHp: bTpl.maxHp,
      alive: true,
      respawn: 0,
      atkCd: 1.4,
      walkPhase: 0,
      frozen: 0,
      hitFlash: 0,
      specialCd: 2.6,
      obsCd: 0,
      poisonTimer: 0,
      poisonTick: 0,
      poisonDmg: 0,
    });
    this.rareBanner = {
      title: '¡JEFE SECRETO HA APARECIDO!',
      subtitle: `${bTpl.name} en ${z.name} · Drop: Contrato Legendario`,
      color: '#fde047',
    };
    this.rareBannerTimer = 6.5;
    this.triggerShake(0.45, 9);
    retroAudio.boom();
    this.spawnRichBurst(bx, z.groundY - 40, '#22c55e', '#fde047', 34, 280);
    if (fromItem) this.showBanner(`¡Usaste la Brújula de Leyendas! ${bTpl.name} apareció.`, 4.5);
    return true;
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
    // Reset Sea King aggro when switching zones so returning feels fair
    if (this.seaKing.zoneId !== z.id) {
      this.seaKing.aggro = false;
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

    // 3. Strict separation: Safe Zone = NPCs only | Sea Zone = Ships/Sea King | Combat Zone = Enemies only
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
      const baseHp = 260 + seaIdx * 160;
      this.boats = [
        { id: `${z.id}_b1`, x: 780, hp: baseHp, maxHp: baseHp, dir: 1, minX: 480, maxX: 1120, atkCd: 2.3, respawn: 0 },
        { id: `${z.id}_b2`, x: 1580, hp: Math.round(baseHp * 1.25), maxHp: Math.round(baseHp * 1.25), dir: -1, minX: 1220, maxX: 1920, atkCd: 2.5, respawn: 0 },
      ];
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
    if (this.currentZone.isSafeZone) {
      if (this.safeWarnCooldown <= 0) {
        this.safeWarnCooldown = 1.4;
        this.addText('Zona Segura', this.px, this.py - 64, '#4ade80', false);
        this.showBanner('Zona Segura — Ataques y habilidades desactivados.', 2.0);
      }
      return false;
    }
    return true;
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
    retroAudio.haki();
    this.spawnRichBurst(this.px, this.py - 28, '#c026d3', '#f5d0fe', 24, 210);
    this.showBanner(this.armaduraActive ? 'Haki de Armadura activado (+45% daño, golpea Logias)' : 'Haki de Armadura desactivado', 2.2);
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

    if (fid === 'gomu') {
      this.vy = -280;
    } else if (fid === 'ope') {
      this.punctureTimer = 1.15;
      const dmg = Math.round(d.magAtk * 7.8 * (this.armaduraActive ? 1.45 : 1));
      for (const en of this.enemies) {
        if (en.alive && en.x >= this.camX - 80 && en.x <= this.camX + this.canvas.width + 80) {
          this.damageEnemy(en, dmg, true, '#38bdf8', false, false, true);
        }
      }
    } else if (fid === 'gura') {
      this.worldTiltTimer = 2.6;
      const dmg = Math.round((d.physAtk + d.magAtk) * 4.2 * (this.armaduraActive ? 1.45 : 1));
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
      const dmg = Math.round(d.magAtk * 6.4 * (this.armaduraActive ? 1.45 : 1));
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
    this.atkCd = Math.max(0.11, 0.42 / (d.attackSpeed * spdMult));
    this.swingTimer = 0.24;
    this.squashX = 1.18;
    this.squashY = 0.86;
    this.combo = (this.combo % 3) + 1;
    this.comboReset = 1.4;

    const cMult = this.combo === 3 ? 1.4 : this.combo === 2 ? 1.15 : 1;
    const hakiMult = this.armaduraActive ? 1.45 : 1;
    const awkMult = this.awakenedTime > 0 ? 1.4 : 1;
    const crit = Math.random() < d.critChance;
    const base = cls.id === 'navegante' ? d.magAtk : d.physAtk;
    const dmg = Math.round(base * cMult * hakiMult * awkMult * (crit ? d.critDmgMult : 1));
    const col = this.player.devilFruit ? DEVIL_FRUITS[this.player.devilFruit].auraColor : cls.accent;

    if (cls.isRanged) {
      retroAudio.shot();
      this.projectiles.push({
        x: this.px + this.facing * 24,
        y: this.py - 28,
        vx: this.facing * 590,
        vy: 0,
        r: cls.id === 'navegante' ? 9 : 5,
        color: col,
        dmg,
        crit,
        isAoe: false,
        isFreeze: this.player.devilFruit === 'hie',
        isCannon: false,
        life: 0.78,
      });
    } else {
      retroAudio.sword();
      const isGura = this.player.devilFruit === 'gura';
      const range = isGura ? Math.max(cls.attackRange, 130) : cls.attackRange;
      this.slashTrails.push({
        x: this.px + this.facing * 12,
        y: this.py - 24,
        facing: this.facing,
        r: 42 + this.combo * 8,
        color: this.armaduraActive ? '#c026d3' : col,
        life: 0.22,
        maxLife: 0.22,
      });
      this.hitArea(this.px + this.facing * (range * 0.55), this.py - 24, range * 0.78, dmg, crit, col, false, true);
      if (isGura) {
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

    const hakiMult = this.armaduraActive ? 1.45 : 1;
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
      this.enemies.push({
        id: `${z.id}_e_${i}`,
        defId: tpl.id,
        homeX: ex,
        x: ex,
        y: z.groundY,
        vx: 0,
        facing: -1,
        hp: tpl.maxHp,
        maxHp: tpl.maxHp,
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

    // Periodic Secret Boss spawn (if player is in a combat island)
    if (!curZone.isSafeZone && !curZone.isSeaZone) {
      this.secretBossTimer -= dt;
      if (this.secretBossTimer <= 0) {
        this.secretBossTimer = 900; // every 15 min
        this.summonSecretBossNow(false);
      }
    }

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

    // Haki Willpower drain / regen
    if (this.armaduraActive && this.player.will > 0) {
      const w = Math.max(0, this.player.will - dt * 5.5);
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
        this.spawnBurst(m.x, ground - 10, '#ef4444', 14, 190);
        this.triggerShake(0.18, 6);
        this.hitArea(m.x, ground - 24, 120, m.dmg, m.crit, m.color, false, true, m.skillId);
        this.meteors.splice(i, 1);
      }
    }

    if (this.currentZone.isSeaZone) {
      this.updateBoats(dt);
      this.updateSeaKing(dt);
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
        bannerText: this.bannerText,
        rareBanner: this.rareBanner,
        bossBar: nearEvBoss
          ? { name: nearEvBoss.title, hp: nearEvBoss.hp, maxHp: nearEvBoss.maxHp, level: nearEvBoss.level }
          : boss
            ? { name: ENEMIES[boss.defId].name, hp: boss.hp, maxHp: boss.maxHp, level: ENEMIES[boss.defId].level }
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
        en.respawn -= dt;
        if (en.respawn <= 0) {
          en.alive = true;
          en.hp = en.maxHp;
          en.x = en.homeX;
          en.y = this.currentZone.groundY;
          en.frozen = 0;
          en.poisonTimer = 0;
          en.burnTimer = 0;
          en.bleedTimer = 0;
          en.vulnTimer = 0;
          en.blindTimer = 0;
          en.shockTimer = 0;
          en.armorBreakTimer = 0;
          en.defZeroTimer = 0;
          if (BOSS_DROP_TABLES[def.id]) {
            this.showBanner(`¡${def.name} ha reaparecido en su altar!`, 3.2);
          }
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
      if (!this.onShip && dist < 560 && Math.abs(this.py - en.y) < 260) {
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

        // Special Boss Attacks: East Blue + Grand Line (Devil Fruits, Signature Moves & Haki)
        if (def.isBoss) {
          en.specialCd -= dt;
          if (en.specialCd <= 0) {
            if (def.id === 'boss_higuma') {
              en.specialCd = 4.2;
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
            } else if (def.id === 'boss_morgan') {
              en.specialCd = 4.4;
              en.skillKind = 'axe_slam';
              en.skillMax = 0.8;
              en.skillAnim = 0.8;
              this.addText('¡Impacto de Hacha!', en.x, en.y - def.height - 28, '#e2e8f0', true);
              this.triggerShake(0.22, 6);
              this.spawnBurst(en.x + en.facing * 30, en.y - 12, '#cbd5e1', 16, 180);
              if (Math.abs(this.px - en.x) < 130 && Math.abs(this.py - en.y) < 90) {
                this.damagePlayer(Math.round(def.atk * 1.25), def.name, 'cut', true);
              }
            } else if (def.id === 'boss_buggy') {
              en.specialCd = 4.0;
              en.skillKind = 'bara_split';
              en.skillMax = 0.9;
              en.skillAnim = 0.9;
              this.addText('¡Festival Bara Bara!', en.x, en.y - def.height - 28, '#38bdf8', true);
              this.spawnBurst(en.x, en.y - 28, '#38bdf8', 16, 190);
              for (const dy of [-10, 6]) {
                this.projectiles.push({
                  x: en.x + en.facing * 24,
                  y: en.y - 26 + dy,
                  vx: en.facing * 390,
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
            } else if (def.id === 'boss_krieg') {
              en.specialCd = 4.0;
              en.skillKind = 'krieg_spear';
              en.skillMax = 0.78;
              en.skillAnim = 0.78;
              this.addText('¡Lanza Explosiva Haki!', en.x, en.y - def.height - 28, '#facc15', true);
              this.triggerShake(0.24, 6);
              this.spawnBurst(en.x + en.facing * 36, en.y - 26, '#c026d3', 14, 190);
              this.spawnBurst(en.x + en.facing * 42, en.y - 24, '#f97316', 14, 210);
              if (Math.abs(this.px - en.x) < 150 && Math.abs(this.py - en.y) < 100) {
                this.damagePlayer(Math.round(def.atk * 1.25), def.name, 'other', true);
              }
            } else if (def.id === 'boss_crocodile') {
              en.specialCd = 4.1;
              const roll = Math.random();
              if (roll < 0.2) {
                // Conqueror's Haki shockwave pulse!
                en.skillKind = 'haki_conq';
                en.skillMax = 0.95;
                en.skillAnim = 0.95;
                this.addText('¡Haki del Rey!', en.x, en.y - def.height - 28, '#ef4444', true);
                this.triggerShake(0.32, 9);
                this.spawnBurst(en.x, en.y - 30, '#dc2626', 20, 240);
                if (dist < 185) this.damagePlayer(Math.round(def.atk * 0.9), def.name, 'other', true);
              } else if (roll < 0.62) {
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
            }
          }
        }

        if (dist > 44 && !def.isRanged) {
          en.x = Math.max(z.startX + 40, Math.min(z.endX - 40, en.x + en.facing * def.speed * dt));
          en.walkPhase += dt * 7;
        } else if (dist <= 46) {
          en.atkCd -= dt;
          if (en.atkCd <= 0) {
            en.atkCd = def.isBoss ? 1.15 : 1.3;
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
      } else {
        const hd = en.homeX - en.x;
        if (Math.abs(hd) > 12) {
          en.facing = hd >= 0 ? 1 : -1;
          en.x += en.facing * def.speed * 0.55 * dt;
          en.walkPhase += dt * 5;
        }
      }
    }
  }

  private updateBoats(dt: number) {
    for (const b of this.boats) {
      if (b.hp <= 0) {
        b.respawn -= dt;
        if (b.respawn <= 0) b.hp = b.maxHp;
        continue;
      }
      b.x += b.dir * 65 * dt;
      if (b.x > b.maxX) b.dir = -1;
      if (b.x < b.minX) b.dir = 1;
      if (Math.abs(this.px - b.x) < 420) {
        b.atkCd -= dt;
        if (b.atkCd <= 0) {
          b.atkCd = 2.6;
          this.projectiles.push({
            x: b.x,
            y: SEA_Y - 14,
            vx: (this.px >= b.x ? 1 : -1) * 320,
            vy: -40,
            r: 8,
            color: '#ef4444',
            dmg: 22,
            crit: false,
            isAoe: false,
            isFreeze: false,
            isCannon: true,
            life: 1.5,
            fromEnemy: true,
          });
        }
      }
    }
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
          ? this.enemies.find((e) => e.id === this.discTargetId && e.alive)
          : undefined;
        if (!currentTarget) {
          this.discTargetId = null;
          if (effectiveMode === 'PROTECT') {
            const attacker = this.discLastAttackerId
              ? this.enemies.find((e) => e.id === this.discLastAttackerId && e.alive && Math.abs(e.x - this.px) < 480)
              : undefined;
            const near =
              attacker ||
              this.enemies
                .filter((e) => e.alive && Math.abs(e.x - this.px) < 400)
                .sort((a, b) => Math.abs(a.x - this.px) - Math.abs(b.x - this.px))[0];
            if (near) this.discTargetId = near.id;
          } else if (effectiveMode === 'ATTACK') {
            const near = this.enemies
              .filter((e) => e.alive && Math.abs(e.x - this.discX) < 760)
              .sort((a, b) => Math.abs(a.x - this.discX) - Math.abs(b.x - this.discX))[0];
            if (near) this.discTargetId = near.id;
          }
        }
      }
    }

    const target = this.discTargetId
      ? this.enemies.find((e) => e.id === this.discTargetId && e.alive)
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

      if (pr.fromEnemy) {
        if (Math.hypot(pr.x - this.px, pr.y - this.py) < 42) {
          this.damagePlayer(pr.dmg, pr.enemySource || 'Barco Pirata', pr.kind === 'normal' || !pr.isBossProj ? 'ranged' : 'other', Boolean(pr.isBossProj));
          this.projectiles.splice(i, 1);
          continue;
        }
      } else {
        let hit = false;
        if (
          this.seaKing.active &&
          this.seaKing.zoneId === this.currentZone.id &&
          Math.hypot(pr.x - this.seaKing.x, pr.y - (this.currentZone.groundY - 58)) < 92 + pr.r
        ) {
          this.damageSeaKing(pr.dmg, pr.crit, pr.color, pr.isCannon);
          hit = true;
        }
        if (!hit && pr.isCannon) {
          for (const b of this.boats) {
            if (b.hp > 0 && Math.abs(pr.x - b.x) < 58 && Math.abs(pr.y - SEA_Y) < 48) {
              b.hp -= pr.dmg;
              this.addText(`${pr.dmg}`, b.x, SEA_Y - 60, '#fbbf24', true);
              this.spawnBurst(pr.x, pr.y, '#f97316', 12, 160);
              hit = true;
              if (b.hp <= 0) {
                b.respawn = 20;
                this.showBanner('¡Hundiste un barco enemigo! +380 Berries');
                this.cb.onGainReward({ berries: 380, exp: 160, bounty: 400 });
              }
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
      for (const ev of this.worldEvents) {
        if (!ev.active || ev.kind === 'excursion' || ev.zoneId !== this.currentZone.id) continue;
        const ex = this.getWorldEventX(ev);
        if (Math.hypot(ex - cx, this.currentZone.groundY - 58 - cy) <= radius + 54) {
          this.hitWorldEvent(ev, dmg, crit, color);
          hitAny = true;
        }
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
    const effDef =
      en.defZeroTimer && en.defZeroTimer > 0
        ? 0
        : en.armorBreakTimer && en.armorBreakTimer > 0
          ? def.def * 0.55
          : def.def;
    let finalDmg = unblockable ? Math.max(10, Math.round(rawDmg)) : Math.max(5, Math.round(rawDmg - effDef * 0.45));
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
    en.hitFlash = 0.16;
    en.hitRecoil = 1.0;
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
    // 40ms Hit-stop on critical hits!
    if (crit) this.hitStopTimer = 0.04;
    this.spawnBurst(en.x, en.y - 24, freeze ? '#67e8f9' : color, 8, 120);
    this.addText(crit ? `${finalDmg}!` : `${finalDmg}`, en.x, en.y - def.height - 8, freeze ? '#67e8f9' : crit ? '#facc15' : '#ffffff', crit);
    if (en.hp <= 0) {
      en.alive = false;
      if (def.isBoss) this.hitStopTimer = 0.04;
      const dropTable = BOSS_DROP_TABLES[def.id];
      en.respawn = dropTable ? 60 : def.isBoss ? 24 : 9;
      this.spawnBurst(en.x, en.y - 26, def.accent, 22, 200);

      if (dropTable) {
        // Exact Boss Drop Table for Sir Crocodile, Dios Enel, Almirante Akainu!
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
            const isRare = entry.chance < 0.2;
            this.drops.push({
              id: `di_${Date.now()}_${Math.random()}`,
              x: en.x + spread,
              y: en.y - 10,
              vy: -210 - Math.random() * 50,
              kind: 'item',
              templateId: chosenId,
              qty: entry.qty || 1,
              visual: entry.chance < 0.3 ? 'chest' : 'bag',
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

            // Golden banner for rare drops (< 20%)!
            if (isRare) {
              this.rareBanner = {
                title: `¡DROP RARO DE ${def.name.toUpperCase()}!`,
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
        this.cb.onGainReward({ exp: awardedExp, bounty: dropTable.bounty, enemyKilledId: def.id });
        this.showBanner(`¡Derrotaste a ${def.name}! +${dropTable.bounty.toLocaleString('es-ES')} Bounty · Botín de clase variado`, 4.5);
        return;
      }

      const berryAmt = def.isBoss
        ? def.berries
        : Math.max(1, Math.round(def.berries * (0.55 + Math.random() * 0.9)));
      this.drops.push({ id: `d_${Date.now()}_${Math.random()}`, x: en.x, y: en.y - 10, vy: -180, kind: 'berry', amount: berryAmt, color: '#fbbf24', life: 24 });
      if (Math.random() < def.rubyChance) {
        this.drops.push({ id: `r_${Date.now()}_${Math.random()}`, x: en.x + 18, y: en.y - 10, vy: -220, kind: 'ruby', amount: def.isBoss ? 6 : 1, color: '#ef4444', life: 24 });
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
      // Zone bosses have a 20% chance to drop "Contrato de Grumete" to recruit first apprentice!
      if (def.isBoss && Math.random() < 0.2) {
        this.drops.push({
          id: `cg_${Date.now()}_${Math.random()}`,
          x: en.x + 26,
          y: en.y - 12,
          vy: -225,
          kind: 'item',
          templateId: 'contrato_grumete',
          visual: 'chest',
          color: '#38bdf8',
          life: 40,
        });
        this.showBanner('¡Un Contrato de Grumete cayó del jefe!', 3.8);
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
      this.cb.onGainReward({ exp: awardedExp, bounty: def.bounty, enemyKilledId: def.id });
      if (def.isBoss) this.showBanner(`¡Derrotaste a ${def.name}! Recompensa +${def.bounty.toLocaleString('es-ES')} B`);
    }
  }

  private defeatSeaKing() {
    this.seaKing.active = false;
    this.seaKing.aggro = false;
    this.seaKing.timerSec = 300;
    retroAudio.levelUp();
    this.triggerShake(0.45, 10);
    this.spawnRichBurst(this.seaKing.x, this.currentZone.groundY - 60, '#fbbf24', '#38bdf8', 36, 320);
    const tplId = Math.random() < 0.6 ? pickRandomDevilFruitTemplate(true) : rollBalancedBossGearDrop(90, true);
    this.cb.onGainReward({ berries: 9500, rubies: 40, exp: 3600, bounty: 35000, itemTemplateId: tplId });
    this.showBanner('¡VENCISTE AL REY MARINO COLOSAL! +฿9,500 · +40 Rubíes · Botín legendario.', 5.5);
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
      dr.vy += 650 * dt;
      dr.y += dr.vy * dt;
      const gy = this.currentZone.groundY - 8;
      if (dr.y > gy) {
        dr.y = gy;
        dr.vy = 0;
      }
      if (Math.hypot(this.px - dr.x, this.py - dr.y) < 42) {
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
      if (dr.templateId?.startsWith('fruta_')) {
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

    // Enemies + floating 60s altar respawn timer for defeated Grand Line bosses
    for (const en of this.enemies) {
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
        continue;
      }
      if (en.x < this.camX - 140 || en.x > this.camX + w + 140) continue;
      drawEnemySprite(ctx, ENEMIES[en.defId], en.x, en.y, en.facing, en.hp, en.maxHp, en.walkPhase, en.frozen, en.hitFlash, {
        idleTime: en.idleTime ?? this.time,
        hitRecoil: en.hitRecoil,
        attackAnim: en.attackAnim,
        skillAnim: en.skillAnim,
        skillMax: en.skillMax,
        skillKind: en.skillKind,
        obsFlash: en.obsFlash,
        logiaFlash: en.logiaFlash,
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
        const eDef = ENEMIES[en.defId];
        const by = en.y - eDef.height - 26;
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

    // Enemy Pirate Boats & Sea King World Boss — STRICTLY in Sea Zones (mar_1..mar_6), NEVER on land islands!
    if (curZ.isSeaZone) {
      for (const b of this.boats) {
        if (b.hp <= 0) continue;
        drawShipSprite(ctx, 2, b.x, SEA_Y, b.dir > 0 ? 1 : -1, true, this.time, 0.55);
        ctx.save();
        ctx.fillStyle = 'rgba(2,6,23,0.8)';
        ctx.fillRect(b.x - 36, SEA_Y - 76, 72, 9);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(b.x - 35, SEA_Y - 75, Math.max(2, 70 * (b.hp / b.maxHp)), 7);
        ctx.restore();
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

    // Remote Online Players in the SAME zone (wearing their real equipped gear!)
    if (this.settings.showOtherPlayers) {
      for (const rp of this.remotePlayers) {
        if (rp.zoneId !== curZ.id) continue;
        if (rp.x < this.camX - 120 || rp.x > this.camX + w + 120) continue;
        const syntheticEquip: PlayerData['equipment'] = {};
        (['arma', 'sombrero', 'abrigo', 'pantalon', 'botas', 'amuleto'] as EquipSlot[]).forEach((slot) => {
          const ev = rp.equipment?.[slot];
          if (ev) {
            syntheticEquip[slot] = {
              uid: `rp_${rp.id}_${slot}`,
              templateId: '',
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
          x: rp.x,
          y: rp.y,
          facing: rp.facing,
          walkPhase: rp.moving ? this.time * 9 : 0,
          moving: rp.moving,
          vy: 0,
          squashX: 1,
          squashY: 1,
          swingTimer: rp.swinging ? 0.16 : 0,
          combo: 1,
          invulnTimer: 0,
          armaduraActive: false,
          observacionCharges: 0,
          awakened: false,
          fruitAwakened: false,
          zActiveFruit: null,
          inWater: false,
          isSeparate: false,
          groundY: curZ.groundY,
          time: this.time,
          emote: this.settings.showEmotes && rp.emote && Date.now() < rp.emoteUntil ? rp.emote : null,
        });
        // Remote Captain Formación Dúo aura
        if (rp.isFused) {
          drawFusionAura(ctx, rp.x, rp.y, rp.fusedTier || 'NORMAL', this.time);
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
        if (this.settings.showRemoteNames) {
          ctx.save();
          ctx.font = 'bold 11px "Inter", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(2,6,23,0.75)';
          ctx.fillRect(rp.x - 48, rp.y - 84, 96, 16);
          ctx.fillStyle = '#38bdf8';
          ctx.fillText(`Nv.${rp.level} ${rp.name}`, rp.x, rp.y - 72);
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
      combo: this.combo,
      invulnTimer: this.invuln,
      armaduraActive: this.armaduraActive,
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

    // Fading Slash Trail Arcs (Game Feel)
    for (const tr of this.slashTrails) {
      ctx.save();
      const a = Math.max(0, tr.life / tr.maxLife);
      ctx.globalAlpha = a * 0.9;
      ctx.translate(tr.x, tr.y);
      ctx.scale(tr.facing, 1);
      ctx.strokeStyle = tr.color;
      ctx.lineWidth = 10 * a;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, tr.r, -Math.PI * 0.52, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4 * a;
      ctx.beginPath();
      ctx.arc(0, 0, tr.r + 2, -Math.PI * 0.44, Math.PI * 0.36);
      ctx.stroke();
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

    // Billowing royal/pirate cape behind boss
    ctx.fillStyle = isFlashing ? '#ffffff' : enraged ? '#991b1b' : ev.color;
    ctx.beginPath();
    ctx.moveTo(-18, -72 + breathe);
    ctx.lineTo(-34 - capeWave, -14);
    ctx.lineTo(-10 - capeWave * 0.5, -18);
    ctx.lineTo(14, -72 + breathe);
    ctx.closePath();
    ctx.fill();

    // Ambient theme back props (tentacles / lightning arcs / flames)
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

    // Swinging animated legs
    ctx.fillStyle = isFlashing ? '#e2e8f0' : '#0f172a';
    ctx.fillRect(-15 + walkSwing * 0.45, -24, 12, 24);
    ctx.fillRect(4 - walkSwing * 0.45, -24, 12, 24);
    ctx.fillStyle = ev.accent;
    ctx.fillRect(-16 + walkSwing * 0.45, -8, 14, 8);
    ctx.fillRect(3 - walkSwing * 0.45, -8, 14, 8);

    // Armored torso + breathing glowing core
    ctx.fillStyle = isFlashing ? '#ffffff' : '#0f172a';
    ctx.fillRect(-22, -70 + breathe, 44, 48);
    ctx.fillStyle = isFlashing ? '#ffffff' : ev.color;
    ctx.fillRect(-20, -64 + breathe, 40, 32);
    ctx.fillStyle = enraged ? '#fde047' : ev.accent;
    ctx.fillRect(-9, -56 + breathe, 18, 13);

    // Pauldrons / shoulders
    ctx.fillStyle = isFlashing ? '#ffffff' : ev.accent;
    ctx.fillRect(-32, -68 + breathe, 12, 16);
    ctx.fillRect(20, -68 + breathe, 12, 16);

    // Head + Crown / Horns
    ctx.fillStyle = isFlashing ? '#ffffff' : lowerTitle.includes('xebec') ? '#ddd6fe' : '#f8fafc';
    ctx.fillRect(-14, -92 + breathe, 28, 22);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-16, -98 + breathe, 32, 8);
    ctx.fillStyle = enraged ? '#ef4444' : ev.accent;
    ctx.fillRect(-18, -112 + breathe, 6, 16);
    ctx.fillRect(12, -112 + breathe, 6, 16);
    ctx.fillRect(-5, -110 + breathe, 10, 14);

    // Intense glowing anime eyes
    ctx.fillStyle = enraged ? '#fef08a' : isWorldBoss ? '#ef4444' : '#38bdf8';
    ctx.fillRect(-10, -84 + breathe, 7, 4);
    ctx.fillRect(3, -84 + breathe, 7, 4);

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
