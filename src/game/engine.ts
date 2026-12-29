import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CLASS_DEFS,
  DEVIL_FRUITS,
  ENEMY_SPAWNS,
  ENEMY_TEMPLATES,
  ISLAND_DEFS,
  NPC_DEFS,
  PET_DEFS,
  WATER_LEVEL,
  computeDerivedStats,
  getIslandAt,
  getPlayerAppearance,
  getTerrainHeight,
  isWaterDeep,
} from './data';
import {
  CharacterRig,
  ShipModel,
  applyCharacterAppearance,
  buildCharacterModel,
  buildCottage,
  buildDesertRuin,
  buildDock,
  buildForgeProp,
  buildMarineFortress,
  buildPalmTree,
  buildPetModel,
  buildShipModel,
} from './models';
import { createContactShadowTexture, createSailTexture, createWaterTexture } from './textures';
import {
  DuelState,
  EnemyBarHud,
  FloatingDamage,
  HudSnapshot,
  IslandId,
  NpcDef,
  PetId,
  PlayerSave,
  RemotePlayer,
  SkillDef,
} from './types';
import { soundEngine } from './audio';

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onPlayerEvent: (
    event:
      | { type: 'enemy_killed'; templateId: string; isBoss: boolean; exp: number; berries: number; bounty: number; gotRuby: boolean; gotStone: boolean }
      | { type: 'loot_collected'; kind: 'berry' | 'ruby' | 'stone'; amount: number }
      | { type: 'hp_mp_change'; hp: number; mp: number }
      | { type: 'island_enter'; islandId: IslandId }
      | { type: 'interact_npc'; npc: NpcDef }
      | { type: 'player_died' }
      | { type: 'duel_hit'; damage: number }
      | { type: 'position_sync'; x: number; y: number; z: number; angle: number; onShip: boolean },
  ) => void;
}

interface EnemyRuntime {
  id: string;
  templateId: string;
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  angle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  attackTimer: number;
  aoeTimer: number;
  aoeTelegraph: { active: boolean; x: number; z: number; radius: number; elapsed: number; duration: number; mesh: THREE.Mesh; fill: THREE.Mesh } | null;
  rig: CharacterRig;
  hitFlash: number;
  walkPhase: number;
  swingTimer: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
}

interface Projectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  damage: number;
  isCrit: boolean;
  color: string;
  life: number;
  isAoe: boolean;
  aoeRadius: number;
}

interface LootDrop {
  id: string;
  kind: 'berry' | 'ruby' | 'stone';
  amount: number;
  x: number;
  y: number;
  z: number;
  life: number;
  mesh: THREE.Mesh;
}

interface WorldDamage {
  id: string;
  text: string;
  wx: number;
  wy: number;
  wz: number;
  color: string;
  isCrit: boolean;
  life: number;
  maxLife: number;
}

const _v3 = new THREE.Vector3();
const _proj = new THREE.Vector3();

export class GranMarEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private playerRef: PlayerSave;
  private duelRef: DuelState | null = null;
  private remoteMap = new Map<string, RemotePlayer>();
  private remoteVisuals = new Map<string, { rig: CharacterRig; ship: ShipModel }>();

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private anisotropy = 1;
  private contactShadowTex!: THREE.CanvasTexture;
  private waterTex!: THREE.CanvasTexture;
  private waterMesh!: THREE.Mesh;

  private playerRig!: CharacterRig;
  private shipModel!: ShipModel;
  private petMesh: THREE.Group | null = null;
  private activePetId: PetId | null = null;
  private petPos = new THREE.Vector3(2, 2, 24);
  private shipPos = new THREE.Vector3(0, 0, 68);
  private shipAngle = Math.PI;
  private shipSpawned = true;
  private onShip = false;

  private px = 0;
  private py = 2;
  private pz = 26;
  private pAngle = Math.PI;
  private walkPhase = 0;
  private swingTimer = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private basicAtkCooldown = 0;
  private dashVelX = 0;
  private dashVelZ = 0;
  private dashTimer = 0;

  private cooldowns = new Map<string, number>();
  private buffTimer = 0;
  private buffType: 'ataque' | 'escudo' | 'velocidad' | null = null;
  private deepWaterTick = 0;
  private syncTimer = 0;
  private hudTimer = 0;
  private lastIslandId: IslandId | null = 'villa_inicio';
  private toast: { text: string; timer: number } | null = null;
  private bossWarning: string | null = null;

  private enemies: EnemyRuntime[] = [];
  private npcs: { def: NpcDef; rig: CharacterRig }[] = [];
  private particles: Particle[] = [];
  private projectiles: Projectile[] = [];
  private lootDrops: LootDrop[] = [];
  private damages: WorldDamage[] = [];

  private keys = new Set<string>();
  private camYaw = Math.PI;
  private camPitch = 0.56;
  private camDist = 21;
  private isDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private uiBlocked = false;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private sharedParticleGeo = new THREE.SphereGeometry(0.22, 6, 6);
  private sharedRingGeo = new THREE.RingGeometry(0.82, 1.0, 28);

  constructor(container: HTMLElement, initialPlayer: PlayerSave, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.playerRef = initialPlayer;
    this.px = initialPlayer.pos.x;
    this.pz = initialPlayer.pos.z;
    this.py = getTerrainHeight(this.px, this.pz);
    this.pAngle = initialPlayer.pos.angle || Math.PI;
    this.shipPos.set(0, WATER_LEVEL, 68);

    this.initRenderer();
    this.initWorld();
    this.bindEvents();
    this.startLoop();
  }

  public setUiBlocked(blocked: boolean) {
    this.uiBlocked = blocked;
  }

  public updatePlayerData(player: PlayerSave) {
    const classChanged = player.classId !== this.playerRef.classId;
    this.playerRef = player;
    const app = getPlayerAppearance(player);
    if (classChanged) {
      this.scene.remove(this.playerRig.root);
      this.playerRig = buildCharacterModel(player.classId, app, this.contactShadowTex, false);
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.scene.add(this.playerRig.root);
    } else {
      applyCharacterAppearance(this.playerRig, app);
    }

    // Sail color update
    this.shipModel.flagMat.color.set(player.ship.sailColor);
    const oldTex = this.shipModel.sailMat.map;
    this.shipModel.sailMat.map = createSailTexture(player.ship.sailColor, this.anisotropy);
    this.shipModel.sailMat.needsUpdate = true;
    oldTex?.dispose();

    // Active pet update
    if (player.activePet !== this.activePetId) {
      if (this.petMesh) {
        this.scene.remove(this.petMesh);
        this.petMesh = null;
      }
      this.activePetId = player.activePet;
      if (this.activePetId) {
        this.petMesh = buildPetModel(this.activePetId);
        this.petPos.set(this.px + 1.8, this.py + 1.2, this.pz - 1.5);
        this.petMesh.position.copy(this.petPos);
        this.scene.add(this.petMesh);
      }
    }
  }

  public setDuelState(duel: DuelState | null) {
    this.duelRef = duel;
  }

  public syncRemotePlayers(players: RemotePlayer[]) {
    const keep = new Set<string>();
    for (const p of players) {
      if (p.id === this.playerRef.id) continue;
      keep.add(p.id);
      this.remoteMap.set(p.id, p);
      let vis = this.remoteVisuals.get(p.id);
      if (!vis) {
        const rig = buildCharacterModel(p.classId, p.appearance, this.contactShadowTex, false);
        const ship = buildShipModel(p.shipColor || '#3b82f6', this.anisotropy);
        ship.root.visible = p.onShip;
        this.scene.add(rig.root, ship.root);
        vis = { rig, ship };
        this.remoteVisuals.set(p.id, vis);
      } else {
        applyCharacterAppearance(vis.rig, p.appearance);
      }
    }
    for (const [id, vis] of this.remoteVisuals) {
      if (!keep.has(id)) {
        this.scene.remove(vis.rig.root, vis.ship.root);
        this.remoteVisuals.delete(id);
        this.remoteMap.delete(id);
      }
    }
  }

  public showToast(text: string) {
    this.toast = { text, timer: 2.8 };
  }

  public triggerDamageText(text: string, color = '#f8fafc', isCrit = false) {
    this.spawnDamageText(text, this.px, this.py + 3.0, this.pz, color, isCrit);
  }

  public teleportToIsland(islandId: IslandId) {
    const isl = ISLAND_DEFS.find((i) => i.id === islandId);
    if (!isl) return;
    this.onShip = false;
    this.px = isl.dockPos.x * 0.92 + isl.centerX * 0.08;
    this.pz = isl.dockPos.z * 0.92 + isl.centerZ * 0.08;
    this.py = getTerrainHeight(this.px, this.pz);
    this.shipPos.set(isl.boatSpawn.x, WATER_LEVEL, isl.boatSpawn.z);
    this.shipAngle = isl.boatSpawn.angle;
    this.shipSpawned = true;
    this.lastIslandId = isl.id;
    this.showToast(`Arribaste a ${isl.name}`);
    this.callbacks.onPlayerEvent({ type: 'island_enter', islandId: isl.id });
    this.emitPositionSync();
  }

  public toggleShip() {
    if (this.onShip) {
      // Disembark onto nearest island dock if close, else swim
      let landed = false;
      for (const isl of ISLAND_DEFS) {
        const dDock = Math.hypot(this.shipPos.x - isl.dockPos.x, this.shipPos.z - isl.dockPos.z);
        const dCenter = Math.hypot(this.shipPos.x - isl.centerX, this.shipPos.z - isl.centerZ);
        if (dDock < 28 || dCenter < isl.radius + 14) {
          this.onShip = false;
          this.px = dDock < 28 ? isl.dockPos.x : this.shipPos.x + (isl.centerX - this.shipPos.x) * 0.25;
          this.pz = dDock < 28 ? isl.dockPos.z : this.shipPos.z + (isl.centerZ - this.shipPos.z) * 0.25;
          this.py = getTerrainHeight(this.px, this.pz);
          this.showToast(`Desembarcaste en ${isl.name}`);
          landed = true;
          break;
        }
      }
      if (!landed) {
        this.onShip = false;
        this.px = this.shipPos.x + 3;
        this.pz = this.shipPos.z;
        this.py = Math.max(WATER_LEVEL - 0.6, getTerrainHeight(this.px, this.pz));
        this.showToast('¡Cuidado con las aguas profundas!');
      }
      this.emitPositionSync();
      return;
    }

    // Summon ship near player / dock and board
    const nearDock = this.getNearDock();
    if (nearDock) {
      const isl = ISLAND_DEFS.find((i) => i.id === nearDock)!;
      this.shipPos.set(isl.boatSpawn.x, WATER_LEVEL, isl.boatSpawn.z);
      this.shipAngle = isl.boatSpawn.angle;
      this.shipSpawned = true;
      this.onShip = true;
      this.px = this.shipPos.x;
      this.pz = this.shipPos.z;
      this.py = WATER_LEVEL + 1.15;
      soundEngine.splash();
      this.showToast('¡Barco zarpando! Usa WASD para navegar.');
      this.emitPositionSync();
      return;
    }

    const dShip = Math.hypot(this.px - this.shipPos.x, this.pz - this.shipPos.z);
    if (dShip < 22 || isWaterDeep(this.px, this.pz)) {
      if (dShip >= 22) {
        this.shipPos.set(this.px, WATER_LEVEL, this.pz);
      }
      this.shipSpawned = true;
      this.onShip = true;
      this.px = this.shipPos.x;
      this.pz = this.shipPos.z;
      this.py = WATER_LEVEL + 1.15;
      soundEngine.splash();
      this.showToast('¡Abordaste tu barco pirata!');
      this.emitPositionSync();
    } else {
      this.showToast('Acércate a un muelle o al mar para invocar tu barco.');
    }
  }

  public performBasicAttack() {
    if (this.onShip || this.basicAtkCooldown > 0 || this.playerRef.hp <= 0) return;
    soundEngine.unlock();
    const cls = CLASS_DEFS[this.playerRef.classId];
    const derived = computeDerivedStats(this.playerRef);
    this.basicAtkCooldown = Math.max(0.24, 0.58 / derived.attackSpeed);
    this.swingTimer = 0.28;
    this.comboStep = (this.comboStep % 3) + 1;
    this.comboResetTimer = 1.6;

    const comboMult = this.comboStep === 3 ? 1.38 : this.comboStep === 2 ? 1.15 : 1.0;
    const buffMult = this.buffType === 'ataque' ? 1.35 : 1.0;
    const baseDmg = (cls.isRanged ? (cls.id === 'navegante' ? derived.elemAtk : derived.physAtk) : derived.physAtk) * comboMult * buffMult;
    const isCrit = Math.random() < derived.critChance;
    const finalDmg = Math.round(baseDmg * (isCrit ? 1.85 : 1.0));
    const fruitColor = this.playerRef.devilFruit ? DEVIL_FRUITS[this.playerRef.devilFruit].color : cls.accentColor;

    // Auto-face nearest enemy in front/range
    const target = this.findNearestEnemy(cls.attackRange + 5);
    if (target) {
      this.pAngle = Math.atan2(target.x - this.px, target.z - this.pz);
    }

    if (cls.isRanged) {
      soundEngine.shot();
      this.spawnProjectile(
        this.px + Math.sin(this.pAngle) * 1.1,
        this.py + 1.4,
        this.pz + Math.cos(this.pAngle) * 1.1,
        Math.sin(this.pAngle) * 28,
        0,
        Math.cos(this.pAngle) * 28,
        0.35,
        finalDmg,
        isCrit,
        fruitColor,
        0.8,
        false,
        2.5,
      );
      this.spawnBurst(this.px + Math.sin(this.pAngle) * 1.2, this.py + 1.4, this.pz + Math.cos(this.pAngle) * 1.2, fruitColor, 6, 4);
    } else {
      soundEngine.slash();
      this.spawnBurst(this.px + Math.sin(this.pAngle) * 2.0, this.py + 1.3, this.pz + Math.cos(this.pAngle) * 2.0, fruitColor, 10, 6);
      this.damageEnemiesInArea(this.px + Math.sin(this.pAngle) * 1.9, this.pz + Math.cos(this.pAngle) * 1.9, 3.3, finalDmg, isCrit, fruitColor);
      this.checkDuelHit(this.px, this.pz, cls.attackRange + 1, finalDmg);
    }
  }

  public useSkill(skill: SkillDef) {
    if (this.onShip || this.playerRef.hp <= 0) return;
    soundEngine.unlock();
    const cdLeft = this.cooldowns.get(skill.id) || 0;
    if (cdLeft > 0) {
      this.showToast(`${skill.name} en enfriamiento (${cdLeft.toFixed(1)}s)`);
      return;
    }
    if (this.playerRef.mp < skill.mpCost) {
      this.showToast('MP insuficiente para esta habilidad.');
      return;
    }

    const derived = computeDerivedStats(this.playerRef);
    let nextMp = Math.max(0, this.playerRef.mp - skill.mpCost);
    let nextHp = this.playerRef.hp;

    if (skill.healPct) {
      const healAmt = Math.round(derived.maxHp * skill.healPct);
      nextHp = Math.min(derived.maxHp, nextHp + healAmt);
      soundEngine.heal();
      this.spawnDamageText(`+${healAmt}`, this.px, this.py + 3.0, this.pz, '#34d399', false);
      this.spawnBurst(this.px, this.py + 1.2, this.pz, '#34d399', 14, 5);
    }

    this.callbacks.onPlayerEvent({ type: 'hp_mp_change', hp: nextHp, mp: nextMp });
    this.cooldowns.set(skill.id, skill.cooldown);

    if (skill.buffType && skill.buffDuration) {
      this.buffType = skill.buffType;
      this.buffTimer = skill.buffDuration;
      this.spawnBurst(this.px, this.py + 1.5, this.pz, skill.color, 16, 6);
      this.showToast(`${skill.name} activado (${skill.buffDuration}s)`);
    }

    if (skill.damageMult <= 0) return;

    const target = this.findNearestEnemy(skill.range + 4);
    if (target) {
      this.pAngle = Math.atan2(target.x - this.px, target.z - this.pz);
    }

    if (skill.dashDist) {
      this.dashVelX = Math.sin(this.pAngle) * skill.dashDist * 3.5;
      this.dashVelZ = Math.cos(this.pAngle) * skill.dashDist * 3.5;
      this.dashTimer = 0.24;
    }

    const buffMult = this.buffType === 'ataque' ? 1.35 : 1.0;
    const rawDmg =
      skill.damageType === 'elemental'
        ? derived.elemAtk * skill.damageMult
        : skill.damageType === 'hibrido'
          ? (derived.physAtk * 0.55 + derived.elemAtk * 0.6) * skill.damageMult
          : derived.physAtk * skill.damageMult;
    const isCrit = Math.random() < Math.min(0.85, derived.critChance + 0.14);
    const finalDmg = Math.round(rawDmg * buffMult * (isCrit ? 1.85 : 1.0));
    const skillColor = skill.color;

    soundEngine.skill(skill.damageType !== 'fisico');
    this.swingTimer = 0.36;

    if (skill.isProjectile) {
      this.spawnProjectile(
        this.px + Math.sin(this.pAngle) * 1.2,
        this.py + 1.5,
        this.pz + Math.cos(this.pAngle) * 1.2,
        Math.sin(this.pAngle) * 26,
        0,
        Math.cos(this.pAngle) * 26,
        0.65,
        finalDmg,
        isCrit,
        skillColor,
        0.95,
        Boolean(skill.isAoe),
        skill.radius,
      );
      this.spawnBurst(this.px + Math.sin(this.pAngle) * 1.5, this.py + 1.4, this.pz + Math.cos(this.pAngle) * 1.5, skillColor, 14, 7);
    } else {
      const cx = this.px + (skill.isAoe && skill.range > 5 ? Math.sin(this.pAngle) * 3.0 : Math.sin(this.pAngle) * 1.4);
      const cz = this.pz + (skill.isAoe && skill.range > 5 ? Math.cos(this.pAngle) * 3.0 : Math.cos(this.pAngle) * 1.4);
      this.spawnRingPulse(cx, getTerrainHeight(cx, cz) + 0.18, cz, skill.radius, skillColor);
      this.spawnBurst(cx, this.py + 1.3, cz, skillColor, 22, 9);
      this.damageEnemiesInArea(cx, cz, skill.radius, finalDmg, isCrit, skillColor);
      this.checkDuelHit(cx, cz, skill.radius + 1, finalDmg);
    }
  }

  public interactNearestNpc() {
    const npc = this.getNearNpc();
    if (npc) {
      this.callbacks.onPlayerEvent({ type: 'interact_npc', npc });
    } else if (this.getNearDock()) {
      this.toggleShip();
    }
  }

  private initRenderer() {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#7bc6eb');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2('#88cde9', 0.0042);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(56, w / h, 0.2, 650);

    // Three-point sunlit tropical rig
    const hemi = new THREE.HemisphereLight('#c4ecff', '#5f7a43', 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff4d4', 1.65);
    sun.position.set(85, 130, 65);
    sun.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.left = -95;
      sun.shadow.camera.right = 95;
      sun.shadow.camera.top = 95;
      sun.shadow.camera.bottom = -95;
      sun.shadow.camera.near = 20;
      sun.shadow.camera.far = 320;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#93c5fd', 0.45);
    rim.position.set(-80, 45, -90);
    this.scene.add(rim);

    this.contactShadowTex = createContactShadowTexture();
    this.waterTex = createWaterTexture(this.anisotropy);
  }

  private initWorld() {
    // Ocean plane extending to horizon
    const waterGeo = new THREE.PlaneGeometry(1100, 1100, 1, 1);
    const waterMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: '#1b99cc',
      roughness: 0.22,
      metalness: 0.32,
      transparent: true,
      opacity: 0.92,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.y = WATER_LEVEL;
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Subtle sandy ocean floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(1100, 1100),
      new THREE.MeshBasicMaterial({ color: '#073b5a' }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.2;
    this.scene.add(floor);

    // Build all 3 islands with vertex-colored procedural terrain
    for (const isl of ISLAND_DEFS) {
      const segs = 36;
      const size = (isl.radius + 14) * 2;
      const geo = new THREE.PlaneGeometry(size, size, segs, segs);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const c = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const wx = pos.getX(i) + isl.centerX;
        const wz = pos.getZ(i) + isl.centerZ;
        const wy = getTerrainHeight(wx, wz);
        pos.setY(i, wy);
        if (wy < -0.1) {
          c.set('#c9b27a');
        } else if (wy < 0.75) {
          c.set('#ead49e');
        } else if (isl.theme === 'villa') {
          c.set(wy > 1.7 ? '#3d8b46' : '#53a653');
        } else if (isl.theme === 'arena') {
          c.set(wy > 2.0 ? '#cf9b5a' : '#dfb374');
        } else {
          c.set(wy > 1.8 ? '#8a95a5' : '#a6b1be');
        }
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.03 }),
      );
      mesh.position.set(isl.centerX, 0, isl.centerZ);
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // Wooden dock
      const dock = buildDock(this.anisotropy);
      dock.position.set(isl.dockPos.x, 0, isl.dockPos.z);
      dock.rotation.y = isl.dockPos.angle;
      this.scene.add(dock);

      // Duel arena ring decal
      if (isl.duelZone) {
        const arenaMat = new THREE.MeshBasicMaterial({
          color: '#eab308',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(isl.duelZone.radius - 0.8, isl.duelZone.radius, 36), arenaMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(isl.duelZone.x, getTerrainHeight(isl.duelZone.x, isl.duelZone.z) + 0.14, isl.duelZone.z);
        this.scene.add(ring);
      }

      // Theme landmarks & props
      if (isl.theme === 'villa') {
        const cottage1 = buildCottage(this.anisotropy, '#b45309');
        cottage1.position.set(-18, getTerrainHeight(-18, 22), 22);
        cottage1.rotation.y = 0.5;
        const cottage2 = buildCottage(this.anisotropy, '#1d4ed8');
        cottage2.position.set(19, getTerrainHeight(19, 25), 25);
        cottage2.rotation.y = -0.6;
        const cottage3 = buildCottage(this.anisotropy, '#991b1b');
        cottage3.position.set(-22, getTerrainHeight(-22, 6), 6);
        cottage3.rotation.y = 1.1;
        const forge = buildForgeProp(this.anisotropy);
        forge.position.set(14, getTerrainHeight(14, 15), 15);
        this.scene.add(cottage1, cottage2, cottage3, forge);

        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const r = 34 + (i % 3) * 5.5;
          const tx = isl.centerX + Math.cos(a) * r;
          const tz = isl.centerZ + Math.sin(a) * r;
          const ty = getTerrainHeight(tx, tz);
          if (ty > 0.6) {
            const palm = buildPalmTree(0.85 + (i % 4) * 0.12);
            palm.position.set(tx, ty, tz);
            palm.rotation.y = a;
            this.scene.add(palm);
          }
        }
      } else if (isl.theme === 'arena') {
        const ruin = buildDesertRuin(this.anisotropy);
        ruin.position.set(isl.centerX + 8, getTerrainHeight(isl.centerX + 8, isl.centerZ - 4), isl.centerZ - 4);
        this.scene.add(ruin);
        const tent = buildCottage(this.anisotropy, '#d97706');
        tent.position.set(138, getTerrainHeight(138, 102), 102);
        tent.rotation.y = 2.1;
        this.scene.add(tent);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const tx = isl.centerX + Math.cos(a) * (36 + (i % 3) * 5);
          const tz = isl.centerZ + Math.sin(a) * (36 + (i % 3) * 5);
          const ty = getTerrainHeight(tx, tz);
          if (ty > 0.6) {
            const palm = buildPalmTree(0.9 + (i % 3) * 0.15);
            palm.position.set(tx, ty, tz);
            this.scene.add(palm);
          }
        }
      } else {
        const fort = buildMarineFortress(this.anisotropy);
        fort.position.set(isl.centerX - 10, getTerrainHeight(isl.centerX - 10, isl.centerZ - 14), isl.centerZ - 14);
        fort.rotation.y = 0.5;
        const forge = buildForgeProp(this.anisotropy);
        forge.position.set(-142, getTerrainHeight(-142, 110), 110);
        this.scene.add(fort, forge);
      }
    }

    // Distant volcanic sea stacks around the archipelago horizon
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#5c6672', roughness: 0.92, metalness: 0.04 });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 28);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const dist = 260 + (i % 4) * 32;
      dummy.position.set(Math.cos(a) * dist, 1.5, 45 + Math.sin(a) * dist);
      dummy.scale.set(9 + (i % 5) * 3, 7 + (i % 4) * 5, 9 + (i % 3) * 4);
      dummy.rotation.set(0.2 * i, i * 0.8, 0.1 * i);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
    rocks.computeBoundingSphere();
    this.scene.add(rocks);

    // NPCs
    for (const def of NPC_DEFS) {
      const rig = buildCharacterModel(
        def.role === 'herrero' ? 'pugilista' : def.role === 'mercader' ? 'navegante' : def.role === 'duelo' ? 'espadachin' : 'tirador',
        {
          weaponColor: def.accentColor,
          weaponUpgrade: def.role === 'herrero' ? 6 : 0,
          weaponRarity: 'raro',
          hatColor: def.accentColor,
          shirtColor: def.color,
          pantsColor: '#1e293b',
          bootsColor: '#451a03',
          hasAccessory: true,
          fruitColor: null,
          petId: null,
        },
        this.contactShadowTex,
        false,
      );
      const y = getTerrainHeight(def.x, def.z);
      rig.root.position.set(def.x, y, def.z);
      rig.root.rotation.y = def.angle;
      // Overhead golden marker diamond
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32),
        new THREE.MeshBasicMaterial({ color: '#fbbf24' }),
      );
      marker.position.y = 3.2;
      rig.root.add(marker);
      this.scene.add(rig.root);
      this.npcs.push({ def, rig });
    }

    // Enemies & Island Bosses
    ENEMY_SPAWNS.forEach((sp, idx) => {
      const tpl = ENEMY_TEMPLATES[sp.templateId];
      if (!tpl) return;
      const rig = buildCharacterModel(
        tpl.isBoss ? 'espadachin' : idx % 2 === 0 ? 'pugilista' : 'espadachin',
        {
          weaponColor: tpl.accentColor,
          weaponUpgrade: tpl.isBoss ? 8 : 0,
          weaponRarity: tpl.isBoss ? 'legendario' : 'comun',
          hatColor: tpl.isBoss ? tpl.color : null,
          shirtColor: tpl.color,
          pantsColor: '#1e293b',
          bootsColor: '#292524',
          hasAccessory: tpl.isBoss,
          fruitColor: tpl.isBoss ? tpl.aoeColor || '#ef4444' : null,
          petId: null,
        },
        this.contactShadowTex,
        true,
      );
      rig.root.scale.setScalar(tpl.scale);
      const y = getTerrainHeight(sp.x, sp.z);
      rig.root.position.set(sp.x, y, sp.z);
      this.scene.add(rig.root);
      this.enemies.push({
        id: `enemy_${idx}_${sp.templateId}`,
        templateId: sp.templateId,
        homeX: sp.x,
        homeZ: sp.z,
        x: sp.x,
        y,
        z: sp.z,
        angle: Math.random() * Math.PI * 2,
        hp: tpl.maxHp,
        maxHp: tpl.maxHp,
        alive: true,
        respawnTimer: 0,
        attackTimer: 1,
        aoeTimer: tpl.aoeCooldown || 6,
        aoeTelegraph: null,
        rig,
        hitFlash: 0,
        walkPhase: Math.random() * 6,
        swingTimer: 0,
      });
    });

    // Player rig
    this.playerRig = buildCharacterModel(
      this.playerRef.classId,
      getPlayerAppearance(this.playerRef),
      this.contactShadowTex,
      false,
    );
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.pAngle;
    this.scene.add(this.playerRig.root);

    // Player ship
    this.shipModel = buildShipModel(this.playerRef.ship.sailColor, this.anisotropy);
    this.shipModel.root.position.copy(this.shipPos);
    this.shipModel.root.rotation.y = this.shipAngle;
    this.scene.add(this.shipModel.root);

    if (this.playerRef.activePet) {
      this.activePetId = this.playerRef.activePet;
      this.petMesh = buildPetModel(this.activePetId);
      this.scene.add(this.petMesh);
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    const el = this.renderer.domElement;
    el.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    el.addEventListener('wheel', this.onWheel, { passive: true });
    el.addEventListener('contextmenu', this.onContextMenu);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.toLowerCase();
    this.keys.add(k);

    if (this.uiBlocked) return;
    if (k === ' ') {
      e.preventDefault();
      this.performBasicAttack();
    } else if (k === 'b') {
      this.toggleShip();
    } else if (k === 'f') {
      this.interactNearestNpc();
    } else if (['1', '2', '3', '4', '5'].includes(k)) {
      const idx = Number(k) - 1;
      const skill = CLASS_DEFS[this.playerRef.classId].skills[idx];
      if (skill) this.useSkill(skill);
    } else if (['q', 'e', 'r'].includes(k) && this.playerRef.devilFruit) {
      const map: Record<string, number> = { q: 0, e: 1, r: 2 };
      const skill = DEVIL_FRUITS[this.playerRef.devilFruit].skills[map[k]];
      if (skill) this.useSkill(skill);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private onMouseDown = (e: MouseEvent) => {
    soundEngine.unlock();
    if (e.button === 0 && !this.uiBlocked) {
      this.performBasicAttack();
    }
    this.isDragging = true;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private onMouseUp = () => {
    this.isDragging = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.25, 1.15);
  };

  private onWheel = (e: WheelEvent) => {
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.015, 10, 42);
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(0.08, this.clock.getDelta());
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private update(dt: number) {
    this.elapsed += dt;
    this.waterTex.offset.x += dt * 0.03;
    this.waterTex.offset.y += dt * 0.018;

    // Cooldowns & timers
    for (const [id, left] of this.cooldowns) {
      if (left <= dt) this.cooldowns.delete(id);
      else this.cooldowns.set(id, left - dt);
    }
    if (this.basicAtkCooldown > 0) this.basicAtkCooldown -= dt;
    if (this.swingTimer > 0) this.swingTimer -= dt;
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }
    if (this.buffTimer > 0) {
      this.buffTimer -= dt;
      if (this.buffTimer <= 0) this.buffType = null;
    }
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }

    this.updatePlayer(dt);
    this.updatePet(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);
    this.updateLoot(dt);
    this.updateRemoteVisuals(dt);
    this.updateCamera(dt);
    this.updateDamageTexts(dt);

    this.syncTimer += dt;
    if (this.syncTimer >= 0.14) {
      this.syncTimer = 0;
      this.emitPositionSync();
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.09) {
      this.hudTimer = 0;
      this.pushHud();
    }
  }

  private updatePlayer(dt: number) {
    const derived = computeDerivedStats(this.playerRef);
    let forward = 0;
    let strafe = 0;
    if (!this.uiBlocked) {
      if (this.keys.has('w') || this.keys.has('arrowup')) forward += 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) forward -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) strafe += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) strafe -= 1;
    }

    // Ship buoyancy animation
    this.shipModel.root.visible = this.shipSpawned;
    this.shipModel.root.position.y = WATER_LEVEL + Math.sin(this.elapsed * 2.1) * 0.22;
    this.shipModel.root.rotation.z = Math.sin(this.elapsed * 1.4) * 0.04;
    this.shipModel.root.rotation.x = Math.cos(this.elapsed * 1.6) * 0.03;

    if (this.onShip) {
      const shipSpeed = 16 + (this.playerRef.ship.speedTier - 1) * 3.8;
      if (strafe !== 0) {
        this.shipAngle -= strafe * 1.85 * dt;
      }
      if (forward !== 0) {
        const nx = THREE.MathUtils.clamp(this.shipPos.x + Math.sin(this.shipAngle) * forward * shipSpeed * dt, -245, 245);
        const nz = THREE.MathUtils.clamp(this.shipPos.z + Math.cos(this.shipAngle) * forward * shipSpeed * dt, -245, 245);
        // Prevent sailing over land centers
        if (getTerrainHeight(nx, nz) < 0.25) {
          this.shipPos.x = nx;
          this.shipPos.z = nz;
          if (Math.random() < 0.45) {
            this.spawnBurst(
              this.shipPos.x - Math.sin(this.shipAngle) * 4.4,
              0.25,
              this.shipPos.z - Math.cos(this.shipAngle) * 4.4,
              '#e0f2fe',
              1,
              2,
            );
          }
        }
      }
      this.shipModel.root.position.x = this.shipPos.x;
      this.shipModel.root.position.z = this.shipPos.z;
      this.shipModel.root.rotation.y = this.shipAngle;

      this.px = this.shipPos.x;
      this.pz = this.shipPos.z;
      this.py = this.shipModel.root.position.y + 1.12;
      this.pAngle = this.shipAngle;
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.root.rotation.y = this.pAngle;
      this.animateCharacterRig(this.playerRig, 0, 0, dt);
      return;
    }

    // Dash impulse
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.px = THREE.MathUtils.clamp(this.px + this.dashVelX * dt, -245, 245);
      this.pz = THREE.MathUtils.clamp(this.pz + this.dashVelZ * dt, -245, 245);
    }

    let moving = 0;
    if (forward !== 0 || strafe !== 0) {
      const fx = -Math.sin(this.camYaw);
      const fz = -Math.cos(this.camYaw);
      const rx = Math.cos(this.camYaw);
      const rz = -Math.sin(this.camYaw);
      let mx = fx * forward + rx * strafe;
      let mz = fz * forward + rz * strafe;
      const len = Math.hypot(mx, mz) || 1;
      mx /= len;
      mz /= len;
      const speed = derived.moveSpeed * (this.buffType === 'velocidad' ? 1.32 : 1.0);
      this.px = THREE.MathUtils.clamp(this.px + mx * speed * dt, -245, 245);
      this.pz = THREE.MathUtils.clamp(this.pz + mz * speed * dt, -245, 245);
      this.pAngle = Math.atan2(mx, mz);
      moving = 1;
    }

    const groundY = getTerrainHeight(this.px, this.pz);
    const inDeep = isWaterDeep(this.px, this.pz);
    this.py = inDeep ? WATER_LEVEL - 0.55 + Math.sin(this.elapsed * 4) * 0.12 : groundY;
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.pAngle;

    this.walkPhase += moving * dt * 11;
    this.animateCharacterRig(this.playerRig, moving, this.swingTimer, dt);
    this.playerRig.fruitAura.rotation.z += dt * 1.8;

    // Classic Devil Fruit weakness in deep water!
    if (inDeep) {
      this.deepWaterTick += dt;
      if (this.deepWaterTick >= 0.65) {
        this.deepWaterTick = 0;
        const hasFruit = Boolean(this.playerRef.devilFruit);
        const hpLoss = hasFruit ? Math.max(14, Math.round(derived.maxHp * 0.085)) : Math.round(derived.maxHp * 0.015);
        const mpLoss = hasFruit ? 10 : 2;
        const nextHp = Math.max(0, this.playerRef.hp - hpLoss);
        const nextMp = Math.max(0, this.playerRef.mp - mpLoss);
        this.callbacks.onPlayerEvent({ type: 'hp_mp_change', hp: nextHp, mp: nextMp });
        soundEngine.splash();
        this.spawnBurst(this.px, 0.25, this.pz, '#bae6fd', 6, 4);
        this.spawnDamageText(hasFruit ? `-${hpLoss} Agua` : `-${hpLoss}`, this.px, this.py + 2.8, this.pz, '#38bdf8', hasFruit);
        if (nextHp <= 0) this.callbacks.onPlayerEvent({ type: 'player_died' });
      }
    } else {
      this.deepWaterTick = 0;
      // Gentle MP/HP regen on land when safe
      if (Math.random() < dt * 0.6 && (this.playerRef.mp < derived.maxMp || this.playerRef.hp < derived.maxHp)) {
        const nextMp = Math.min(derived.maxMp, this.playerRef.mp + 2);
        const nextHp = Math.min(derived.maxHp, this.playerRef.hp + 1);
        if (nextMp !== this.playerRef.mp || nextHp !== this.playerRef.hp) {
          this.callbacks.onPlayerEvent({ type: 'hp_mp_change', hp: nextHp, mp: nextMp });
        }
      }
    }

    // Track entering new islands for quests
    const isl = getIslandAt(this.px, this.pz);
    if (isl && isl.id !== this.lastIslandId) {
      this.lastIslandId = isl.id;
      this.showToast(`Entraste en ${isl.name}`);
      this.callbacks.onPlayerEvent({ type: 'island_enter', islandId: isl.id });
    }
  }

  private updatePet(dt: number) {
    if (!this.petMesh || !this.activePetId) return;
    const petDef = PET_DEFS[this.activePetId];
    // Find nearest loot within pet magnet range
    let targetX = this.px - Math.sin(this.pAngle) * 1.9 + Math.cos(this.pAngle) * 1.4;
    let targetZ = this.pz - Math.cos(this.pAngle) * 1.9 - Math.sin(this.pAngle) * 1.4;
    let targetY = this.py + (this.activePetId === 'loro_dorado' || this.activePetId === 'mini_kraken' ? 1.9 + Math.sin(this.elapsed * 4.5) * 0.25 : 0.1);

    let closestDrop: LootDrop | null = null;
    let bestD = petDef.lootRange;
    for (const drop of this.lootDrops) {
      const d = Math.hypot(drop.x - this.px, drop.z - this.pz);
      if (d < bestD) {
        bestD = d;
        closestDrop = drop;
      }
    }
    if (closestDrop) {
      targetX = closestDrop.x;
      targetZ = closestDrop.z;
      targetY = closestDrop.y + 0.4;
    }

    this.petPos.x = THREE.MathUtils.damp(this.petPos.x, targetX, 6.2, dt);
    this.petPos.y = THREE.MathUtils.damp(this.petPos.y, targetY, 6.2, dt);
    this.petPos.z = THREE.MathUtils.damp(this.petPos.z, targetZ, 6.2, dt);
    this.petMesh.position.copy(this.petPos);
    this.petMesh.rotation.y = Math.atan2(targetX - this.petPos.x, targetZ - this.petPos.z);

    if (closestDrop && Math.hypot(this.petPos.x - closestDrop.x, this.petPos.z - closestDrop.z) < 1.3) {
      this.collectLoot(closestDrop);
    }
  }

  private updateEnemies(dt: number) {
    this.bossWarning = null;
    for (const en of this.enemies) {
      const tpl = ENEMY_TEMPLATES[en.templateId];
      if (!en.alive) {
        en.respawnTimer -= dt;
        if (en.respawnTimer <= 0) {
          en.alive = true;
          en.hp = en.maxHp;
          en.x = en.homeX;
          en.z = en.homeZ;
          en.y = getTerrainHeight(en.x, en.z);
          en.rig.root.position.set(en.x, en.y, en.z);
          en.rig.root.visible = true;
        }
        continue;
      }

      if (en.swingTimer > 0) en.swingTimer -= dt;
      if (en.hitFlash > 0) {
        en.hitFlash -= dt;
        en.rig.shirtMat.emissive.set(en.hitFlash > 0 ? '#ffffff' : '#000000');
        en.rig.shirtMat.emissiveIntensity = en.hitFlash > 0 ? 0.65 : 0;
      }

      // Boss telegraphed AoE attack
      if (en.aoeTelegraph && en.aoeTelegraph.active) {
        const tg = en.aoeTelegraph;
        tg.elapsed += dt;
        const p = Math.min(1, tg.elapsed / tg.duration);
        tg.fill.scale.setScalar(Math.max(0.05, p));
        this.bossWarning = `¡${tpl.name} prepara ataque en área! Aléjate del círculo.`;
        if (tg.elapsed >= tg.duration) {
          this.spawnBurst(tg.x, getTerrainHeight(tg.x, tg.z) + 1.0, tg.z, tpl.aoeColor || '#ef4444', 28, 12);
          const dPlayer = Math.hypot(this.px - tg.x, this.pz - tg.z);
          if (!this.onShip && dPlayer <= tg.radius && this.playerRef.hp > 0) {
            this.applyDamageToPlayer(Math.round(tpl.atk * 1.9), tpl.name);
          }
          this.scene.remove(tg.mesh, tg.fill);
          tg.mesh.geometry.dispose();
          (tg.mesh.material as THREE.Material).dispose();
          tg.fill.geometry.dispose();
          (tg.fill.material as THREE.Material).dispose();
          en.aoeTelegraph = null;
        }
      }

      const dPlayer = Math.hypot(this.px - en.x, this.pz - en.z);
      const dHome = Math.hypot(en.x - en.homeX, en.z - en.homeZ);
      let moving = 0;

      if (!this.onShip && dPlayer < tpl.aggroRange && dHome < 32 && this.playerRef.hp > 0) {
        en.angle = Math.atan2(this.px - en.x, this.pz - en.z);
        if (dPlayer > tpl.attackRange) {
          const nx = en.x + Math.sin(en.angle) * tpl.speed * dt;
          const nz = en.z + Math.cos(en.angle) * tpl.speed * dt;
          if (!isWaterDeep(nx, nz)) {
            en.x = nx;
            en.z = nz;
            moving = 1;
          }
        } else {
          en.attackTimer -= dt;
          if (en.attackTimer <= 0) {
            en.attackTimer = tpl.isBoss ? 1.55 : 1.4;
            en.swingTimer = 0.28;
            this.applyDamageToPlayer(tpl.atk, tpl.name);
          }
        }

        // Boss triggers telegraphed ground AoE
        if (tpl.isBoss && tpl.aoeRadius && !en.aoeTelegraph) {
          en.aoeTimer -= dt;
          if (en.aoeTimer <= 0) {
            en.aoeTimer = tpl.aoeCooldown || 6.0;
            const tx = this.px;
            const tz = this.pz;
            const ty = getTerrainHeight(tx, tz) + 0.16;
            const ringMesh = new THREE.Mesh(
              new THREE.RingGeometry(tpl.aoeRadius - 0.5, tpl.aoeRadius, 36),
              new THREE.MeshBasicMaterial({
                color: tpl.aoeColor || '#ef4444',
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.9,
                polygonOffset: true,
                polygonOffsetFactor: -1,
              }),
            );
            ringMesh.rotation.x = -Math.PI / 2;
            ringMesh.position.set(tx, ty, tz);

            const fillMesh = new THREE.Mesh(
              new THREE.CircleGeometry(tpl.aoeRadius, 32),
              new THREE.MeshBasicMaterial({
                color: tpl.aoeColor || '#ef4444',
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.34,
                depthWrite: false,
              }),
            );
            fillMesh.rotation.x = -Math.PI / 2;
            fillMesh.position.set(tx, ty - 0.02, tz);
            fillMesh.scale.setScalar(0.05);
            this.scene.add(ringMesh, fillMesh);
            en.aoeTelegraph = { active: true, x: tx, z: tz, radius: tpl.aoeRadius, elapsed: 0, duration: 1.55, mesh: ringMesh, fill: fillMesh };
          }
        }
      } else if (dHome > 2.2) {
        en.angle = Math.atan2(en.homeX - en.x, en.homeZ - en.z);
        en.x += Math.sin(en.angle) * tpl.speed * 0.7 * dt;
        en.z += Math.cos(en.angle) * tpl.speed * 0.7 * dt;
        moving = 1;
      }

      en.y = getTerrainHeight(en.x, en.z);
      en.rig.root.position.set(en.x, en.y, en.z);
      en.rig.root.rotation.y = en.angle;
      en.walkPhase += moving * dt * 8.5;
      this.animateCharacterRig(en.rig, moving, en.swingTimer, dt, en.walkPhase);
    }
  }

  private applyDamageToPlayer(rawAtk: number, sourceName: string) {
    const derived = computeDerivedStats(this.playerRef);
    if (Math.random() < derived.evasion) {
      this.spawnDamageText('Esquiva', this.px, this.py + 2.8, this.pz, '#93c5fd', false);
      return;
    }
    const shieldMult = this.buffType === 'escudo' ? 0.6 : 1.0;
    const dmg = Math.max(3, Math.round((rawAtk - derived.defense * 0.38) * shieldMult));
    const nextHp = Math.max(0, this.playerRef.hp - dmg);
    this.callbacks.onPlayerEvent({ type: 'hp_mp_change', hp: nextHp, mp: this.playerRef.mp });
    this.spawnDamageText(`-${dmg}`, this.px, this.py + 2.7, this.pz, '#f87171', false);
    if (nextHp <= 0) {
      this.showToast(`Caíste derrotado por ${sourceName}. Volviendo a Villa Inicio.`);
      this.onShip = false;
      this.px = 0;
      this.pz = 26;
      this.py = getTerrainHeight(0, 26);
      this.callbacks.onPlayerEvent({ type: 'player_died' });
    }
  }

  private damageEnemiesInArea(cx: number, cz: number, radius: number, damage: number, isCrit: boolean, color: string) {
    let hitAny = false;
    for (const en of this.enemies) {
      if (!en.alive) continue;
      const tpl = ENEMY_TEMPLATES[en.templateId];
      const d = Math.hypot(en.x - cx, en.z - cz);
      if (d <= radius + (tpl.isBoss ? 1.5 : 0.6)) {
        const finalDmg = Math.max(4, Math.round(damage - tpl.def * 0.35));
        en.hp = Math.max(0, en.hp - finalDmg);
        en.hitFlash = 0.14;
        hitAny = true;
        this.spawnDamageText(isCrit ? `${finalDmg}!` : `${finalDmg}`, en.x, en.y + 2.6 * tpl.scale, en.z, isCrit ? '#facc15' : '#ffffff', isCrit);
        this.spawnBurst(en.x, en.y + 1.4, en.z, color, 8, 6);
        if (en.hp <= 0) {
          this.killEnemy(en);
        }
      }
    }
    if (hitAny) soundEngine.hit(isCrit);
  }

  private checkDuelHit(cx: number, cz: number, radius: number, damage: number) {
    if (!this.duelRef || !this.duelRef.active) return;
    const opp = this.remoteMap.get(this.duelRef.opponentId);
    if (!opp) return;
    if (Math.hypot(opp.x - cx, opp.z - cz) <= radius + 1.2) {
      this.callbacks.onPlayerEvent({ type: 'duel_hit', damage });
      this.spawnDamageText(`PvP ${damage}`, opp.x, opp.y + 2.8, opp.z, '#e879f9', true);
    }
  }

  private killEnemy(en: EnemyRuntime) {
    const tpl = ENEMY_TEMPLATES[en.templateId];
    en.alive = false;
    en.respawnTimer = tpl.respawnSec;
    en.rig.root.visible = false;
    if (en.aoeTelegraph) {
      this.scene.remove(en.aoeTelegraph.mesh, en.aoeTelegraph.fill);
      en.aoeTelegraph = null;
    }
    this.spawnBurst(en.x, en.y + 1.4, en.z, tpl.accentColor, 20, 9);

    const gotRuby = Math.random() < tpl.rubyChance;
    const gotStone = Math.random() < tpl.stoneChance;

    // Spawn physical loot orbs for Pet auto-pickup or player walk-over
    this.spawnLootDrop('berry', tpl.berryReward, en.x + (Math.random() - 0.5) * 2.2, en.z + (Math.random() - 0.5) * 2.2);
    if (gotRuby) this.spawnLootDrop('ruby', tpl.isBoss ? 5 : 1, en.x + 1.1, en.z - 0.8);
    if (gotStone) this.spawnLootDrop('stone', tpl.isBoss ? 2 : 1, en.x - 1.1, en.z + 0.8);

    this.callbacks.onPlayerEvent({
      type: 'enemy_killed',
      templateId: en.templateId,
      isBoss: tpl.isBoss,
      exp: tpl.expReward,
      berries: 0, // Collected via loot drop or instant bonus if no pet
      bounty: tpl.bountyReward,
      gotRuby: false,
      gotStone: false,
    });
    if (tpl.isBoss) {
      this.showToast(`¡Jefe derrotado: ${tpl.name}! Recompensa +${tpl.bountyReward.toLocaleString('es-ES')} B`);
    }
  }

  private spawnLootDrop(kind: 'berry' | 'ruby' | 'stone', amount: number, x: number, z: number) {
    const color = kind === 'berry' ? '#fbbf24' : kind === 'ruby' ? '#ef4444' : '#38bdf8';
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(kind === 'berry' ? 0.34 : 0.38),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.75, metalness: 0.7, roughness: 0.2 }),
    );
    const y = getTerrainHeight(x, z) + 0.55;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.lootDrops.push({ id: `loot_${Date.now()}_${Math.random()}`, kind, amount, x, y, z, life: 28, mesh });
  }

  private collectLoot(drop: LootDrop) {
    this.scene.remove(drop.mesh);
    drop.mesh.geometry.dispose();
    (drop.mesh.material as THREE.Material).dispose();
    this.lootDrops = this.lootDrops.filter((d) => d.id !== drop.id);
    soundEngine.coin();
    this.callbacks.onPlayerEvent({ type: 'loot_collected', kind: drop.kind, amount: drop.amount });
    const label = drop.kind === 'berry' ? `+${drop.amount} B` : drop.kind === 'ruby' ? `+${drop.amount} Rubí` : `+${drop.amount} Piedra`;
    const color = drop.kind === 'berry' ? '#fbbf24' : drop.kind === 'ruby' ? '#f87171' : '#38bdf8';
    this.spawnDamageText(label, drop.x, drop.y + 1.0, drop.z, color, false);
  }

  private updateLoot(dt: number) {
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const d = this.lootDrops[i];
      d.life -= dt;
      d.mesh.rotation.y += dt * 2.5;
      d.mesh.position.y = d.y + Math.sin(this.elapsed * 4 + i) * 0.14;
      if (Math.hypot(this.px - d.x, this.pz - d.z) < 2.8) {
        this.collectLoot(d);
        continue;
      }
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        d.mesh.geometry.dispose();
        (d.mesh.material as THREE.Material).dispose();
        this.lootDrops.splice(i, 1);
      }
    }
  }

  private spawnProjectile(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    radius: number,
    damage: number,
    isCrit: boolean,
    color: string,
    life: number,
    isAoe: boolean,
    aoeRadius: number,
  ) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 10, 8),
      new THREE.MeshBasicMaterial({ color }),
    );
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.projectiles.push({ mesh, x, y, z, vx, vy, vz, radius, damage, isCrit, color, life, isAoe, aoeRadius });
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      pr.mesh.position.set(pr.x, pr.y, pr.z);

      let hit = false;
      for (const en of this.enemies) {
        if (!en.alive) continue;
        const tpl = ENEMY_TEMPLATES[en.templateId];
        if (Math.hypot(en.x - pr.x, en.z - pr.z) <= pr.radius + (tpl.isBoss ? 2.0 : 1.0)) {
          hit = true;
          break;
        }
      }
      if (hit) {
        this.spawnBurst(pr.x, pr.y, pr.z, pr.color, 14, 7);
        this.damageEnemiesInArea(pr.x, pr.z, pr.isAoe ? pr.aoeRadius : 2.2, pr.damage, pr.isCrit, pr.color);
        this.checkDuelHit(pr.x, pr.z, pr.isAoe ? pr.aoeRadius : 2.2, pr.damage);
      }
      if (hit || pr.life <= 0) {
        this.scene.remove(pr.mesh);
        pr.mesh.geometry.dispose();
        (pr.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number, speed: number) {
    if (this.particles.length > 140) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(this.sharedParticleGeo, mat);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.7) * speed;
      const s = 0.65 + Math.random() * 0.85;
      mesh.scale.setScalar(s);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: (0.4 + Math.random() * 1.1) * speed * 0.55,
        vz: Math.sin(a) * spd,
        life: 0.42 + Math.random() * 0.28,
        maxLife: 0.68,
        scale0: s,
      });
    }
  }

  private spawnRingPulse(x: number, y: number, z: number, radius: number, color: string) {
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false });
    const mesh = new THREE.Mesh(this.sharedRingGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(radius);
    this.scene.add(mesh);
    this.particles.push({ mesh, vx: 0, vy: 0.2, vz: 0, life: 0.42, maxLife: 0.42, scale0: radius });
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.mesh.geometry === this.sharedParticleGeo) {
        p.vy -= 14 * dt;
      }
      const ratio = p.life / p.maxLife;
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
      if (p.mesh.geometry === this.sharedParticleGeo) {
        p.mesh.scale.setScalar(p.scale0 * ratio);
      }
    }
  }

  private updateRemoteVisuals(dt: number) {
    for (const [id, p] of this.remoteMap) {
      const vis = this.remoteVisuals.get(id);
      if (!vis) continue;
      vis.rig.root.position.x = THREE.MathUtils.damp(vis.rig.root.position.x, p.x, 10, dt);
      vis.rig.root.position.y = THREE.MathUtils.damp(vis.rig.root.position.y, p.y, 10, dt);
      vis.rig.root.position.z = THREE.MathUtils.damp(vis.rig.root.position.z, p.z, 10, dt);
      vis.rig.root.rotation.y = p.angle;
      vis.ship.root.visible = p.onShip;
      if (p.onShip) {
        vis.ship.root.position.set(vis.rig.root.position.x, WATER_LEVEL + Math.sin(this.elapsed * 2) * 0.2, vis.rig.root.position.z);
        vis.ship.root.rotation.y = p.angle;
      }
    }
  }

  private animateCharacterRig(rig: CharacterRig, moving: number, swing: number, _dt: number, phase = this.walkPhase) {
    const legSwing = Math.sin(phase) * 0.55 * moving;
    rig.leftLeg.rotation.x = legSwing;
    rig.rightLeg.rotation.x = -legSwing;
    rig.leftArm.rotation.x = -legSwing * 0.7;
    if (swing > 0) {
      rig.rightArm.rotation.x = -1.6 + Math.sin(swing * 18) * 1.1;
      rig.body.rotation.y = 0.25;
    } else {
      rig.rightArm.rotation.x = legSwing * 0.7;
      rig.body.rotation.y = 0;
    }
  }

  private updateCamera(dt: number) {
    const dist = this.onShip ? this.camDist + 10 : this.camDist;
    const tx = this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist;
    const ty = this.py + Math.sin(this.camPitch) * dist + 2.4;
    const tz = this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, tx, 8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, ty, 8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, tz, 8, dt);
    _v3.set(this.px, this.py + 2.1, this.pz);
    this.camera.lookAt(_v3);
  }

  private spawnDamageText(text: string, wx: number, wy: number, wz: number, color: string, isCrit: boolean) {
    this.damages.push({
      id: `d_${Date.now()}_${Math.random()}`,
      text,
      wx: wx + (Math.random() - 0.5) * 0.8,
      wy,
      wz,
      color,
      isCrit,
      life: 1.0,
      maxLife: 1.0,
    });
    if (this.damages.length > 24) this.damages.shift();
  }

  private updateDamageTexts(dt: number) {
    for (let i = this.damages.length - 1; i >= 0; i--) {
      const d = this.damages[i];
      d.life -= dt;
      d.wy += dt * 1.9;
      if (d.life <= 0) this.damages.splice(i, 1);
    }
  }

  private findNearestEnemy(maxRange: number): EnemyRuntime | null {
    let best: EnemyRuntime | null = null;
    let bestD = maxRange;
    for (const en of this.enemies) {
      if (!en.alive) continue;
      const d = Math.hypot(en.x - this.px, en.z - this.pz);
      if (d < bestD) {
        bestD = d;
        best = en;
      }
    }
    return best;
  }

  private getNearDock(): IslandId | null {
    for (const isl of ISLAND_DEFS) {
      if (Math.hypot(this.px - isl.dockPos.x, this.pz - isl.dockPos.z) < 16) {
        return isl.id;
      }
    }
    return null;
  }

  private getNearNpc(): NpcDef | null {
    let best: NpcDef | null = null;
    let bestD = 7.2;
    for (const n of this.npcs) {
      const d = Math.hypot(this.px - n.def.x, this.pz - n.def.z);
      if (d < bestD) {
        bestD = d;
        best = n.def;
      }
    }
    return best;
  }

  private emitPositionSync() {
    this.callbacks.onPlayerEvent({
      type: 'position_sync',
      x: this.px,
      y: this.py,
      z: this.pz,
      angle: this.pAngle,
      onShip: this.onShip,
    });
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number; visible: boolean } {
    _proj.set(wx, wy, wz);
    _proj.project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const visible = _proj.z >= -1 && _proj.z <= 1;
    return {
      x: (_proj.x * 0.5 + 0.5) * w,
      y: (-_proj.y * 0.5 + 0.5) * h,
      visible,
    };
  }

  private pushHud() {
    const derived = computeDerivedStats(this.playerRef);
    const isl = getIslandAt(this.px, this.pz);
    const cdObj: Record<string, number> = {};
    for (const [k, v] of this.cooldowns) cdObj[k] = v;

    const damageTexts: FloatingDamage[] = [];
    for (const d of this.damages) {
      const s = this.projectToScreen(d.wx, d.wy, d.wz);
      if (s.visible) {
        damageTexts.push({ id: d.id, text: d.text, x: s.x, y: s.y, color: d.color, isCrit: d.isCrit, ts: d.life });
      }
    }

    const enemyBars: EnemyBarHud[] = [];
    for (const en of this.enemies) {
      if (!en.alive) continue;
      const dist = Math.hypot(en.x - this.px, en.z - this.pz);
      if (dist > 36) continue;
      const tpl = ENEMY_TEMPLATES[en.templateId];
      const s = this.projectToScreen(en.x, en.y + (tpl.isBoss ? 4.8 : 2.9), en.z);
      if (s.visible) {
        enemyBars.push({
          id: en.id,
          name: tpl.name,
          level: tpl.level,
          hp: en.hp,
          maxHp: en.maxHp,
          isBoss: tpl.isBoss,
          x: s.x,
          y: s.y,
          inRange: dist < 16,
        });
      }
    }

    this.callbacks.onHudUpdate({
      hp: this.playerRef.hp,
      maxHp: derived.maxHp,
      mp: this.playerRef.mp,
      maxMp: derived.maxMp,
      inDeepWater: !this.onShip && isWaterDeep(this.px, this.pz),
      onShip: this.onShip,
      nearDock: this.getNearDock(),
      nearNpc: this.getNearNpc(),
      currentZoneName: isl ? isl.name : 'Mar Abierto',
      cooldowns: cdObj,
      comboStep: this.comboStep,
      activeBuff: this.buffType ? `${this.buffType.toUpperCase()} ${Math.ceil(this.buffTimer)}s` : null,
      bossWarning: this.bossWarning,
      damageTexts,
      enemyBars,
      playerPos: { x: this.px, z: this.pz, angle: this.pAngle },
      shipPos: { x: this.shipPos.x, z: this.shipPos.z, visible: this.shipSpawned },
      toast: this.toast?.text || null,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    const el = this.renderer.domElement;
    el.removeEventListener('mousedown', this.onMouseDown);
    el.removeEventListener('wheel', this.onWheel);
    el.removeEventListener('contextmenu', this.onContextMenu);
    if (el.parentNode) el.parentNode.removeChild(el);
    this.renderer.dispose();
  }
}
