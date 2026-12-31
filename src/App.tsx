import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Backpack,
  Clock,
  Crown,
  Flame,
  Gamepad2,
  Hammer,
  Map as MapIcon,
  Moon,
  PawPrint,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AdminPanel } from './components/rpg/AdminPanel';
import { MainMenu } from './components/rpg/MainMenu';
import { OnlinePanel, OnlineTab } from './components/rpg/OnlinePanel';
import { FruitIconCanvas, RpgModals } from './components/rpg/RpgModals';
import { SettingsModal } from './components/rpg/SettingsModal';
import { TouchControls } from './components/rpg/TouchControls';
import { retroAudio } from './rpg/audio';
import {
  CloudAccountMeta,
  fetchCloudSave,
  logoutCloudAccount,
  saveCloudProgress,
  subscribeAuthState,
} from './rpg/accountService';
import {
  AWAKENINGS,
  AWAKENING_REQ_BERRIES,
  AWAKENING_REQ_LEVEL,
  CLASSES,
  DAILY_RUBY_REWARD,
  DEVIL_FRUITS,
  DISCIPLE_CLASSES,
  DISCIPLE_EQUIP_SLOTS,
  DISCIPLE_TIER_META,
  GameClockState,
  INV_MAX,
  ITEM_TEMPLATES,
  KRAKEN_MATERIAL_IDS,
  MAX_PLAYER_LEVEL,
  MAX_SKILL_LEVEL,
  MYTHIC_RECIPES,
  PETS,
  QUESTS,
  SACRED_RECIPES,
  SAVE_KEY_2D,
  SHIP_TIERS,
  SKILL_REQ_LEVELS,
  ZONES,
  ZONE_MAP,
  applyAdminMaxUnlock,
  applyStoryQuestMigration,
  computeDerived,
  computeDiscipleDerived,
  computePower,
  createDisciple,
  discipleEquipSlotFromItemSlot,
  expForLevel,
  formatPowerCompact,
  generateDailyQuest,
  getArmaduraProgress,
  getBountyRank,
  getDiscipleGearReqOk,
  getDiscipleUpgradeCost,
  getGameClock,
  getSafeZoneFor,
  getSkillProgress,
  getTodayUtcKey,
  makeItem,
  needsAdminMaxUnlock,
  rollBalancedBossGearDrop,
  SACRED_WEAPON_BY_CLASS,
  skillMasteryReq,
  skillUpgradeCost,
  upgradeConfig,
} from './rpg/data';
import { GranLineaEngine } from './rpg/engine';
import { OnlineClient } from './rpg/onlineClient';
import {
  GameSettings,
  formatKeyLabel,
  loadSettings,
  saveSettings,
} from './rpg/settings';
import {
  BaseStats,
  ChatChannel,
  ChatMessage,
  CrewFull,
  CrewSummary,
  DiscipleEquipSlot,
  DiscipleMode,
  DiscipleStats,
  DiscipleTier,
  DropHistoryEntry,
  EquipSlot,
  HudState,
  ItemInstance,
  ModalTab,
  NpcDef,
  PartyState,
  PetId,
  PlayerData,
  RemoteEquipVisual,
  RemotePlayerState,
  ShipTier,
  TouchInputState,
  TradeOfferPayload,
  WorldEventState,
  ZoneId,
} from './rpg/types';

const LEGACY_QUEST_MAP: Record<string, string> = {
  q2_cofres: 'q1_cofres',
  q3_higuma: 'q1_higuma',
  q4_shell: 'q2_shell_morgan',
  q5_buggy: 'q3_buggy_jefe',
  q6_krieg: 'q4_krieg',
  q7_crocodile: 'q5_crocodile',
  q8_enel: 'q6_enel',
  q9_akainu: 'q7_akainu',
};

let pendingStoryRelocationBanner: string | null = null;

function loadSaved(): PlayerData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY_2D);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerData;
    if (!parsed?.name || !parsed?.classId || !parsed?.stats) return null;
    if (!parsed.questStates || typeof parsed.questStates !== 'object') {
      parsed.questStates = {};
    }
    if (parsed.activeQuestId && LEGACY_QUEST_MAP[parsed.activeQuestId]) {
      parsed.activeQuestId = LEGACY_QUEST_MAP[parsed.activeQuestId];
    }
    const migrated = applyStoryQuestMigration(parsed);
    const next = migrated.player;
    if (migrated.relocated) {
      pendingStoryRelocationBanner =
        migrated.reason === 'story_updated'
          ? '¡Nuevas misiones de historia! Apareciste en Villa Molino para evitar bloqueos.'
          : 'Tu zona anterior aún no está desbloqueada. Apareciste en Villa Molino.';
      localStorage.setItem(SAVE_KEY_2D, JSON.stringify(next));
    }
    const savedZone = ZONE_MAP[next.zoneId] || ZONES[0];
    next.zoneId = savedZone.id;
    if (!next.lastSafeZoneId || !ZONE_MAP[next.lastSafeZoneId]?.isSafeZone) {
      next.lastSafeZoneId = getSafeZoneFor(savedZone.id);
    }
    if (typeof next.x !== 'number' || next.x < savedZone.startX + 48 || next.x > savedZone.endX - 48) {
      next.x = Math.round((savedZone.startX + savedZone.endX) / 2);
      next.y = savedZone.groundY;
    }
    if (next.disciple && typeof next.disciple === 'object') {
      next.disciple = {
        ...next.disciple,
        tier: next.disciple.tier || 'NORMAL',
        equipment: next.disciple.equipment || {},
        autoStat: next.disciple.autoStat !== undefined ? next.disciple.autoStat : true,
        devilFruit: next.disciple.devilFruit || null,
        respawnUntil: typeof next.disciple.respawnUntil === 'number' ? next.disciple.respawnUntil : 0,
      };
    } else {
      next.disciple = null;
    }
    return next;
  } catch {
    return null;
  }
}

function addItemToInventory(inv: ItemInstance[], newItem: ItemInstance): ItemInstance[] {
  const stackable =
    newItem.kind === 'pocion_hp' ||
    newItem.kind === 'pocion_mp' ||
    newItem.kind === 'piedra_mejora' ||
    newItem.kind === 'piedra_mejora_2' ||
    newItem.kind === 'piedra_mejora_3' ||
    newItem.kind === 'polvo_protector' ||
    newItem.kind === 'plano_maxim' ||
    newItem.kind === 'piedra_despertar' ||
    newItem.kind === 'comida_grumete' ||
    newItem.kind === 'contrato_grumete' ||
    newItem.kind === 'contrato_legendario_d' ||
    newItem.kind === 'contrato_legendario_haki' ||
    newItem.kind === 'invocador_secreto' ||
    newItem.kind === 'brazalete_vinculo' ||
    newItem.kind === 'material_raid' ||
    newItem.kind === 'material_kraken';
  if (stackable) {
    const idx = inv.findIndex((i) => i.templateId === newItem.templateId);
    if (idx >= 0) {
      const next = [...inv];
      next[idx] = { ...next[idx], qty: next[idx].qty + newItem.qty };
      return next;
    }
  }
  if (inv.length >= INV_MAX) return inv;
  return [...inv, newItem];
}

function consumeOneByKind(inv: ItemInstance[], kind: ItemInstance['kind']): ItemInstance[] {
  const idx = inv.findIndex((i) => i.kind === kind);
  if (idx < 0) return inv;
  const next = [...inv];
  if (next[idx].qty > 1) next[idx] = { ...next[idx], qty: next[idx].qty - 1 };
  else next.splice(idx, 1);
  return next;
}

const DEFAULT_HUD: HudState = {
  hp: 300,
  maxHp: 300,
  mp: 140,
  maxMp: 140,
  will: 100,
  fury: 35,
  onShip: false,
  inWater: false,
  nearDock: null,
  nearNpc: null,
  zoneName: 'Villa Molino · Puerto',
  zoneId: 'puerto_molino',
  isSafeZone: true,
  x: 340,
  y: 496,
  cooldowns: {},
  combo: 0,
  armaduraActive: false,
  observacionCharges: 0,
  awakenedTime: 0,
  fruitAwakened: false,
  zCooldown: 0,
  zMaxCooldown: 30,
  zActiveTime: 0,
  iceAgeActive: false,
  seaKingActive: false,
  seaKingHp: 18500,
  seaKingMaxHp: 18500,
  seaKingTimerSec: 300,
  krakenActive: false,
  krakenHp: 230000,
  krakenMaxHp: 230000,
  krakenTimerSec: 3600,
  seaStormActive: false,
  bannerText: null,
  rareBanner: null,
  bossBar: null,
  bgmMode: 'pueblo',
  enemyBoatsAlive: 5,
  sandstormActive: false,
  onKnockUpStream: false,
  playerPower: 0,
  zoneMinPower: 0,
  underpoweredZone: false,
  zoneMinLevel: 1,
  underleveledZone: false,
  wildFruitActive: false,
  wildFruitTimerSec: 600,
  castLock: null,
};

export default function App() {
  const [savedPlayer, setSavedPlayer] = useState<PlayerData | null>(null);
  const [player, setPlayer] = useState<PlayerData | null>(null);
  const [hud, setHud] = useState<HudState>(DEFAULT_HUD);
  const [modalTab, setModalTab] = useState<ModalTab | null>(null);
  const [activeNpcRole, setActiveNpcRole] = useState<NpcDef['role'] | null>(null);
  const [zoneFade, setZoneFade] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(() => {
    const s = loadSettings();
    return s.bgmEnabled || s.sfxEnabled;
  });
  const [showTouch, setShowTouch] = useState(() => loadSettings().showTouchControls);
  const [onlineOpen, setOnlineOpen] = useState(false);
  const [onlineTab, setOnlineTab] = useState<OnlineTab>('eventos');
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineConnecting, setOnlineConnecting] = useState(true);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [worldEvents, setWorldEvents] = useState<WorldEventState[]>([]);
  const [nextWorldBoss, setNextWorldBoss] = useState<{ bossKey: string; title: string; spawnsAt: number } | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [party, setParty] = useState<PartyState | null>(null);
  const [crews, setCrews] = useState<CrewSummary[]>([]);
  const [myCrew, setMyCrew] = useState<CrewFull | null>(null);
  const [pendingInvite, setPendingInvite] = useState<
    | { kind: 'party' | 'duel' | 'trade'; fromId: string; fromName: string; fromLevel?: number }
    | null
  >(null);
  const [activeDuel, setActiveDuel] = useState<{
    opponentId: string;
    opponentName: string;
    opponentHp: number;
    opponentMaxHp: number;
  } | null>(null);
  const [activeTrade, setActiveTrade] = useState<{
    tradeId: string;
    partnerId: string;
    partnerName: string;
    myOffer: TradeOfferPayload;
    partnerOffer: TradeOfferPayload;
  } | null>(null);
  const [pendingLegendContract, setPendingLegendContract] = useState<{
    item: ItemInstance;
    tier: DiscipleTier;
  } | null>(null);
  const [pendingDiscipleFruit, setPendingDiscipleFruit] = useState<ItemInstance | null>(null);
  const [playerClientId] = useState(() => {
    try {
      // Per-tab session ID so opening two tabs lets both players play & interact online without kicking each other!
      const existing = sessionStorage.getItem('gran_linea_session_client_id');
      if (existing) return existing;
      const gen = `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      sessionStorage.setItem('gran_linea_session_client_id', gen);
      return gen;
    } catch {
      return `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    }
  });
  const [touchState, setTouchState] = useState<TouchInputState>({
    left: false,
    right: false,
    up: false,
    jump: false,
    attack: false,
    cannon: false,
  });

  const [cloudAccount, setCloudAccount] = useState<CloudAccountMeta | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminOpen, setAdminOpen] = useState(false);
  const [cloudSaveStatus, setCloudSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [gameClock, setGameClock] = useState<GameClockState>(() => getGameClock());
  const serverClockOffsetRef = useRef<number>(0);
  const cloudSaveTimerRef = useRef<number | null>(null);
  const lastCloudSavedHashRef = useRef<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GranLineaEngine | null>(null);
  const onlineRef = useRef<OnlineClient | null>(null);
  const playerRef = useRef<PlayerData | null>(null);
  playerRef.current = player;

  // Live 24-hour global in-game clock (1 real hour = 24 in-game hours)
  useEffect(() => {
    const tick = () => {
      setGameClock(getGameClock(Date.now() + serverClockOffsetRef.current));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Restore cloud account session on startup (cross-device persistence via Firebase Auth + Firestore)
  useEffect(() => {
    let active = true;
    const unsub = subscribeAuthState(async (user) => {
      if (!active) return;
      if (!user) {
        setCloudAccount(null);
        setAuthLoading(false);
        return;
      }
      try {
        const res = await fetchCloudSave(user.uid);
        if (!active) return;
        if (res) {
          const migrated = applyStoryQuestMigration(res.player);
          const clean =
            res.account.isAdmin && needsAdminMaxUnlock(migrated.player)
              ? applyAdminMaxUnlock(migrated.player)
              : migrated.player;
          if (res.account.isAdmin && clean !== migrated.player) {
            void saveCloudProgress(res.account.uid, clean).catch(() => undefined);
          }
          setCloudAccount(res.account);
          setSavedPlayer(clean);
          lastCloudSavedHashRef.current = JSON.stringify(clean);
          setCloudSaveStatus('saved');
        }
      } catch (err) {
        console.warn('No se pudo cargar la partida en la nube:', err);
      } finally {
        if (active) setAuthLoading(false);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Persist player progress automatically in Firestore cloud database (online-only)
  useEffect(() => {
    if (!player) return;
    const toSave: PlayerData = {
      ...player,
      zoneId: hud.zoneId,
      x: hud.x,
      y: hud.y,
    };
    const serialized = JSON.stringify(toSave);
    setSavedPlayer(toSave);
    engineRef.current?.setPlayer(player);

    if (cloudAccount && serialized !== lastCloudSavedHashRef.current) {
      if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
      setCloudSaveStatus('saving');
      cloudSaveTimerRef.current = window.setTimeout(() => {
        void saveCloudProgress(cloudAccount.uid, toSave)
          .then(() => {
            lastCloudSavedHashRef.current = serialized;
            setCloudSaveStatus('saved');
          })
          .catch(() => {
            setCloudSaveStatus('error');
          });
      }, 4500);
    }
  }, [player, hud.zoneId, hud.x, hud.y, cloudAccount]);

  useEffect(() => {
    engineRef.current?.setModalOpen(modalTab !== null || onlineOpen || settingsOpen || adminOpen);
  }, [modalTab, onlineOpen, settingsOpen, adminOpen]);

  // Persist & apply game settings live to engine, audio, and touch controls
  useEffect(() => {
    saveSettings(settings);
    engineRef.current?.setSettings(settings);
    retroAudio.applyAudioSettings({
      masterVolume: settings.masterVolume,
      bgmEnabled: settings.bgmEnabled,
      sfxEnabled: settings.sfxEnabled,
    });
    setSoundOn(settings.bgmEnabled || settings.sfxEnabled);
    setShowTouch(settings.showTouchControls);
  }, [settings]);

  const handleGainReward = useCallback(
    (r: {
      exp?: number;
      berries?: number;
      rubies?: number;
      bounty?: number;
      itemTemplateId?: string;
      item?: ItemInstance;
      enemyKilledId?: string;
      chestId?: string;
      questItemId?: string;
    }) => {
      setPlayer((prev) => {
        if (!prev) return prev;
        let next: PlayerData = { ...prev };
        if (r.berries) next.berries += r.berries;
        if (r.rubies) next.rubies += r.rubies;
        if (r.bounty) next.bounty += r.bounty;

        // Daily login bonus: +2 Rubies claimed upon defeating any enemy nearby (once per UTC day)
        if (r.enemyKilledId) {
          const todayKey = getTodayUtcKey(Date.now() + serverClockOffsetRef.current);
          if (next.dailyRubyDate !== todayKey) {
            next.dailyRubyDate = todayKey;
            next.rubies += DAILY_RUBY_REWARD;
            retroAudio.coin();
            engineRef.current?.showBanner(
              `¡Recompensa diaria reclamada! +${DAILY_RUBY_REWARD} Rubíes por derrotar un enemigo.`,
              4.2,
            );
          }
        }

        // EXP with active pet XP bonus + Level Up (+5 stat points/level, capped at Lv. 120)
        if (r.exp && next.level < MAX_PLAYER_LEVEL) {
          const petMult = next.activePet ? 1 + PETS[next.activePet].xpBonus : 1;
          next.exp += Math.round(r.exp * petMult);
          let leveled = false;
          while (next.level < MAX_PLAYER_LEVEL && next.exp >= next.expNext) {
            next.exp -= next.expNext;
            next.level += 1;
            next.statPoints += 5;
            next.expNext = expForLevel(next.level);
            leveled = true;
          }
          if (next.level >= MAX_PLAYER_LEVEL) next.exp = 0;
          if (leveled) {
            const d = computeDerived(next);
            next.hp = d.maxHp;
            next.mp = d.maxMp;
            retroAudio.levelUp();
            engineRef.current?.triggerLevelUpEffect(next.level);
          }
        }

        // Items
        if (r.item) {
          next.inventory = addItemToInventory(next.inventory, r.item);
        } else if (r.itemTemplateId && ITEM_TEMPLATES[r.itemTemplateId]) {
          next.inventory = addItemToInventory(next.inventory, makeItem(r.itemTemplateId, 1));
        }

        // Chest quest progress (chests respawn on cooldown in engine instead of locking permanently)
        if (next.activeQuestId) {
          const qDef = QUESTS.find((q) => q.id === next.activeQuestId);
          const qState = next.questStates[next.activeQuestId] || {
            id: next.activeQuestId,
            progress: 0,
            done: false,
            claimed: false,
          };
          if (qDef && !qState.done && !qState.claimed) {
            const matchKill =
              (qDef.type === 'matar' || qDef.type === 'jefe') &&
              r.enemyKilledId === qDef.targetId;
            const matchChest =
              qDef.type === 'cofres' &&
              Boolean(r.chestId) &&
              (!qDef.targetId || r.chestId!.startsWith(`${qDef.targetId}_chest_`));
            const matchQuestItem =
              qDef.type === 'buscar' &&
              Boolean(r.questItemId) &&
              r.questItemId === qDef.id;
            if (matchKill || matchChest || matchQuestItem) {
              const p = Math.min(qDef.required, qState.progress + 1);
              next.questStates = {
                ...next.questStates,
                [qDef.id]: { ...qState, progress: p, done: p >= qDef.required },
              };
              if (p >= qDef.required) {
                engineRef.current?.showBanner(
                  matchQuestItem
                    ? `¡Reuniste ${qDef.required}x ${qDef.questItemName || 'objetos'}! Entrega en el NPC de Misiones.`
                    : `¡Misión lista para entregar: ${qDef.title}!`,
                  3.8,
                );
              }
            }
          }
        }

        // Daily contract progress
        if (next.dailyQuest && !next.dailyDone && r.enemyKilledId === next.dailyQuest.targetId) {
          const dp = Math.min(next.dailyQuest.required, next.dailyProgress + 1);
          next.dailyProgress = dp;
          if (dp >= next.dailyQuest.required) {
            next.dailyDone = true;
            engineRef.current?.showBanner('¡Contrato Diario completado! Abre Misiones para cobrar.', 3.5);
          }
        }

        return next;
      });
    },
    [],
  );

  const handleDropHistory = useCallback((entry: DropHistoryEntry) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const history = [entry, ...(prev.dropHistory || [])].slice(0, 30);
      return { ...prev, dropHistory: history };
    });
  }, []);

  const handleHpMpWillFury = useCallback(
    (v: { hp: number; mp: number; will: number; fury: number }) => {
      setPlayer((prev) => (prev ? { ...prev, ...v } : prev));
    },
    [],
  );

  const handleInteractNpc = useCallback((npc: NpcDef) => {
    setActiveNpcRole(npc.role);
    if (npc.role === 'misiones' || npc.role === 'tablon') setModalTab('misiones');
    else if (npc.role === 'herrero') setModalTab('herrero');
    else if (npc.role === 'tienda') setModalTab('tienda');
    else if (npc.role === 'astillero') setModalTab('astillero');
    else if (npc.role === 'ray') setModalTab('stats');
    else if (npc.role === 'vegapunk') setModalTab('despertar');
    else if (npc.role === 'raid') setModalTab('raid');
  }, []);

  useEffect(() => {
    if (!modalTab) setActiveNpcRole(null);
  }, [modalTab]);

  const handleGainArmaduraXp = useCallback((amount: number) => {
    if (!amount || amount <= 0) return;
    setPlayer((prev) => {
      if (!prev || !prev.hakiUnlocked) return prev;
      const before = getArmaduraProgress(prev.armaduraXp);
      const nextXp = Math.min(36000, (prev.armaduraXp || 0) + Math.round(amount));
      const after = getArmaduraProgress(nextXp);
      if (after.stage > before.stage) {
        engineRef.current?.triggerArmaduraEvolution(
          after.stageDef.roman,
          after.stageDef.name,
          after.stageDef.coverageLabel,
          after.stageDef.auraColor,
          after.stageDef.auraSecondary,
        );
      }
      return { ...prev, armaduraXp: nextXp };
    });
  }, []);

  const handleGainSkillMastery = useCallback((skillId: string, amount: number) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const cur = prev.skills?.[skillId] || { level: 1, xp: 0 };
      if (cur.level >= MAX_SKILL_LEVEL) return prev;
      const req = skillMasteryReq(cur.level);
      if (cur.xp >= req) return prev;
      const nextXp = Math.min(req, cur.xp + amount);
      if (nextXp >= req && cur.xp < req) {
        engineRef.current?.showBanner(`¡Maestría al 100%! Abre Habilidades (V) para subirla a Nv.${cur.level + 1}.`, 3.4);
      }
      return {
        ...prev,
        skills: { ...(prev.skills || {}), [skillId]: { level: cur.level, xp: nextXp } },
      };
    });
  }, []);

  const handleOpenModal = useCallback((tab: 'inventario' | 'mapa' | 'stats' | 'habilidades') => {
    setActiveNpcRole(null);
    setModalTab((cur) => (cur === tab ? null : tab));
  }, []);

  const handlePlayerDied = useCallback(() => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const d = computeDerived(prev);
      const safeId =
        prev.lastSafeZoneId && ZONE_MAP[prev.lastSafeZoneId]?.isSafeZone
          ? prev.lastSafeZoneId
          : getSafeZoneFor(prev.zoneId);
      const safeZ = ZONE_MAP[safeId] || ZONES[0];
      return {
        ...prev,
        hp: d.maxHp,
        mp: d.maxMp,
        zoneId: safeZ.id,
        lastSafeZoneId: safeZ.id,
        x: Math.round((safeZ.startX + safeZ.endX) / 2),
        y: safeZ.groundY,
      };
    });
  }, []);

  const handleZoneChanged = useCallback(
    (info: { zoneId: ZoneId; zoneName: string; isSafeZone: boolean; lastSafeZoneId: ZoneId; x: number; y: number }) => {
      setPlayer((prev) =>
        prev
          ? {
              ...prev,
              zoneId: info.zoneId,
              lastSafeZoneId: info.lastSafeZoneId,
              x: info.x,
              y: info.y,
            }
          : prev,
      );
    },
    [],
  );

  const handleDiscipleGain = useCallback((powerGain: number, potentialGain: number) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      return {
        ...prev,
        disciple: {
          ...prev.disciple,
          power: prev.disciple.power + Math.round(powerGain),
          potential: prev.disciple.potential + Math.round(potentialGain),
        },
      };
    });
  }, []);

  const handleDiscipleHpStamina = useCallback((hp: number, stamina: number, forceMode?: DiscipleMode) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      return {
        ...prev,
        disciple: {
          ...prev.disciple,
          hp,
          stamina,
          mode: forceMode || prev.disciple.mode,
        },
      };
    });
  }, []);

  const handleDiscipleModeChange = useCallback((mode: DiscipleMode) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      return {
        ...prev,
        disciple: {
          ...prev.disciple,
          mode,
        },
      };
    });
  }, []);

  const handleDiscipleAutoStat = useCallback(
    (stat: keyof DiscipleStats, cost: number, gain: number, label: string) => {
      setPlayer((prev) => {
        if (!prev || !prev.disciple) return prev;
        const d = prev.disciple;
        if (d.potential < cost) return prev;
        const nextStats: DiscipleStats = {
          ...d.stats,
          [stat]: stat === 'crit' ? Math.min(80, d.stats.crit + gain) : d.stats[stat] + gain,
        };
        const suffix = stat === 'crit' ? '%' : '';
        const updated = {
          ...d,
          potential: Math.max(0, d.potential - cost),
          stats: nextStats,
          lastAutoStatNote: `+${gain}${suffix} ${label}`,
        };
        const dd = computeDiscipleDerived(updated, false, false);
        if (stat === 'maxHp') updated.hp = Math.min(dd.maxHp, d.hp + gain);
        if (stat === 'maxStamina') updated.stamina = Math.min(dd.maxStamina, d.stamina + gain);
        return { ...prev, disciple: updated };
      });
    },
    [],
  );

  const handleDiscipleDied = useCallback((respawnUntil: number) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      return {
        ...prev,
        disciple: {
          ...prev.disciple,
          hp: 0,
          respawnUntil,
        },
      };
    });
  }, []);

  const handleDiscipleRespawned = useCallback((maxHp: number, maxStamina: number) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      return {
        ...prev,
        disciple: {
          ...prev.disciple,
          hp: maxHp,
          stamina: Math.max(prev.disciple.stamina, Math.round(maxStamina * 0.5)),
          respawnUntil: 0,
        },
      };
    });
  }, []);

  // Mount & dispose the 2D HTML5 Canvas engine when entering/exiting gameplay
  const isPlaying = player !== null;
  useEffect(() => {
    if (!isPlaying || !canvasRef.current || !playerRef.current) return;
    const engine = new GranLineaEngine(canvasRef.current, playerRef.current, {
      onHud: setHud,
      onGainReward: handleGainReward,
      onGainSkillMastery: handleGainSkillMastery,
      onGainArmaduraXp: handleGainArmaduraXp,
      onDropHistory: handleDropHistory,
      onHpMpWillFury: handleHpMpWillFury,
      onInteractNpc: handleInteractNpc,
      onOpenModal: handleOpenModal,
      onPlayerDied: handlePlayerDied,
      onZoneChanged: handleZoneChanged,
      onZoneTransition: setZoneFade,
      onDiscipleGain: handleDiscipleGain,
      onDiscipleHpStamina: handleDiscipleHpStamina,
      onDiscipleModeChange: handleDiscipleModeChange,
      onDiscipleAutoStat: handleDiscipleAutoStat,
      onDiscipleDied: handleDiscipleDied,
      onDiscipleRespawned: handleDiscipleRespawned,
      onSyncState: (s) => {
        onlineRef.current?.sendState(s);
      },
      onCastSkill: (sk) => {
        onlineRef.current?.sendSkill(sk);
      },
      onDuelHit: (dmg, skillLabel) => {
        onlineRef.current?.duelHit(dmg, skillLabel);
      },
      onDuelDefeat: () => {
        onlineRef.current?.duelEnd();
      },
      onHitWorldEvent: (eventId, damage) => {
        onlineRef.current?.hitEvent(eventId, damage);
      },
      onClaimWorldEvent: (eventId) => {
        onlineRef.current?.claimEvent(eventId);
      },
    });
    engineRef.current = engine;
    engine.setSettings(settings);
    if (pendingStoryRelocationBanner) {
      engine.showBanner(pendingStoryRelocationBanner, 5.5);
      pendingStoryRelocationBanner = null;
    }
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [isPlaying, handleGainReward, handleGainSkillMastery, handleGainArmaduraXp, handleDropHistory, handleHpMpWillFury, handleInteractNpc, handleOpenModal, handlePlayerDied, handleZoneChanged, handleDiscipleGain, handleDiscipleHpStamina, handleDiscipleModeChange, handleDiscipleAutoStat, handleDiscipleDied, handleDiscipleRespawned]);

  // Connect real WebSocket multiplayer & server-authoritative combat-zone events
  useEffect(() => {
    if (!isPlaying || !playerRef.current) return;
    const p = playerRef.current;
    const eqSummary: Partial<Record<EquipSlot, RemoteEquipVisual>> = {};
    (['arma', 'sombrero', 'abrigo', 'pantalon', 'botas', 'amuleto'] as EquipSlot[]).forEach((slot) => {
      const it = p.equipment[slot];
      if (it) eqSummary[slot] = { slot, templateId: it.templateId, color: it.color, shape: it.shape, rarity: it.rarity, upgradeLevel: it.upgradeLevel };
    });

    setOnlineConnecting(true);
    const client = new OnlineClient({
      onConnection: (connected) => {
        setWsConnected(connected);
        if (connected) setOnlineConnecting(false);
      },
      onWorldInit: (data) => {
        setRemotePlayers(data.players);
        setCrews(data.crews);
        setMyCrew(data.myCrew);
        setWorldEvents(data.events);
        if (data.nextWorldBoss !== undefined) setNextWorldBoss(data.nextWorldBoss);
        if (typeof data.serverNow === 'number') {
          serverClockOffsetRef.current = data.serverNow - Date.now();
          setGameClock(getGameClock(Date.now() + serverClockOffsetRef.current));
        }
        setChatMessages(data.chatHistory);
        setParty(data.myParty);
      },
      onPlayerUpdated: (rp) => {
        if (rp.id === playerClientId) return;
        setRemotePlayers((prev) => {
          const idx = prev.findIndex((x) => x.id === rp.id);
          if (idx === -1) return [...prev, rp];
          const next = [...prev];
          next[idx] = rp;
          return next;
        });
      },
      onPlayersReplace: (players) => {
        setRemotePlayers(players.filter((x) => x.id !== playerClientId));
      },
      onServerNow: (serverNow) => {
        serverClockOffsetRef.current = serverNow - Date.now();
        setGameClock(getGameClock(Date.now() + serverClockOffsetRef.current));
      },
      onPlayerLeft: (id) => {
        setRemotePlayers((prev) => prev.filter((x) => x.id !== id));
      },
      onPlayerEmote: (id, emote) => {
        setRemotePlayers((prev) =>
          prev.map((x) => (x.id === id ? { ...x, emote, emoteUntil: Date.now() + 2800 } : x))
        );
      },
      onPlayerSkill: (ev) => {
        engineRef.current?.spawnRemoteSkillVfx(ev);
      },
      onChatMsg: (msg) => {
        setChatMessages((prev) => [...prev.slice(-80), msg]);
      },
      onPartySync: (nextParty) => {
        setParty(nextParty);
        engineRef.current?.setMyPartyId(nextParty?.id || null);
      },
      onPartyInvite: (data) => setPendingInvite({ kind: 'party', ...data }),
      onEventsUpdate: (events, nextBoss) => {
        setWorldEvents(events);
        if (nextBoss !== undefined) setNextWorldBoss(nextBoss);
      },
      onEventCompleted: (data) => {
        if (data.wonReward) {
          const lvl = playerRef.current?.level || 20;
          const isWorldBoss = data.kind === 'world_boss';
          const dropId = rollBalancedBossGearDrop(lvl, isWorldBoss);
          handleGainReward({
            berries: data.rewardBerries,
            rubies: data.rewardRubies,
            exp: data.rewardExp,
            bounty: isWorldBoss ? 25000 : 3500,
            itemTemplateId: dropId,
          });
          if (isWorldBoss) {
            const stoneId = lvl >= 55 ? 'piedra_mejora_3' : 'piedra_mejora_2';
            if (ITEM_TEMPLATES[stoneId]) {
              handleGainReward({ item: makeItem(stoneId, 2) });
            }
            if (ITEM_TEMPLATES.polvo_protector) {
              handleGainReward({ item: makeItem('polvo_protector', 1) });
            }
            if (Math.random() < 0.15) {
              const contractId = Math.random() < 0.5 ? 'contrato_legendario_d' : 'contrato_legendario_haki';
              if (ITEM_TEMPLATES[contractId]) {
                handleGainReward({ item: makeItem(contractId, 1) });
              }
            }
            const rubyTxt = data.rewardRubies > 0 ? `, ${data.rewardRubies} Rubíes` : '';
            engineRef.current?.showBanner(
              `¡${data.title} derrotado! +฿${data.rewardBerries.toLocaleString('es-ES')}${rubyTxt}, equipo Épico/Legendario, piedras y Polvo Protector.`,
              6
            );
          } else {
            const rubyTxt = data.rewardRubies > 0 ? `, ${data.rewardRubies} Rubíes` : '';
            engineRef.current?.showBanner(
              `¡${data.title} derrotado! +฿${data.rewardBerries.toLocaleString('es-ES')}${rubyTxt} y equipo aleatorio.`,
              5
            );
          }
        } else {
          engineRef.current?.showBanner(`${data.title} en ${data.zoneName} fue derrotado.`, 3.2);
        }
      },
      onEventClaimOk: (data) => {
        const dropId = rollBalancedBossGearDrop(playerRef.current?.level || 15, false);
        handleGainReward({
          berries: data.berries,
          rubies: data.rubies,
          exp: data.exp,
          bounty: 2000,
          itemTemplateId: dropId,
        });
        engineRef.current?.showBanner(`¡Botín de ${data.title} reclamado! +฿${data.berries.toLocaleString('es-ES')} y equipo.`, 4.2);
      },
      onCrewList: setCrews,
      onCrewUpdate: setMyCrew,
      onDuelInvite: (data) => setPendingInvite({ kind: 'duel', ...data }),
      onDuelStart: (data) => {
        setActiveDuel(data);
        engineRef.current?.setDuelOpponent(data.opponentId);
        engineRef.current?.showBanner(`¡Duelo iniciado contra ${data.opponentName}!`, 3.5);
      },
      onDuelDamage: (data) => {
        engineRef.current?.receiveDuelDamage(data.amount, data.fromName, data.skillLabel);
      },
      onDuelEnded: (data) => {
        setActiveDuel(null);
        engineRef.current?.setDuelOpponent(null);
        engineRef.current?.showBanner(data.won ? `¡Ganaste el duelo!` : `Duelo finalizado. Ganador: ${data.winnerName}.`, 3.8);
      },
      onTradeInvite: (data) => setPendingInvite({ kind: 'trade', ...data }),
      onTradeOpen: (data) => {
        setActiveTrade(data);
        engineRef.current?.showBanner(`Intercambio abierto con ${data.partnerName}.`, 3);
      },
      onTradeSync: (data) => {
        setActiveTrade((prev) =>
          prev && prev.tradeId === data.tradeId
            ? { ...prev, myOffer: data.myOffer, partnerOffer: data.partnerOffer }
            : prev
        );
      },
      onTradeComplete: (data) => {
        setActiveTrade(null);
        setPlayer((prev) => {
          if (!prev) return prev;
          const giveBerries = Math.max(0, Math.round(Number(data.give?.berries || 0)));
          const recvBerries = Math.max(0, Math.round(Number(data.receive?.berries || 0)));
          const givenUids = new Set((data.give?.items || []).map((it) => it.uid).filter(Boolean));
          const remaining = prev.inventory.filter((it) => !givenUids.has(it.uid));
          const receivedItems = (data.receive?.items || []).map((it) => ({
            ...it,
            uid: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          }));
          return {
            ...prev,
            berries: Math.max(0, prev.berries - giveBerries + recvBerries),
            inventory: [...remaining, ...receivedItems].slice(0, INV_MAX),
          };
        });
        retroAudio.levelUp();
        engineRef.current?.showBanner('¡Intercambio completado con éxito!', 3.6);
      },
      onTradeCancelled: () => {
        setActiveTrade(null);
        engineRef.current?.showBanner('Intercambio cancelado.', 2.5);
      },
      onNotice: (text) => engineRef.current?.showBanner(text, 3.2),
    });

    onlineRef.current = client;
    client.connect({
      id: playerClientId,
      name: p.name,
      classId: p.classId,
      level: p.level,
      bounty: p.bounty,
      hp: p.hp,
      maxHp: computeDerived(p).maxHp,
      zoneId: p.zoneId,
      x: p.x,
      y: p.y,
      avatarStyle: p.avatarStyle,
      hairColor: p.hairColor,
      devilFruit: p.devilFruit,
      equipment: eqSummary,
    });

    const failTimer = window.setTimeout(() => setOnlineConnecting(false), 3500);
    const onUnload = () => client.disconnect();
    window.addEventListener('beforeunload', onUnload);

    return () => {
      window.clearTimeout(failTimer);
      window.removeEventListener('beforeunload', onUnload);
      client.disconnect();
      onlineRef.current = null;
      setWsConnected(false);
    };
  }, [isPlaying, playerClientId, handleGainReward]);

  // Keep engine synced with latest online players & combat-zone world events
  useEffect(() => {
    engineRef.current?.setRemotePlayers(remotePlayers);
    if (activeDuel) {
      const opp = remotePlayers.find((p) => p.id === activeDuel.opponentId);
      if (opp && (opp.hp !== activeDuel.opponentHp || opp.maxHp !== activeDuel.opponentMaxHp)) {
        setActiveDuel((prev) =>
          prev && prev.opponentId === opp.id
            ? { ...prev, opponentHp: opp.hp, opponentMaxHp: opp.maxHp }
            : prev
        );
      }
    }
  }, [remotePlayers, activeDuel]);

  useEffect(() => {
    engineRef.current?.setWorldEvents(worldEvents);
  }, [worldEvents]);

  const handleStartNew = (p: PlayerData, account?: CloudAccountMeta) => {
    retroAudio.unlock();
    const initial =
      account?.isAdmin && needsAdminMaxUnlock(p) ? applyAdminMaxUnlock(p) : p;
    if (account) {
      setCloudAccount(account);
      lastCloudSavedHashRef.current = JSON.stringify(initial);
      setCloudSaveStatus('saved');
      if (initial !== p) {
        void saveCloudProgress(account.uid, initial).catch(() => undefined);
        pendingStoryRelocationBanner =
          '¡Cuenta Admin verificada! Todo desbloqueado y Nivel Máximo 120.';
      }
    }
    try {
      localStorage.setItem(SAVE_KEY_2D, JSON.stringify(initial));
    } catch {
      // Ignore
    }
    setSavedPlayer(initial);
    setPlayer(initial);
    setModalTab(null);
  };

  const handleLoginSuccess = (loaded: PlayerData, account: CloudAccountMeta) => {
    retroAudio.unlock();
    const migrated = applyStoryQuestMigration(loaded);
    const clean =
      account.isAdmin && needsAdminMaxUnlock(migrated.player)
        ? applyAdminMaxUnlock(migrated.player)
        : migrated.player;
    if (account.isAdmin && clean !== migrated.player) {
      void saveCloudProgress(account.uid, clean).catch(() => undefined);
      pendingStoryRelocationBanner =
        '¡Cuenta Admin verificada! Todo desbloqueado y Nivel Máximo 120.';
    }
    const z = ZONE_MAP[clean.zoneId] || ZONES[0];
    setCloudAccount(account);
    lastCloudSavedHashRef.current = JSON.stringify(clean);
    setCloudSaveStatus('saved');
    setSavedPlayer(clean);
    try {
      localStorage.setItem(SAVE_KEY_2D, JSON.stringify(clean));
    } catch {
      // Ignore
    }
    setHud((prev) => ({
      ...prev,
      zoneId: z.id,
      zoneName: z.name,
      isSafeZone: z.isSafeZone,
      x: clean.x,
      y: clean.y,
    }));
    setPlayer(clean);
    setModalTab(null);
  };

  const handleSaveCloudNow = useCallback(async () => {
    if (!cloudAccount || !playerRef.current) return;
    if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
    const snapshot: PlayerData = {
      ...playerRef.current,
      zoneId: hud.zoneId,
      x: hud.x,
      y: hud.y,
    };
    setCloudSaveStatus('saving');
    try {
      await saveCloudProgress(cloudAccount.uid, snapshot);
      lastCloudSavedHashRef.current = JSON.stringify(snapshot);
      setCloudSaveStatus('saved');
      engineRef.current?.showBanner('¡Progreso guardado en la nube!', 2.6);
    } catch {
      setCloudSaveStatus('error');
      engineRef.current?.showBanner('No se pudo guardar en la nube. Inténtalo de nuevo.', 3.2);
    }
  }, [cloudAccount, hud.zoneId, hud.x, hud.y]);

  const handleLogoutAccount = useCallback(async () => {
    if (cloudAccount && playerRef.current) {
      try {
        if (cloudSaveTimerRef.current) window.clearTimeout(cloudSaveTimerRef.current);
        await saveCloudProgress(cloudAccount.uid, {
          ...playerRef.current,
          zoneId: hud.zoneId,
          x: hud.x,
          y: hud.y,
        });
      } catch {
        // Proceed with sign-out even if offline
      }
    }
    await logoutCloudAccount();
    setCloudAccount(null);
    setSavedPlayer(null);
    setCloudSaveStatus('idle');
    lastCloudSavedHashRef.current = '';
    setModalTab(null);
    setPlayer(null);
  }, [cloudAccount, hud.zoneId, hud.x, hud.y]);

  const handleContinue = () => {
    if (!cloudAccount || !savedPlayer) return;
    retroAudio.unlock();
    const z = ZONE_MAP[savedPlayer.zoneId] || ZONES[0];
    setHud((prev) => ({
      ...prev,
      zoneId: z.id,
      zoneName: z.name,
      isSafeZone: z.isSafeZone,
      x: savedPlayer.x,
      y: savedPlayer.y,
    }));
    setPlayer({ ...savedPlayer });
    setModalTab(null);
  };

  const handleExportJson = () => {
    const src = player || savedPlayer;
    if (!src) return;
    const blob = new Blob([JSON.stringify(src, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gran_linea_${src.name.toLowerCase().replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (txt: string) => {
    try {
      const parsed = JSON.parse(txt) as PlayerData;
      if (!parsed?.name || !parsed?.classId || !parsed?.stats) {
        engineRef.current?.showBanner('JSON inválido.');
        return;
      }
      const base: PlayerData = {
        ...parsed,
        disciple: parsed.disciple
          ? {
              ...parsed.disciple,
              tier: parsed.disciple.tier || 'NORMAL',
              equipment: parsed.disciple.equipment || {},
              autoStat: parsed.disciple.autoStat !== undefined ? parsed.disciple.autoStat : true,
              devilFruit: parsed.disciple.devilFruit || null,
              respawnUntil: typeof parsed.disciple.respawnUntil === 'number' ? parsed.disciple.respawnUntil : 0,
            }
          : null,
      };
      const migrated = applyStoryQuestMigration(base);
      const sanitized = migrated.player;
      if (migrated.relocated) {
        pendingStoryRelocationBanner =
          migrated.reason === 'story_updated'
            ? '¡Nuevas misiones de historia! Apareciste en Villa Molino para evitar bloqueos.'
            : 'Tu zona anterior aún no está desbloqueada. Apareciste en Villa Molino.';
      }
      const z = ZONE_MAP[sanitized.zoneId] || ZONES[0];
      setHud((prev) => ({
        ...prev,
        zoneId: z.id,
        zoneName: z.name,
        isSafeZone: z.isSafeZone,
        x: sanitized.x,
        y: sanitized.y,
      }));
      localStorage.setItem(SAVE_KEY_2D, JSON.stringify(sanitized));
      setSavedPlayer(sanitized);
      setPlayer(sanitized);
      setModalTab(null);
    } catch {
      engineRef.current?.showBanner('No se pudo leer el JSON.');
    }
  };

  const spendStat = (s: keyof BaseStats) => {
    setPlayer((prev) => {
      if (!prev || prev.statPoints <= 0) return prev;
      const next: PlayerData = {
        ...prev,
        statPoints: prev.statPoints - 1,
        stats: { ...prev.stats, [s]: prev.stats[s] + 1 },
      };
      const d = computeDerived(next);
      if (s === 'vitalidad') next.hp = Math.min(d.maxHp, next.hp + 25);
      if (s === 'espiritu') next.mp = Math.min(d.maxMp, next.mp + 15);
      return next;
    });
  };

  const upgradeSkill = (skillId: string) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const cur = prev.skills?.[skillId] || { level: 1, xp: 0 };
      if (cur.level >= MAX_SKILL_LEVEL) return prev;
      const nextLvl = cur.level + 1;
      const reqXp = skillMasteryReq(cur.level);
      const reqCharLvl = SKILL_REQ_LEVELS[nextLvl] || 70;
      const cost = skillUpgradeCost(nextLvl);
      if (cur.xp < reqXp) {
        engineRef.current?.showBanner('Maestría insuficiente (llena la barra al 100%).');
        return prev;
      }
      if (prev.level < reqCharLvl) {
        engineRef.current?.showBanner(`Requiere Personaje Nv.${reqCharLvl}.`);
        return prev;
      }
      if (prev.berries < cost) {
        engineRef.current?.showBanner(`Necesitas ฿ ${cost.toLocaleString('es-ES')} Berries.`);
        return prev;
      }
      retroAudio.levelUp();
      const clsSk = CLASSES[prev.classId].skills.find((s) => s.id === skillId);
      const fruitSk = prev.devilFruit ? DEVIL_FRUITS[prev.devilFruit]?.skills.find((s) => s.id === skillId) : undefined;
      const baseColor = clsSk?.color || fruitSk?.color || '#38bdf8';
      engineRef.current?.triggerSkillMasteryUp(skillId, nextLvl, baseColor);
      engineRef.current?.showBanner(
        nextLvl >= MAX_SKILL_LEVEL
          ? '¡MAESTRÍA MÁXIMA Nv.10! Corona dorada, doble aura y explosión soberana desbloqueadas.'
          : `¡Habilidad evolucionada a Nv.${nextLvl}! Nuevo color, más partículas y animación mejorada.`,
        3.6,
      );
      return {
        ...prev,
        berries: prev.berries - cost,
        skills: { ...(prev.skills || {}), [skillId]: { level: nextLvl, xp: 0 } },
      };
    });
  };

  const equipItem = (it: ItemInstance) => {
    if (!it.slot) return;
    setPlayer((prev) => {
      if (!prev) return prev;
      if (it.levelReq && prev.level < it.levelReq) {
        engineRef.current?.showBanner(
          `Nivel insuficiente: ${it.name} requiere Nv.${it.levelReq} (eres Nv.${prev.level}).`,
          3.4,
        );
        return prev;
      }
      if (it.slot === 'arma' && it.classReq && it.classReq !== prev.classId) {
        engineRef.current?.showBanner(
          `Arma incompatible: ${it.name} solo puede ser usada por ${CLASSES[it.classReq].name}.`,
          3.2,
        );
        return prev;
      }
      const cur = prev.equipment[it.slot!];
      let inv = prev.inventory.filter((x) => x.uid !== it.uid);
      if (cur) inv = addItemToInventory(inv, cur);
      return {
        ...prev,
        equipment: { ...prev.equipment, [it.slot!]: it },
        inventory: inv,
      };
    });
  };

  const feedDisciple = (it: ItemInstance) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) {
        engineRef.current?.showBanner('Primero recluta un Grumete Aprendiz.');
        return prev;
      }
      const idx = prev.inventory.findIndex((x) => x.uid === it.uid);
      if (idx < 0) return prev;
      const dd = computeDiscipleDerived(prev.disciple, false, false);
      const nextStam = Math.min(dd.maxStamina, prev.disciple.stamina + (it.staminaAmt || 35));
      const inv = [...prev.inventory];
      if (inv[idx].qty > 1) inv[idx] = { ...inv[idx], qty: inv[idx].qty - 1 };
      else inv.splice(idx, 1);
      retroAudio.heal();
      engineRef.current?.showBanner(`¡${prev.disciple.name} comió ${it.name}! Estamina ${Math.round(nextStam)}/${dd.maxStamina}`, 2.4);
      return {
        ...prev,
        inventory: inv,
        disciple: { ...prev.disciple, stamina: nextStam },
      };
    });
  };

  const activateDuoFusion = () => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) {
        engineRef.current?.showBanner('Necesitas un Grumete Aprendiz para activar Formación Dúo.');
        return prev;
      }
      const now = Date.now();
      if ((prev.disciple.duoActiveUntil || 0) > now) {
        engineRef.current?.showBanner('¡Formación Dúo ya está activa!');
        return prev;
      }
      if ((prev.disciple.duoCooldownUntil || 0) > now) {
        const rem = Math.ceil(((prev.disciple.duoCooldownUntil || 0) - now) / 1000);
        engineRef.current?.showBanner(`Formación Dúo en enfriamiento (${Math.floor(rem / 60)}m ${rem % 60}s).`);
        return prev;
      }
      const hasBracelet = prev.inventory.some((i) => i.kind === 'brazalete_vinculo');
      if (!hasBracelet) {
        engineRef.current?.showBanner('Necesitas un Brazalete de Vínculo (Tienda / Jefes) en tu mochila.');
        return prev;
      }
      const tier = prev.disciple.tier || 'NORMAL';
      const inv = consumeOneByKind(prev.inventory, 'brazalete_vinculo');
      engineRef.current?.triggerDuoFusionVisual(tier);
      return {
        ...prev,
        inventory: inv,
        disciple: {
          ...prev.disciple,
          duoActiveUntil: now + 300_000,
          duoCooldownUntil: now + 600_000,
        },
      };
    });
  };

  const handleEnterRaid = useCallback(() => {
    setModalTab(null);
    setActiveNpcRole(null);
    engineRef.current?.enterRaidMarineford();
  }, []);

  const handleLeaveRaid = useCallback(() => {
    engineRef.current?.leaveRaidMarineford();
  }, []);

  const handleCraftMythic = useCallback((recipeId: string) => {
    const recipe = MYTHIC_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    const tpl = ITEM_TEMPLATES[recipe.resultTemplateId];
    if (!tpl) return;
    setPlayer((prev) => {
      if (!prev) return prev;
      if (prev.berries < recipe.berries) {
        engineRef.current?.showBanner(`Necesitas ฿ ${recipe.berries.toLocaleString('es-ES')} para forjar ${tpl.name}.`, 3.0);
        return prev;
      }
      for (const req of recipe.materials) {
        const have = prev.inventory
          .filter((i) => i.templateId === req.templateId)
          .reduce((sum, i) => sum + i.qty, 0);
        if (have < req.qty) {
          const matName = ITEM_TEMPLATES[req.templateId]?.name || req.templateId;
          engineRef.current?.showBanner(`Te falta ${matName} (${have}/${req.qty}).`, 3.0);
          return prev;
        }
      }
      let nextInv = [...prev.inventory];
      for (const req of recipe.materials) {
        let rem = req.qty;
        nextInv = nextInv
          .map((item) => {
            if (item.templateId !== req.templateId || rem <= 0) return item;
            if (item.qty > rem) {
              const updated = { ...item, qty: item.qty - rem };
              rem = 0;
              return updated;
            }
            rem -= item.qty;
            return null;
          })
          .filter((x): x is ItemInstance => x !== null);
      }
      if (nextInv.length >= INV_MAX) {
        engineRef.current?.showBanner('Tu mochila está llena. Libera un espacio antes de forjar.', 3.2);
        return prev;
      }
      const crafted = makeItem(recipe.resultTemplateId, 1);
      nextInv = addItemToInventory(nextInv, crafted);
      retroAudio.levelUp();
      engineRef.current?.showBanner(`¡Forjaste ${tpl.name} (Mítico)!`, 4.2);
      return {
        ...prev,
        berries: prev.berries - recipe.berries,
        inventory: nextInv,
      };
    });
  }, []);

  const handleCraftSacred = useCallback((recipeId: string) => {
    const recipe = SACRED_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    const tpl = ITEM_TEMPLATES[recipe.resultTemplateId];
    if (!tpl) return;
    setPlayer((prev) => {
      if (!prev) return prev;
      if (prev.berries < recipe.berries) {
        engineRef.current?.showBanner(`Necesitas ฿ ${recipe.berries.toLocaleString('es-ES')} para forjar ${tpl.name}.`, 3.0);
        return prev;
      }
      for (const req of recipe.materials) {
        const have = prev.inventory
          .filter((i) => i.templateId === req.templateId)
          .reduce((sum, i) => sum + i.qty, 0);
        if (have < req.qty) {
          const matName = ITEM_TEMPLATES[req.templateId]?.name || req.templateId;
          engineRef.current?.showBanner(`Te falta ${matName} (${have}/${req.qty}).`, 3.2);
          return prev;
        }
      }
      let nextInv = [...prev.inventory];
      for (const req of recipe.materials) {
        let rem = req.qty;
        nextInv = nextInv
          .map((item) => {
            if (item.templateId !== req.templateId || rem <= 0) return item;
            if (item.qty > rem) {
              const updated = { ...item, qty: item.qty - rem };
              rem = 0;
              return updated;
            }
            rem -= item.qty;
            return null;
          })
          .filter((x): x is ItemInstance => x !== null);
      }
      if (nextInv.length >= INV_MAX) {
        engineRef.current?.showBanner('Tu mochila está llena. Libera un espacio antes de forjar.', 3.2);
        return prev;
      }
      const crafted = makeItem(recipe.resultTemplateId, 1);
      nextInv = addItemToInventory(nextInv, crafted);
      retroAudio.levelUp();
      engineRef.current?.showBanner(`¡FORJASTE ${tpl.name.toUpperCase()} (TESORO SAGRADO)!`, 5.2);
      return {
        ...prev,
        berries: prev.berries - recipe.berries,
        inventory: nextInv,
      };
    });
  }, []);

  const useItem = (it: ItemInstance) => {
    const curCheck = playerRef.current;
    if (curCheck && it.levelReq && curCheck.level < it.levelReq) {
      engineRef.current?.showBanner(
        `Nivel insuficiente: ${it.name} requiere Nv.${it.levelReq} (eres Nv.${curCheck.level}).`,
        3.4,
      );
      return;
    }
    // Handle legendary contract replacement confirmation before consuming item
    if (it.kind === 'contrato_legendario_d' || it.kind === 'contrato_legendario_haki') {
      const targetTier: DiscipleTier =
        it.kind === 'contrato_legendario_d' ? 'LEGENDARY_MYTHIC' : 'LEGENDARY_BERSERKER';
      const curPlayer = playerRef.current;
      if (!curPlayer) return;
      if (curPlayer.disciple) {
        setPendingLegendContract({ item: it, tier: targetTier });
        return;
      }
      setPlayer((prev) => {
        if (!prev) return prev;
        const idx = prev.inventory.findIndex((x) => x.uid === it.uid);
        if (idx < 0) return prev;
        const inv = [...prev.inventory];
        if (inv[idx].qty > 1) inv[idx] = { ...inv[idx], qty: inv[idx].qty - 1 };
        else inv.splice(idx, 1);
        const nd = createDisciple(undefined, targetTier);
        retroAudio.levelUp();
        engineRef.current?.notifyDiscipleRecruited(nd.name, targetTier);
        return { ...prev, inventory: inv, disciple: nd };
      });
      return;
    }

    if (it.kind === 'comida_grumete') {
      feedDisciple(it);
      return;
    }

    if (it.kind === 'brazalete_vinculo') {
      activateDuoFusion();
      return;
    }

    if (it.kind === 'invocador_secreto') {
      engineRef.current?.showBanner(
        'Los Jefes Especiales ya no se invocan: aparecen por rotación cada 20 min en cualquier zona de combate. Puedes vender esta brújula por Berries.',
        4.2,
      );
      return;
    }

    if (it.kind === 'contrato_grumete') {
      setPlayer((prev) => {
        if (!prev) return prev;
        if (prev.disciple) {
          engineRef.current?.showBanner('Ya tienes un Grumete Aprendiz. Usa un Contrato Legendario para evolucionarlo/reemplazarlo.', 3.4);
          return prev;
        }
        const idx = prev.inventory.findIndex((x) => x.uid === it.uid);
        if (idx < 0) return prev;
        const inv = [...prev.inventory];
        if (inv[idx].qty > 1) inv[idx] = { ...inv[idx], qty: inv[idx].qty - 1 };
        else inv.splice(idx, 1);
        const nd = createDisciple(undefined, 'NORMAL');
        retroAudio.levelUp();
        engineRef.current?.notifyDiscipleRecruited(nd.name, 'NORMAL');
        return { ...prev, inventory: inv, disciple: nd };
      });
      return;
    }

    setPlayer((prev) => {
      if (!prev) return prev;
      const d = computeDerived(prev);
      let inv = [...prev.inventory];
      const idx = inv.findIndex((x) => x.uid === it.uid);
      if (idx < 0) return prev;
      if (inv[idx].qty > 1) inv[idx] = { ...inv[idx], qty: inv[idx].qty - 1 };
      else inv.splice(idx, 1);

      if (it.kind === 'pocion_hp') {
        retroAudio.heal();
        return { ...prev, inventory: inv, hp: Math.min(d.maxHp, prev.hp + (it.healAmt || 160)) };
      }
      if (it.kind === 'pocion_mp') {
        retroAudio.heal();
        return { ...prev, inventory: inv, mp: Math.min(d.maxMp, prev.mp + (it.healAmt || 100)) };
      }
      if (it.kind === 'fruta' && it.fruitId) {
        retroAudio.haki();
        const df = DEVIL_FRUITS[it.fruitId];
        engineRef.current?.showBanner(`¡Comiste la ${df.name}! Usa K y L (${df.passive})`, 4.2);
        const next: PlayerData = { ...prev, inventory: inv, devilFruit: it.fruitId };
        const nd = computeDerived(next);
        next.hp = Math.min(nd.maxHp, Math.max(next.hp, Math.round(nd.maxHp * 0.75)));
        return next;
      }
      if (it.kind === 'plano_maxim') {
        retroAudio.levelUp();
        engineRef.current?.showBanner('¡Arca Maxim construida y equipada! Velocidad máxima 740.', 4.5);
        return { ...prev, inventory: inv, maximUnlocked: true, shipTier: 4, shipHp: SHIP_TIERS[4].maxHp };
      }
      if (it.kind === 'piedra_despertar') {
        retroAudio.haki();
        engineRef.current?.activateAwakening(true);
        return { ...prev, inventory: inv, fury: 100 };
      }
      return prev;
    });
  };

  const confirmReplaceDisciple = () => {
    const req = pendingLegendContract;
    if (!req) return;
    setPlayer((prev) => {
      if (!prev) return prev;
      const idx = prev.inventory.findIndex((x) => x.uid === req.item.uid);
      if (idx < 0) return prev;
      let inv = [...prev.inventory];
      if (inv[idx].qty > 1) inv[idx] = { ...inv[idx], qty: inv[idx].qty - 1 };
      else inv.splice(idx, 1);

      // Return all equipped items of old Disciple automatically to Captain's inventory
      if (prev.disciple?.equipment) {
        DISCIPLE_EQUIP_SLOTS.forEach(({ key }) => {
          const oldItem = prev.disciple?.equipment?.[key];
          if (oldItem) inv = addItemToInventory(inv, oldItem);
        });
      }

      const nd = createDisciple(undefined, req.tier);
      retroAudio.levelUp();
      engineRef.current?.notifyDiscipleRecruited(nd.name, req.tier);
      return {
        ...prev,
        inventory: inv,
        disciple: nd,
      };
    });
    setPendingLegendContract(null);
  };

  const setDiscipleMode = (mode: DiscipleMode) => {
    engineRef.current?.setDiscipleMode(mode);
  };

  const upgradeDiscipleStat = (stat: keyof DiscipleStats) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      const d = prev.disciple;
      const cost = getDiscipleUpgradeCost(d, stat);
      if (d.potential < cost) {
        engineRef.current?.showBanner(`Potencial insuficiente (necesitas ${cost.toLocaleString('es-ES')}).`);
        return prev;
      }
      const cls = DISCIPLE_CLASSES[d.classType];
      const step = cls.growth[stat === 'maxHp' ? 'hp' : stat === 'maxStamina' ? 'stamina' : stat];
      const nextStats: DiscipleStats = {
        ...d.stats,
        [stat]: stat === 'crit' ? Math.min(80, d.stats.crit + step) : d.stats[stat] + step,
      };
      const updatedDisciple = {
        ...d,
        potential: d.potential - cost,
        stats: nextStats,
      };
      const derived = computeDiscipleDerived(updatedDisciple, false, false);
      if (stat === 'maxHp') updatedDisciple.hp = Math.min(derived.maxHp, d.hp + step);
      if (stat === 'maxStamina') updatedDisciple.stamina = Math.min(derived.maxStamina, d.stamina + step);
      retroAudio.coin();
      return { ...prev, disciple: updatedDisciple };
    });
  };

  const equipToDisciple = (it: ItemInstance) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      const check = getDiscipleGearReqOk(prev.disciple, it);
      if (!check.ok) {
        engineRef.current?.showBanner(check.reason || 'Incompatible con el Grumete.', 3.0);
        return prev;
      }
      const dSlot = discipleEquipSlotFromItemSlot(it.slot);
      if (!dSlot) return prev;
      let inv = prev.inventory.filter((x) => x.uid !== it.uid);
      const oldEq = prev.disciple.equipment[dSlot];
      if (oldEq) inv = addItemToInventory(inv, oldEq);
      retroAudio.coin();
      return {
        ...prev,
        inventory: inv,
        disciple: {
          ...prev.disciple,
          equipment: { ...prev.disciple.equipment, [dSlot]: it },
        },
      };
    });
  };

  const unequipFromDisciple = (slot: DiscipleEquipSlot) => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      const cur = prev.disciple.equipment[slot];
      if (!cur) return prev;
      const nextInv = addItemToInventory(prev.inventory, cur);
      if (nextInv.length === prev.inventory.length && nextInv === prev.inventory) {
        engineRef.current?.showBanner('Mochila llena (30/30).');
        return prev;
      }
      const nextEq = { ...prev.disciple.equipment };
      delete nextEq[slot];
      return {
        ...prev,
        inventory: nextInv,
        disciple: { ...prev.disciple, equipment: nextEq },
      };
    });
  };

  const toggleDiscipleAutoStat = () => {
    setPlayer((prev) => {
      if (!prev || !prev.disciple) return prev;
      const nextAuto = prev.disciple.autoStat === false;
      engineRef.current?.showBanner(
        nextAuto
          ? `Auto-Mejora ACTIVADA: ${prev.disciple.name} decidirá qué stat subir.`
          : 'Auto-Mejora DESACTIVADA: ahora tú eliges qué stats subir.',
        2.6,
      );
      return {
        ...prev,
        disciple: { ...prev.disciple, autoStat: nextAuto },
      };
    });
  };

  const feedFruitToDisciple = (it: ItemInstance, skipConfirm = false) => {
    if (it.kind !== 'fruta' || !it.fruitId) return;
    const cur = playerRef.current;
    if (!cur?.disciple) {
      engineRef.current?.showBanner('Primero recluta un Grumete Aprendiz.');
      return;
    }
    if (cur.disciple.devilFruit && !skipConfirm) {
      setPendingDiscipleFruit(it);
      return;
    }
    setPlayer((prev) => {
      if (!prev || !prev.disciple || !it.fruitId) return prev;
      const idx = prev.inventory.findIndex((x) => x.uid === it.uid);
      if (idx < 0) return prev;
      const inv = [...prev.inventory];
      if (inv[idx].qty > 1) inv[idx] = { ...inv[idx], qty: inv[idx].qty - 1 };
      else inv.splice(idx, 1);
      const updated = { ...prev.disciple, devilFruit: it.fruitId };
      const dd = computeDiscipleDerived(updated, false, false);
      updated.hp = Math.min(dd.maxHp, Math.max(updated.hp, Math.round(dd.maxHp * 0.75)));
      engineRef.current?.notifyDiscipleFruitFed(updated.name, it.fruitId);
      return { ...prev, inventory: inv, disciple: updated };
    });
    setPendingDiscipleFruit(null);
  };

  const sellItem = (it: ItemInstance) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const inv = prev.inventory.filter((x) => x.uid !== it.uid);
      retroAudio.coin();
      return { ...prev, inventory: inv, berries: prev.berries + Math.max(10, Math.round(it.price * 0.45 * it.qty)) };
    });
  };

  const upgradeEquip = (
    slot: EquipSlot,
    useProtector: boolean,
    stoneKind: 'piedra_mejora' | 'piedra_mejora_2' | 'piedra_mejora_3' = 'piedra_mejora',
  ) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const it = prev.equipment[slot];
      if (!it) return prev;
      const cur = it.upgradeLevel || 0;
      if (cur >= 15) return prev;
      const cfg = upgradeConfig(cur + 1);
      const stoneBonus = stoneKind === 'piedra_mejora_3' ? 0.25 : stoneKind === 'piedra_mejora_2' ? 0.12 : 0;
      const effectiveChance = Math.min(1, cfg.chance + stoneBonus);
      const stoneCount = prev.inventory.filter((i) => i.kind === stoneKind).reduce((s, i) => s + i.qty, 0);
      if (prev.berries < cfg.berries || stoneCount < cfg.stones) return prev;

      let inv = [...prev.inventory];
      for (let i = 0; i < cfg.stones; i++) inv = consumeOneByKind(inv, stoneKind);
      const hasDust = prev.inventory.some((i) => i.kind === 'polvo_protector');
      const protectedRun = useProtector && hasDust && cur >= 5;
      if (protectedRun) inv = consumeOneByKind(inv, 'polvo_protector');

      const ok = Math.random() < effectiveChance;
      retroAudio.upgrade(ok);
      const nextLvl = ok ? cur + 1 : cur >= 5 && !protectedRun ? cur - 1 : cur;
      engineRef.current?.showBanner(
        ok
          ? `¡Mejora exitosa! ${it.name} ahora es +${nextLvl}`
          : protectedRun
            ? `Fallo protegido por Polvo Protector (${it.name} sigue en +${nextLvl})`
            : `Fallo al mejorar (${it.name} ahora es +${nextLvl})`,
        3,
      );
      return {
        ...prev,
        berries: prev.berries - cfg.berries,
        inventory: inv,
        equipment: { ...prev.equipment, [slot]: { ...it, upgradeLevel: nextLvl } },
      };
    });
  };

  const buyItem = (tplId: string) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const tpl = ITEM_TEMPLATES[tplId];
      if (!tpl || prev.berries < tpl.price) return prev;
      const nextInv = addItemToInventory(prev.inventory, makeItem(tplId, 1));
      if (nextInv.length === prev.inventory.length && nextInv === prev.inventory) {
        engineRef.current?.showBanner('Mochila llena (30/30).');
        return prev;
      }
      retroAudio.coin();
      engineRef.current?.showBanner(`Compraste ${tpl.name}`, 1.8);
      return { ...prev, berries: prev.berries - tpl.price, inventory: nextInv };
    });
  };

  const claimQuest = (questIdOverride?: string) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const targetId = questIdOverride || prev.activeQuestId;
      if (!targetId) return prev;
      const qDef = QUESTS.find((q) => q.id === targetId);
      const st = prev.questStates[targetId];
      if (!qDef || !st?.done || st.claimed) return prev;
      let inv = prev.inventory;
      if (qDef.rewardItem) inv = addItemToInventory(inv, makeItem(qDef.rewardItem, 1));
      const nextStates: Record<string, typeof st> = {
        ...prev.questStates,
        [qDef.id]: { ...st, done: true, claimed: true },
      };

      // Check if the player completed the last unclaimed quest on this island
      const sameIslandUnclaimed = QUESTS.find(
        (q) => q.zoneId === qDef.zoneId && !q.isDaily && !nextStates[q.id]?.claimed,
      );

      let nextActiveId: string | null = null;
      if (sameIslandUnclaimed) {
        nextActiveId = sameIslandUnclaimed.id;
      } else {
        // Walk forward along nextId chain safely (cycle-guarded) to find the next unclaimed quest
        const visited = new Set<string>([qDef.id]);
        let cursor = qDef.nextId;
        while (cursor && !visited.has(cursor)) {
          visited.add(cursor);
          if (!nextStates[cursor]?.claimed) {
            nextActiveId = cursor;
            break;
          }
          const cDef = QUESTS.find((q) => q.id === cursor);
          cursor = cDef?.nextId;
        }
        if (!nextActiveId) {
          const fallback = QUESTS.find((q) => !q.isDaily && !nextStates[q.id]?.claimed);
          nextActiveId = fallback ? fallback.id : null;
        }
      }

      // Only initialize nextActiveId if it has NO existing state (never reset progress/done/claimed!)
      if (nextActiveId && !nextStates[nextActiveId]) {
        nextStates[nextActiveId] = { id: nextActiveId, progress: 0, done: false, claimed: false };
      }

      const islandAllDone = !sameIslandUnclaimed;
      if (islandAllDone && nextActiveId) {
        const nDef = QUESTS.find((q) => q.id === nextActiveId);
        engineRef.current?.showBanner(
          `¡Isla completada! Siguiente destino desbloqueado${nDef ? `: ${nDef.title}` : ''}.`,
          4.0,
        );
      } else if (!nextActiveId) {
        engineRef.current?.showBanner('¡Completaste todas las misiones de la historia!', 4.5);
      }

      retroAudio.levelUp();
      return {
        ...prev,
        berries: prev.berries + qDef.berries,
        rubies: prev.rubies + qDef.rubies,
        bounty: prev.bounty + qDef.bounty,
        exp: prev.exp + qDef.exp,
        inventory: inv,
        questStates: nextStates,
        activeQuestId: nextActiveId,
      };
    });
  };

  const claimDaily = () => {
    setPlayer((prev) => {
      if (!prev || !prev.dailyQuest || !prev.dailyDone) return prev;
      retroAudio.coin();
      const q = prev.dailyQuest;
      return {
        ...prev,
        berries: prev.berries + q.berries,
        rubies: prev.rubies + q.rubies,
        bounty: prev.bounty + q.bounty,
        exp: prev.exp + q.exp,
        dailyQuest: generateDailyQuest(hud.zoneId),
        dailyProgress: 0,
        dailyDone: false,
      };
    });
  };

  const selectQuest = (questId: string) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const qDef = QUESTS.find((q) => q.id === questId);
      if (!qDef) return prev;
      const cur = prev.questStates[questId];
      if (cur?.claimed) return prev;
      const nextStates = cur
        ? prev.questStates
        : { ...prev.questStates, [questId]: { id: questId, progress: 0, done: false, claimed: false } };
      engineRef.current?.showBanner(`Misión activa: ${qDef.title}`, 2.4);
      return { ...prev, activeQuestId: questId, questStates: nextStates };
    });
  };

  const newDaily = () => {
    setPlayer((prev) => (prev ? { ...prev, dailyQuest: generateDailyQuest(hud.zoneId), dailyProgress: 0, dailyDone: false } : prev));
  };

  const buyShip = (tier: ShipTier) => {
    setPlayer((prev) => {
      if (!prev || prev.shipTier >= tier) return prev;
      const ship = SHIP_TIERS[tier];
      if (ship.requiresPlan && !prev.maximUnlocked) {
        engineRef.current?.showBanner('Necesitas el Plano: Arca Maxim de Dios Enel.');
        return prev;
      }
      if (prev.berries < ship.cost) return prev;
      retroAudio.levelUp();
      engineRef.current?.showBanner(`¡Construiste tu ${ship.name}!`, 3);
      return { ...prev, berries: prev.berries - ship.cost, shipTier: tier, shipHp: ship.maxHp };
    });
  };

  const buyPet = (id: PetId) => {
    setPlayer((prev) => {
      if (!prev || prev.ownedPets.includes(id)) return prev;
      const pet = PETS[id];
      if (pet.priceBerries > 0 && prev.berries < pet.priceBerries) return prev;
      if (pet.priceRubies > 0 && prev.rubies < pet.priceRubies) return prev;
      retroAudio.coin();
      return {
        ...prev,
        berries: prev.berries - pet.priceBerries,
        rubies: prev.rubies - pet.priceRubies,
        ownedPets: [...prev.ownedPets, id],
        activePet: id,
      };
    });
  };

  const unlockHaki = () => {
    if (activeNpcRole !== 'ray') {
      engineRef.current?.showBanner('Debes visitar y hablar con Maestro Ray en Villa Payaso · Puerto.', 3.4);
      return;
    }
    setPlayer((prev) => {
      if (!prev || prev.level < 25 || prev.hakiUnlocked) return prev;
      retroAudio.haki();
      engineRef.current?.showBanner(
        '¡Haki Desbloqueado! [H] Armadura I (solo arma) — Entrena peleando hasta Cuerpo Completo y Ryuo Púrpura.',
        4.6,
      );
      return { ...prev, hakiUnlocked: true, armaduraXp: prev.armaduraXp || 0 };
    });
  };

  const awakenCurrentFruit = () => {
    setPlayer((prev) => {
      if (!prev || !prev.devilFruit) return prev;
      const fid = prev.devilFruit;
      if (prev.awakenedFruits?.includes(fid)) return prev;
      if (prev.level < AWAKENING_REQ_LEVEL) {
        engineRef.current?.showBanner(`Requiere Nivel ${AWAKENING_REQ_LEVEL}+.`);
        return prev;
      }
      const hasStone = prev.inventory.some((i) => i.kind === 'piedra_despertar');
      if (!hasStone || prev.berries < AWAKENING_REQ_BERRIES) {
        engineRef.current?.showBanner('Necesitas 1x Piedra de Despertar y 500,000 Berries.');
        return prev;
      }
      const inv = consumeOneByKind(prev.inventory, 'piedra_despertar');
      const nextAwk = [...(prev.awakenedFruits || []), fid];
      engineRef.current?.triggerAwakeningRitual();
      return {
        ...prev,
        berries: prev.berries - AWAKENING_REQ_BERRIES,
        inventory: inv,
        awakenedFruits: nextAwk,
      };
    });
  };

  const quickPotion = (kind: 'pocion_hp' | 'pocion_mp') => {
    const it = player?.inventory.find((i) => i.kind === kind);
    if (it) useItem(it);
  };

  const handleTouchChange = (next: TouchInputState) => {
    setTouchState(next);
    engineRef.current?.setTouch(next);
  };

  const triggerKeySkill = (k: 'U' | 'I' | 'O' | 'P' | 'K' | 'L' | 'H' | 'G' | 'R') => {
    if (!player || !engineRef.current) return;
    if (k === 'H') return engineRef.current.activateArmadura();
    if (k === 'G') return engineRef.current.activateObservacion();
    if (k === 'R') return engineRef.current.activateAwakening();
    if (k === 'K' || k === 'L') {
      if (!player.devilFruit) return;
      const sk = DEVIL_FRUITS[player.devilFruit].skills[k === 'K' ? 0 : 1];
      if (sk) engineRef.current.useSkill(sk);
      return;
    }
    const idx = ['U', 'I', 'O', 'P'].indexOf(k);
    const sk = CLASSES[player.classId].skills[idx];
    if (sk) engineRef.current.useSkill(sk);
  };

  if (!player) {
    return (
      <MainMenu
        savedPlayer={savedPlayer}
        cloudAccount={cloudAccount}
        authLoading={authLoading}
        onContinue={handleContinue}
        onStartNew={handleStartNew}
        onLoginSuccess={handleLoginSuccess}
        onLogout={() => {
          void handleLogoutAccount();
        }}
      />
    );
  }

  const cls = CLASSES[player.classId];
  const rank = getBountyRank(player.bounty);
  const fruit = player.devilFruit ? DEVIL_FRUITS[player.devilFruit] : null;
  const activeQuest = player.activeQuestId ? QUESTS.find((q) => q.id === player.activeQuestId) : null;
  const activeQState = player.activeQuestId ? player.questStates[player.activeQuestId] : null;
  const hpPotCount = player.inventory.filter((i) => i.kind === 'pocion_hp').reduce((s, i) => s + i.qty, 0);
  const mpPotCount = player.inventory.filter((i) => i.kind === 'pocion_mp').reduce((s, i) => s + i.qty, 0);

  const uiScaleCls =
    settings.uiScale === 'compacto'
      ? 'scale-90'
      : settings.uiScale === 'grande'
        ? 'scale-110'
        : 'scale-100';

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#091522] select-none">
      {/* 2D HTML5 Canvas World */}
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* CSS Fade-Out / Fade-In Overlay for Zone Portal Transitions */}
      <div
        className={`fixed inset-0 z-50 bg-[#040911] pointer-events-none transition-opacity duration-200 ${
          zoneFade ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Top-Left Pirate HUD */}
      <div className={`fixed top-3 left-3 z-20 flex flex-col gap-2 pointer-events-none origin-top-left transition-transform ${uiScaleCls}`}>
      <div className="flex items-start gap-2.5">
        {/* Mini Wanted Poster */}
        <div className="wanted-paper w-28 rounded-lg border-2 border-[#5c3a21] px-2 py-2 text-center shadow-lg text-[#2c1a0e]">
          <div className="font-display text-[11px] font-black tracking-wider leading-none">WANTED</div>
          <div className="text-[11px] font-bold truncate mt-1">{player.name}</div>
          <div className="font-mono-num text-[12.5px] font-extrabold text-[#7f1d1d] mt-0.5 leading-tight">
            ฿ {player.bounty.toLocaleString('es-ES')}
          </div>
          <div className="text-[10.5px] font-bold leading-tight mt-0.5" style={{ color: '#451a03' }}>
            {rank.title}
          </div>
        </div>

        {/* Stat Bars & Currency */}
        <div className="w-72 rounded-xl naval-card p-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[13px] font-bold text-[#fbbf24] shrink-0">
              Nv.{player.level} · {cls.name}
            </span>
            <span className="text-[11.5px] font-bold truncate text-[#f1f5f9]" title={hud.zoneName}>
              {hud.zoneName}
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold leading-none">
            <span
              className={`px-2 py-1 rounded border ${
                hud.isSafeZone
                  ? 'bg-[#052e16] border-[#4ade80]/60 text-[#86efac]'
                  : 'bg-[#450a0a] border-[#f87171]/60 text-[#fecaca]'
              }`}
            >
              {hud.isSafeZone ? 'ZONA SEGURA · Sin combate' : 'ZONA DE COMBATE'}
            </span>
            {hud.isSafeZone && <span className="text-[#cbd5e1]">NPCs</span>}
          </div>

          {/* HP */}
          <div className="h-5 rounded-md bg-black/75 border border-white/10 overflow-hidden relative">
            <div className="h-full bg-[#dc2626] bar-gloss" style={{ width: `${Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100)}%` }} />
            <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[11.5px] font-bold text-white hud-text-shadow">
              HP {Math.round(hud.hp)}/{hud.maxHp}
            </span>
          </div>
          {/* MP */}
          <div className="h-[18px] rounded-md bg-black/75 border border-white/10 overflow-hidden relative">
            <div className="h-full bg-[#2563eb] bar-gloss" style={{ width: `${Math.min(100, (hud.mp / Math.max(1, hud.maxMp)) * 100)}%` }} />
            <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[11px] font-bold text-white hud-text-shadow">
              MP {Math.round(hud.mp)}/{hud.maxMp}
            </span>
          </div>
          {/* XP */}
          <div className="h-4 rounded-md bg-black/75 border border-white/10 overflow-hidden relative">
            <div className="h-full bg-[#eab308] bar-gloss" style={{ width: `${Math.min(100, (player.exp / Math.max(1, player.expNext)) * 100)}%` }} />
            <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[10.5px] font-extrabold text-white hud-text-shadow">
              XP {player.exp}/{player.expNext}
            </span>
          </div>
          {/* Willpower (Haki) & Fury (Awakening) */}
          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <div className="h-2.5 rounded bg-black/70 overflow-hidden" title="Voluntad (Haki)">
              <div className="h-full bg-[#a855f7]" style={{ width: `${Math.min(100, hud.will)}%` }} />
            </div>
            <div className="h-2.5 rounded bg-black/70 overflow-hidden" title="Furia (Despertar R)">
              <div className="h-full bg-[#ec4899]" style={{ width: `${Math.min(100, hud.fury)}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-0.5 font-mono-num text-xs">
            <span className="text-[#fde047] font-bold">฿ {player.berries.toLocaleString('es-ES')}</span>
            <span className="text-[#fca5a5] font-bold">{player.rubies} Rubíes</span>
            {player.statPoints > 0 && (
              <span className="text-[#38bdf8] font-bold">+{player.statPoints} pts</span>
            )}
          </div>
          {(() => {
            const todayKey = getTodayUtcKey(Date.now() + serverClockOffsetRef.current);
            const claimedToday = player.dailyRubyDate === todayKey;
            return (
              <div className="text-[10.5px] font-semibold flex items-center justify-between">
                {claimedToday ? (
                  <span className="text-[#94a3b8]">Rubíes diarios: 2/2 ✓</span>
                ) : (
                  <span className="text-[#fda4af]">+2 Rubíes diarios: derrota 1 enemigo</span>
                )}
              </div>
            );
          })()}
          <div className="flex items-center justify-between border-t border-white/15 pt-1 text-xs font-mono-num">
            <span className={`font-bold ${hud.underpoweredZone ? 'text-[#fb923c]' : 'text-[#4ade80]'}`}>
              Poder: {(hud.playerPower ?? computePower(player)).toLocaleString('es-ES')}
            </span>
            {Boolean(hud.zoneMinPower) && (
              <span className={hud.underpoweredZone ? 'text-[#fca5a5] font-bold' : 'text-[#cbd5e1]'}>
                Rec.: {(hud.zoneMinPower || 0).toLocaleString('es-ES')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mini-HUD Discípulo / Grumete Aprendiz */}
      {hud.disciple && (() => {
        const disc = hud.disciple;
        const meta = DISCIPLE_TIER_META[disc.tier || 'NORMAL'];
        const clsInfo = DISCIPLE_CLASSES[disc.classType];
        const hpPct = Math.max(0, Math.min(100, (disc.hp / Math.max(1, disc.maxHp)) * 100));
        const stPct = Math.max(0, Math.min(100, (disc.stamina / Math.max(1, disc.maxStamina)) * 100));
        const modeButtons: { mode: DiscipleMode; label: string }[] = [
          { mode: 'FOLLOW', label: 'Seguir' },
          { mode: 'PROTECT', label: 'Proteger' },
          { mode: 'ATTACK', label: 'Atacar' },
          { mode: 'HIDE', label: 'Barco' },
        ];
        return (
          <div
            className="w-[340px] rounded-xl bg-[#071320]/92 border-2 p-2.5 shadow-xl pointer-events-auto space-y-1.5"
            style={{ borderColor: meta.borderColor }}
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setModalTab('grumete')}
                className="flex items-center gap-1.5 min-w-0 cursor-pointer hover:brightness-115 text-left"
              >
                <span
                  className="w-6 h-6 rounded-md border flex items-center justify-center shrink-0 text-[11px] font-black"
                  style={{ borderColor: meta.borderColor, backgroundColor: meta.badgeBg, color: meta.badgeText }}
                >
                  {disc.classType === 'BRAWLER' ? '⚔' : disc.classType === 'SWORDSMAN' ? '✦' : '✚'}
                </span>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-bold text-white truncate leading-none">
                    {disc.name} <span className="text-[#94a3b8] font-normal">· {clsInfo.shortName}</span>
                  </div>
                  <div className="text-[10px] font-mono-num text-[#fde047] mt-0.5 leading-none">
                    Poder {formatPowerCompact(disc.power)} · Pot {formatPowerCompact(disc.potential)}
                  </div>
                </div>
              </button>
              <span
                className="px-1.5 py-0.5 rounded text-[9.5px] font-black shrink-0 border"
                style={{ backgroundColor: meta.badgeBg, color: meta.badgeText, borderColor: `${meta.borderColor}88` }}
              >
                {meta.shortBadge}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div className="h-3.5 rounded bg-black/75 border border-white/10 overflow-hidden relative">
                <div
                  className="h-full"
                  style={{
                    width: `${(disc.respawnSec || 0) > 0 ? 100 : hpPct}%`,
                    backgroundColor: (disc.respawnSec || 0) > 0 ? '#7f1d1d' : '#16a34a',
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[9.5px] font-bold text-white hud-text-shadow">
                  {(disc.respawnSec || 0) > 0 ? `KO · Reaparece ${disc.respawnSec}s` : `HP ${Math.round(disc.hp)}/${disc.maxHp}`}
                </span>
              </div>
              <div className="h-3.5 rounded bg-black/75 border border-white/10 overflow-hidden relative">
                <div
                  className="h-full"
                  style={{ width: `${stPct}%`, backgroundColor: disc.hungry ? '#ef4444' : '#f59e0b' }}
                />
                <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[9.5px] font-bold text-white hud-text-shadow">
                  {disc.hungry ? '¡HAMBRE!' : `EST ${Math.round(disc.stamina)}/${disc.maxStamina}`}
                </span>
              </div>
            </div>

            {(disc.furiaActive || disc.duoActiveSec > 0 || disc.hakiActive || disc.devilFruit || disc.autoStat) && (
              <div className="flex flex-wrap gap-1 text-[9.5px] font-black">
                {disc.duoActiveSec > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#0c4a6e] text-[#67e8f9] border border-[#38bdf8]/60">
                    DÚO {Math.floor(disc.duoActiveSec / 60)}:{String(disc.duoActiveSec % 60).padStart(2, '0')}
                  </span>
                )}
                {disc.furiaActive && (
                  <span className="px-1.5 py-0.5 rounded bg-[#450a0a] text-[#fca5a5] border border-[#ef4444]/70">
                    FURIA +30%
                  </span>
                )}
                {disc.hakiActive && (
                  <span className="px-1.5 py-0.5 rounded bg-[#422006] text-[#fde047] border border-[#fbbf24]/70">
                    HAKI +45%
                  </span>
                )}
                {disc.devilFruit && (
                  <span
                    className="px-1.5 py-0.5 rounded border text-white"
                    style={{
                      borderColor: DEVIL_FRUITS[disc.devilFruit].auraColor,
                      backgroundColor: 'rgba(15,23,42,0.85)',
                      color: DEVIL_FRUITS[disc.devilFruit].auraColor,
                    }}
                  >
                    {disc.phoenixActive ? 'FÉNIX' : DEVIL_FRUITS[disc.devilFruit].name.split(' ')[0].toUpperCase()}
                  </span>
                )}
                {disc.autoStat && (
                  <span className="px-1.5 py-0.5 rounded bg-[#052e16]/80 text-[#86efac] border border-[#22c55e]/50">
                    AUTO
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-4 gap-1">
              {modeButtons.map((b) => {
                const active = disc.mode === b.mode;
                const onCd = disc.modeCd > 0 && !active;
                return (
                  <button
                    key={b.mode}
                    type="button"
                    disabled={onCd}
                    onClick={() => setDiscipleMode(b.mode)}
                    className={`py-1 rounded text-[10px] font-bold border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-[#d4a24c] text-[#091522] border-[#fde047]'
                        : 'bg-[#0c1d2e] text-[#cbd5e1] border-white/15 hover:border-[#38bdf8]'
                    }`}
                  >
                    {onCd ? `${disc.modeCd.toFixed(0)}s` : b.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}
      </div>

      {/* Top-Right Controls & Quest Tracker */}
      <div className={`fixed top-3 right-3 z-20 flex flex-col items-end gap-2 w-80 origin-top-right transition-transform ${uiScaleCls}`}>
        <div className="flex flex-wrap justify-end items-center gap-1.5">
          <div
            className="px-2.5 py-1.5 rounded-md border border-[#38bdf8]/45 bg-[#071525]/95 text-[#e0f2fe] text-xs font-bold flex items-center gap-1.5 font-mono-num shadow"
            title="Horario global del mundo (24h · 1 día del juego = 1 hora real)"
          >
            {gameClock.phase === 'dia' && <Sun className="w-3.5 h-3.5 text-[#fde047]" />}
            {gameClock.phase === 'noche' && <Moon className="w-3.5 h-3.5 text-[#a5b4fc]" />}
            {gameClock.phase === 'alba' && <Sunrise className="w-3.5 h-3.5 text-[#fdba74]" />}
            {gameClock.phase === 'ocaso' && <Sunset className="w-3.5 h-3.5 text-[#fb7185]" />}
            <span>{gameClock.formatted}</span>
            <span className="text-[10px] font-sans font-semibold text-[#94a3b8] uppercase tracking-wider">
              {gameClock.phaseLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setOnlineTab('eventos');
              setOnlineOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-md border border-[#fbbf24]/70 bg-[#2a1d06]/95 text-[#fde047] text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-110"
            title="Eventos y Jefes Mundiales"
          >
            <Clock className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span>Eventos ({worldEvents.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlineTab('chat');
              setOnlineOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-md border border-[#38bdf8]/60 bg-[#0b1f33]/95 text-[#e0f2fe] text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-110"
            title="Chat, Jugadores, Grupo y Tripulación"
          >
            <Users className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span>
              {wsConnected
                ? `Online: ${remotePlayers.length + 1}`
                : onlineConnecting
                  ? 'Conectando...'
                  : 'Reintentar'}
            </span>
          </button>
          {cloudAccount?.isAdmin && (
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="px-2.5 py-1.5 rounded-md border border-[#fde047] bg-[#3b2a08]/95 text-[#fde047] text-xs font-black flex items-center gap-1.5 cursor-pointer hover:brightness-115 shadow"
              title="Panel de Administrador"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="px-2.5 py-1.5 rounded-md border border-[#d4a24c]/60 bg-[#0e1b29]/95 text-[#fef3c7] text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-110"
            title="Ajustes y controles"
          >
            <Settings className="w-3.5 h-3.5 text-[#fbbf24]" />
            <span>Ajustes</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setSettings((prev) => ({ ...prev, showTouchControls: !prev.showTouchControls }))
            }
            className={`px-2.5 py-1.5 rounded-md border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              showTouch ? 'bg-[#d4a24c] text-[#091522] border-[#fbbf24]' : 'bg-[#0e1b29]/95 text-[#e2e8f0] border-white/20'
            }`}
            title="Controles táctiles"
          >
            <Gamepad2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const nextOn = !(settings.bgmEnabled || settings.sfxEnabled);
              setSettings((prev) => ({ ...prev, bgmEnabled: nextOn, sfxEnabled: nextOn }));
            }}
            className="p-2 rounded-md border border-white/20 bg-[#0e1b29]/95 text-[#e2e8f0] cursor-pointer"
            title="Audio"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
        {/* Quick Emote Bar */}
        <div className="flex items-center gap-1 bg-[#0c1826]/85 border border-white/15 rounded-md px-1.5 py-1">
          {['👋', '😂', '⚔️', '🔥', '🏴‍☠️', '❤️'].map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => {
                engineRef.current?.setLocalEmote(em);
                onlineRef.current?.sendEmote(em);
              }}
              className="w-6 h-6 rounded hover:bg-white/15 text-xs cursor-pointer"
              title="Emote"
            >
              {em}
            </button>
          ))}
        </div>

        {/* Quest Tracker */}
        <div className="w-full rounded-xl border border-[#d4a24c]/45 bg-[#0c1826]/95 p-3 text-xs leading-snug space-y-2 shadow-xl pointer-events-auto">
          {activeQuest && (
            <div className="w-full text-left">
              <div className="flex items-center gap-1.5 flex-wrap">
                {activeQuest.type === 'buscar' ? (
                  <span className="px-1.5 py-0.5 rounded bg-[#064e3b] border border-[#34d399]/60 text-[#6ee7b7] text-[10px] font-bold tracking-wide">
                    BÚSQUEDA
                  </span>
                ) : null}
                <div className="text-[#fbbf24] text-[13px] font-bold">! {activeQuest.title}</div>
              </div>
              <div className="text-[#e2e8f0] mt-0.5">
                {activeQState?.done
                  ? '¡Lista! Entrega en el NPC de Misiones (?)'
                  : activeQuest.type === 'buscar'
                    ? `${activeQuest.questItemIcon || '✦'} ${activeQState?.progress || 0}/${activeQuest.required} ${activeQuest.questItemName || 'Objeto'} · ${Math.round((activeQuest.dropChance ?? 0.55) * 100)}% drop`
                    : `${activeQState?.progress || 0}/${activeQuest.required} · ${activeQuest.desc}`}
              </div>
            </div>
          )}
          {player.dailyQuest && (
            <div className="w-full text-left border-t border-white/15 pt-1.5">
              <div className="text-[#38bdf8] font-bold">Diaria: {player.dailyQuest.title}</div>
              <div className="text-[#cbd5e1] mt-0.5">
                {player.dailyDone
                  ? '¡Completada! Cobra en el Tablón/NPC'
                  : `${player.dailyProgress}/${player.dailyQuest.required}`}
              </div>
            </div>
          )}
          <div className="border-t border-white/15 pt-1.5 text-[#fca5a5] font-mono-num text-[11.5px] font-semibold">
            {hud.seaKingActive
              ? `¡Rey Marino ACTIVO en ${hud.seaKingZoneName || 'Ruta Marina'}!`
              : `Rey Marino en ${Math.floor(hud.seaKingTimerSec / 60)}m ${hud.seaKingTimerSec % 60}s`}
          </div>
          <div className="border-t border-white/15 pt-1.5 text-[#fef08a] font-mono-num text-[11.5px] font-semibold">
            {hud.krakenActive
              ? `¡Kraken Abisal ACTIVO en ${hud.krakenZoneName || 'Ruta Marina'}!`
              : `Kraken Abisal en ${Math.floor((hud.krakenTimerSec ?? 3600) / 60)}m ${String((hud.krakenTimerSec ?? 3600) % 60).padStart(2, '0')}s`}
          </div>
          {hud.seaStormActive && (
            <div className="border-t border-white/15 pt-1.5 text-[#7dd3fc] text-[11.5px] font-semibold">
              ⛈ Tormenta marina activa
            </div>
          )}
          <div className="border-t border-white/15 pt-1.5 text-[#ddd6fe] font-mono-num text-[11.5px] font-semibold">
            {hud.wildFruitActive
              ? `¡Fruta Salvaje brotó en ${hud.wildFruitZoneName || 'alguna isla'}!`
              : `Fruta Salvaje en ${Math.floor((hud.wildFruitTimerSec ?? 600) / 60)}m ${(hud.wildFruitTimerSec ?? 600) % 60}s`}
          </div>
        </div>
      </div>

      {/* Center Top Boss Bar / Rare Drop Banner / Environment Notices */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none max-w-lg w-full px-4">
        {hud.rareBanner && (
          <div className="w-full rounded-xl border-2 border-[#fbbf24] bg-[#2a1d06]/95 px-4 py-2.5 text-center shadow-2xl">
            <div className="font-display text-sm font-black tracking-wider text-[#fde047] uppercase">
              {hud.rareBanner.title}
            </div>
            <div className="text-xs font-bold mt-0.5" style={{ color: hud.rareBanner.color }}>
              {hud.rareBanner.subtitle}
            </div>
          </div>
        )}
        {hud.bossBar && (
          <div className={`w-full rounded-xl border bg-[#0c1826]/95 px-3.5 py-2 shadow-xl ${
            hud.bossBar.dying
              ? 'border-[#f97316]/80'
              : hud.bossBar.guarding
                ? 'border-[#38bdf8]/85'
                : hud.bossBar.phase2
                  ? 'border-[#ef4444]/90'
                  : 'border-[#fbbf24]/70'
          }`}>
            <div className="flex justify-between items-center text-xs font-bold text-[#fbbf24] gap-2">
              <span className="truncate flex items-center gap-1.5">
                {hud.bossBar.name}
                {hud.bossBar.dying && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#f97316]/25 text-[#fed7aa] border border-[#f97316]/60">CAÍDO</span>}
                {!hud.bossBar.dying && hud.bossBar.phase2 && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#dc2626]/30 text-[#fecaca] border border-[#ef4444]/60">FURIA II</span>}
                {!hud.bossBar.dying && hud.bossBar.guarding && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0284c7]/30 text-[#bae6fd] border border-[#38bdf8]/60">BLOQUEO</span>}
              </span>
              <span className="font-mono-num shrink-0">Nv.{hud.bossBar.level} · {Math.round(hud.bossBar.hp)}/{hud.bossBar.maxHp}</span>
            </div>
            <div className="h-3.5 mt-1.5 rounded bg-black/75 overflow-hidden border border-white/10">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.bossBar.guarding ? 'bg-[#38bdf8]' : hud.bossBar.phase2 ? 'bg-[#dc2626]' : 'bg-[#ef4444]'
                }`}
                style={{ width: `${Math.max(0, (hud.bossBar.hp / hud.bossBar.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}
        {hud.raid?.active && (
          <div className="w-full max-w-md rounded-xl border-2 border-[#fb7185]/80 bg-[#2a0914]/92 px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Flame className="w-5 h-5 text-[#fb923c] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-black uppercase tracking-wider text-[#fda4af]">
                  Raid Marineford · Oleada {hud.raid.wave}/{hud.raid.maxWaves}
                </div>
                <div className="text-xs font-bold text-[#fef3c7] truncate">
                  {hud.raid.cleared
                    ? '¡Raid completada! Recoge tu botín y regresa.'
                    : hud.raid.enemiesLeft > 0
                      ? `Enemigos restantes: ${hud.raid.enemiesLeft}`
                      : hud.raid.nextWaveSec > 0
                        ? `Siguiente oleada en ${hud.raid.nextWaveSec}s...`
                        : 'Preparando siguiente oleada...'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLeaveRaid}
              className="px-2.5 py-1.5 rounded-lg border border-[#fb923c]/70 bg-[#431407] text-[11px] font-bold text-[#fed7aa] hover:bg-[#7c2d12] cursor-pointer shrink-0"
            >
              Salir a Marineford
            </button>
          </div>
        )}
        {hud.bannerText && (
          <div className="rounded-lg border border-[#d4a24c]/70 bg-[#0c1826]/95 px-4 py-2 text-[13px] font-bold text-[#fef08a] text-center shadow-lg leading-snug">
            {hud.bannerText}
          </div>
        )}
        {hud.sandstormActive && (
          <div className="rounded-md border border-[#d97706] bg-[#451a03]/95 px-3.5 py-1.5 text-xs font-bold text-[#fde68a]">
            Tormenta de Arena en Alabasta
          </div>
        )}
        {hud.onKnockUpStream && (
          <div className="rounded-md border border-[#7dd3fc] bg-[#0c4a6e]/95 px-3.5 py-1.5 text-xs font-bold text-[#e0f2fe]">
            ¡Ascendiendo por el Knock Up Stream hacia Skypiea!
          </div>
        )}
        {hud.underleveledZone ? (
          <div className="rounded-lg border border-[#ef4444]/90 bg-[#450a0a]/95 px-4 py-1.5 text-xs font-bold text-[#fecaca] text-center shadow-lg leading-snug">
            ⚠ Nivel Insuficiente · Isla Rec. Nv.{hud.zoneMinLevel || 1} (Tú Nv.{player.level}) · Enemigos x2.5 daño y -70% daño recibido
          </div>
        ) : hud.underpoweredZone ? (
          <div className="rounded-lg border border-[#fb923c]/85 bg-[#431407]/95 px-4 py-1.5 text-xs font-bold text-[#fed7aa] text-center shadow-lg leading-snug">
            ⚠ Poder recomendado: {(hud.zoneMinPower || 0).toLocaleString('es-ES')} · Tu Poder: {(hud.playerPower ?? computePower(player)).toLocaleString('es-ES')} (Puedes explorar; combate penalizado)
          </div>
        ) : null}
        {hud.inWater && (
          <div className={`rounded-md border px-3.5 py-1.5 text-xs font-bold shadow-lg ${
            player.devilFruit
              ? 'border-[#f43f5e] bg-[#4c0519]/95 text-[#ffe4e6]'
              : 'border-[#38bdf8] bg-[#0c4a6e]/95 text-[#e0f2fe]'
          }`}>
            {player.devilFruit
              ? '¡DEBILIDAD AL AGUA x4! Pierdes vida 4 veces más rápido — ¡Sube al barco [E] o al muelle!'
              : '¡En el agua! Pierdes vida — ¡Sube al barco [E] o al muelle!'}
          </div>
        )}
      </div>

      {/* Optional Virtual Touch Controls */}
      {showTouch && (
        <TouchControls
          state={touchState}
          onChange={handleTouchChange}
          onShip={Boolean(hud.pilotingShip)}
          onSkillKey={triggerKeySkill}
        />
      )}

      {/* Bottom-Left Awakened Devil Fruit Crown Badge & Circular Z Ultimate Gauge */}
      {fruit && (() => {
        const isAwk = Boolean(hud.fruitAwakened);
        const awk = AWAKENINGS[fruit.id];
        const ratio = hud.zMaxCooldown > 0 ? Math.max(0, Math.min(1, 1 - hud.zCooldown / hud.zMaxCooldown)) : 1;
        const r = 21;
        const circ = 2 * Math.PI * r;
        const dashOffset = circ * (1 - ratio);
        return (
          <div className="fixed bottom-3 left-3 z-20 flex items-center gap-2.5 rounded-xl naval-card px-3 py-2">
            {/* Circular SVG Z Ultimate Button */}
            <button
              type="button"
              onClick={() => engineRef.current?.useZUltimate()}
              title={isAwk ? `[Z] ${awk.zName}: ${awk.zDesc}` : 'Despierta tu fruta con Sabio Vegapunk (Nv.80)'}
              className="relative w-12 h-12 flex items-center justify-center cursor-pointer shrink-0 transition-transform hover:scale-105"
            >
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 50 50">
                <circle cx="25" cy="25" r={r} fill="rgba(9,21,34,0.88)" stroke="rgba(255,255,255,0.14)" strokeWidth="4" />
                <circle
                  cx="25"
                  cy="25"
                  r={r}
                  fill="none"
                  stroke={hud.zActiveTime > 0 ? '#67e8f9' : isAwk ? '#fbbf24' : '#64748b'}
                  strokeWidth="4"
                  strokeDasharray={circ}
                  strokeDashoffset={isAwk ? dashOffset : circ}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className={`font-display font-black text-xs ${hud.zActiveTime > 0 ? 'text-[#67e8f9]' : isAwk ? 'text-[#fde047]' : 'text-[#64748b]'}`}>
                  {formatKeyLabel(settings.keybinds.ultimateZ)}
                </span>
                {hud.zActiveTime > 0 ? (
                  <span className="text-[10.5px] font-mono-num text-[#e0f2fe] font-bold">{Math.ceil(hud.zActiveTime)}s</span>
                ) : hud.zCooldown > 0 ? (
                  <span className="text-[10.5px] font-mono-num text-[#cbd5e1]">{Math.ceil(hud.zCooldown)}s</span>
                ) : null}
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1 font-display font-bold text-[13px] text-[#fde047]">
                {isAwk && <Crown className="w-4 h-4 text-[#fbbf24] shrink-0" />}
                <span className="truncate max-w-[180px]">{fruit.name}</span>
              </div>
              {isAwk ? (
                <div className="text-[11px] font-black tracking-wide text-[#67e8f9]">
                  [DESPERTADA] · {awk.tag}
                </div>
              ) : (
                <div className="text-[11px] text-[#fbbf24]/90">
                  Despertar con Sabio Vegapunk (Nv.80)
                </div>
              )}
              <div className="text-[11px] text-[#cbd5e1] truncate max-w-[185px]">
                Z: {awk.zName}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Stun Mode Cast-Lock Bar */}
      {hud.castLock && (
        <div className="fixed bottom-22 left-1/2 -translate-x-1/2 z-30 w-72 rounded-lg border border-white/30 bg-[#091522]/96 px-3.5 py-2 shadow-2xl pointer-events-none">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="truncate uppercase tracking-wide" style={{ color: hud.castLock.color }}>
              {hud.castLock.phase === 'windup' ? 'Cargando' : 'Ejecutando'}: {hud.castLock.name}
            </span>
            <span className="font-mono-num text-[#fef08a] shrink-0 ml-2">STUN</span>
          </div>
          <div className="h-2.5 mt-1.5 rounded bg-black/75 overflow-hidden">
            <div
              className="h-full transition-[width] duration-75"
              style={{
                width: `${Math.round(hud.castLock.progress * 100)}%`,
                backgroundColor: hud.castLock.color,
              }}
            />
          </div>
        </div>
      )}

      {/* Bottom Compact Action Dock */}
      <div className={`fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 rounded-xl naval-card px-2.5 py-2 max-w-[98vw] overflow-x-auto origin-bottom transition-transform ${uiScaleCls}`}>
        {/* Class Skills U I O P with Mastery Level & green [+] ready indicator */}
        {cls.skills.map((sk, idx) => {
          const cd = hud.cooldowns[sk.id] || 0;
          const sp = getSkillProgress(player, sk.id);
          const ready = sp.level < MAX_SKILL_LEVEL && sp.xp >= skillMasteryReq(sp.level);
          const isMax = sp.level >= MAX_SKILL_LEVEL;
          const locked = Boolean(hud.castLock);
          const boundKey = formatKeyLabel(
            settings.keybinds[(['skill1', 'skill2', 'skill3', 'skill4'] as const)[idx] || 'skill1']
          );
          return (
            <button
              type="button"
              key={sk.id}
              disabled={locked}
              onClick={() => engineRef.current?.useSkill(sk)}
              title={`${sk.name} Nv.${sp.level} (${sk.mpCost} MP): ${sk.desc}`}
              className={`relative w-13 h-13 rounded-lg border flex flex-col items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                isMax ? 'bg-[#2a2009] border-[#fde047]' : 'bg-[#15283d] border-white/25 hover:border-[#fbbf24]'
              }`}
            >
              <span className={`font-mono font-extrabold text-[11px] leading-none ${isMax ? 'text-[#fde047]' : 'text-[#fbbf24]'}`}>{boundKey}</span>
              <span className="text-[10px] font-medium text-[#e2e8f0] truncate max-w-[46px] mt-0.5 leading-tight">{sk.name.split(' ')[0]}</span>
              <span className={`text-[10px] font-mono-num leading-none ${isMax ? 'text-[#fde047] font-bold' : 'text-[#7dd3fc]'}`}>
                Nv.{sp.level}
              </span>
              {ready && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    setModalTab('habilidades');
                  }}
                  className="absolute -top-1.5 -right-1.5 px-1.5 rounded bg-[#16a34a] text-white font-black text-[11px] leading-tight border border-white/70 shadow cursor-pointer"
                  title="¡Maestría lista! Clic para evolucionar"
                >
                  +
                </span>
              )}
              {cd > 0 && (
                <div className="absolute inset-0 rounded-lg bg-black/78 flex items-center justify-center font-mono-num font-bold text-white text-sm">
                  {cd.toFixed(1)}
                </div>
              )}
            </button>
          );
        })}

        <div className="w-px h-9 bg-white/20 mx-0.5" />

        {/* Devil Fruit Skills K L with Mastery Level & green [+] */}
        {fruit ? (
          fruit.skills.map((sk, idx) => {
            const cd = hud.cooldowns[sk.id] || 0;
            const sp = getSkillProgress(player, sk.id);
            const ready = sp.level < MAX_SKILL_LEVEL && sp.xp >= skillMasteryReq(sp.level);
            const isMax = sp.level >= MAX_SKILL_LEVEL;
            const locked = Boolean(hud.castLock);
            const boundFruitKey = formatKeyLabel(idx === 0 ? settings.keybinds.fruit1 : settings.keybinds.fruit2);
            return (
              <button
                type="button"
                key={sk.id}
                disabled={locked}
                onClick={() => engineRef.current?.useSkill(sk)}
                title={`${fruit.name} - ${sk.name} Nv.${sp.level}: ${sk.desc}`}
                className="relative w-13 h-13 rounded-lg border bg-[#1c1324] flex flex-col items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                style={{ borderColor: isMax ? '#fde047' : fruit.auraColor }}
              >
                <FruitIconCanvas fruitId={fruit.id} size={22} />
                <span className="font-mono font-bold text-[10.5px] text-white leading-none mt-0.5">{boundFruitKey}·{sp.level}</span>
                {ready && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setModalTab('habilidades');
                    }}
                    className="absolute -top-1.5 -right-1.5 px-1.5 rounded bg-[#16a34a] text-white font-black text-[11px] leading-tight border border-white/70 shadow cursor-pointer"
                  >
                    +
                  </span>
                )}
                {cd > 0 && (
                  <div className="absolute inset-0 rounded-lg bg-black/78 flex items-center justify-center font-mono-num font-bold text-white text-sm">
                    {cd.toFixed(1)}
                  </div>
                )}
              </button>
            );
          })
        ) : (
          <div
            title="Visita a un Mercader o explora islas para obtener una Fruta del Diablo"
            className="w-24 h-13 rounded-lg border border-dashed border-white/20 bg-white/5 text-[10.5px] font-semibold leading-tight text-[#94a3b8] px-1.5 shrink-0 flex flex-col items-center justify-center text-center"
          >
            Sin Fruta<br />(NPC Tienda)
          </div>
        )}

        <div className="w-px h-9 bg-white/20 mx-0.5" />

        {/* Haki H/G & Awakening R */}
        <button
          type="button"
          onClick={() => engineRef.current?.activateArmadura()}
          className={`w-11 h-13 rounded-lg border text-[11px] font-bold leading-tight shrink-0 cursor-pointer transition ${
            hud.armaduraActive
              ? 'bg-[#6b21a8] border-[#f0abfc] text-white shadow-[0_0_12px_rgba(192,132,252,0.65)]'
              : 'bg-[#15283d] border-white/20 text-[#d8b4fe]'
          }`}
          title={
            player.hakiUnlocked
              ? `Haki de Armadura ${(['I', 'II', 'III', 'IV', 'V'][(hud.armaduraStage || 1) - 1])} (Nv.${hud.armaduraLevel || 1}) — Tecla H`
              : 'Haki de Armadura (H)'
          }
        >
          H<br />
          {player.hakiUnlocked ? `Arm ${(['I', 'II', 'III', 'IV', 'V'][(hud.armaduraStage || 1) - 1])}` : 'Arm'}
        </button>
        <button
          type="button"
          onClick={() => engineRef.current?.activateObservacion()}
          className={`w-11 h-13 rounded-lg border text-[11px] font-bold leading-tight shrink-0 cursor-pointer ${
            hud.observacionCharges > 0 ? 'bg-[#0369a1] border-[#38bdf8] text-white' : 'bg-[#15283d] border-white/20 text-[#7dd3fc]'
          }`}
          title="Haki de Observación (G)"
        >
          G<br />{hud.observacionCharges > 0 ? hud.observacionCharges : 'Obs'}
        </button>
        <button
          type="button"
          onClick={() => engineRef.current?.activateAwakening()}
          className={`w-11 h-13 rounded-lg border text-[11px] font-bold leading-tight shrink-0 cursor-pointer ${
            hud.awakenedTime > 0 ? 'bg-[#be185d] border-[#f472b6] text-white' : 'bg-[#15283d] border-white/20 text-[#f9a8d4]'
          }`}
          title="Despertar / Modo Furia (R)"
        >
          R<br />{hud.awakenedTime > 0 ? Math.ceil(hud.awakenedTime) : `${Math.floor(hud.fury)}%`}
        </button>

        {/* Ship E */}
        <button
          type="button"
          onClick={() => engineRef.current?.toggleShip()}
          className={`w-11 h-13 rounded-lg border text-[11px] font-bold flex flex-col items-center justify-center shrink-0 cursor-pointer ${
            hud.pilotingShip
              ? 'bg-[#0e7490] border-[#67e8f9] text-white'
              : hud.onShip
                ? 'bg-[#155e75] border-[#38bdf8]/70 text-[#bae6fd]'
                : 'bg-[#15283d] border-white/20 text-[#7dd3fc]'
          }`}
          title={
            hud.pilotingShip
              ? 'Soltar timón para pelear en cubierta (E)'
              : hud.onShip
                ? 'Tomar timón del barco (E)'
                : 'Zarpar en el Muelle (E)'
          }
        >
          <Anchor className="w-4 h-4" />E
        </button>

        {/* Quick Potions */}
        <button
          type="button"
          onClick={() => quickPotion('pocion_hp')}
          className="w-11 h-13 rounded-lg border border-[#ef4444]/50 bg-[#2a1215] text-[11px] font-bold leading-tight text-[#fecaca] shrink-0 cursor-pointer"
        >
          HP<br />{hpPotCount}
        </button>
        <button
          type="button"
          onClick={() => quickPotion('pocion_mp')}
          className="w-11 h-13 rounded-lg border border-[#3b82f6]/50 bg-[#10203a] text-[11px] font-bold leading-tight text-[#bfdbfe] shrink-0 cursor-pointer"
        >
          MP<br />{mpPotCount}
        </button>

        <div className="w-px h-9 bg-white/20 mx-0.5" />

        {/* Modal Shortcuts */}
        {[
          { id: 'inventario' as ModalTab, icon: <Backpack className="w-4 h-4" />, label: 'B', alert: false },
          { id: 'stats' as ModalTab, icon: <Shield className="w-4 h-4" />, label: 'C', alert: player.statPoints > 0 },
          {
            id: 'habilidades' as ModalTab,
            icon: <Swords className="w-4 h-4" />,
            label: 'Hab',
            alert: [
              ...cls.skills,
              ...(fruit ? fruit.skills : []),
            ].some((sk) => {
              const sp = getSkillProgress(player, sk.id);
              return sp.level < MAX_SKILL_LEVEL && sp.xp >= skillMasteryReq(sp.level);
            }),
          },
          { id: 'mascotas' as ModalTab, icon: <PawPrint className="w-4 h-4" />, label: 'Masc', alert: false },
          {
            id: 'grumete' as ModalTab,
            icon: <Sparkles className="w-4 h-4" />,
            label: 'Grum',
            alert: Boolean(player.disciple && (hud.disciple?.hungry || player.disciple.potential >= 400)),
          },
          { id: 'mapa' as ModalTab, icon: <MapIcon className="w-4 h-4" />, label: 'M', alert: false },
        ].map((btn) => (
          <button
            type="button"
            key={btn.id}
            onClick={() => {
              setActiveNpcRole(null);
              setModalTab(btn.id);
            }}
            className={`relative w-12 h-13 rounded-lg border flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 cursor-pointer ${
              modalTab === btn.id ? 'bg-[#d4a24c] text-[#091522] border-[#fbbf24]' : 'bg-[#15283d] border-white/20 text-[#f1f5f9] hover:border-[#d4a24c]'
            }`}
          >
            {btn.icon}
            {btn.label}
            {btn.alert && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 rounded bg-[#16a34a] text-white font-black text-[10.5px] leading-tight border border-white/70">
                +
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Interact NPC quick hint */}
      {hud.nearNpc && !modalTab && (
        <button
          type="button"
          onClick={() => handleInteractNpc(hud.nearNpc!)}
          className="fixed bottom-22 left-1/2 -translate-x-1/2 z-20 rounded-lg border-2 border-[#fbbf24] bg-[#0c1826]/95 px-4 py-2 text-sm font-bold text-[#fde68a] shadow-lg cursor-pointer"
        >
          [E] Hablar con {hud.nearNpc.name} ({hud.nearNpc.title})
        </button>
      )}

      {/* Modals */}
      {modalTab && (
        <RpgModals
          tab={modalTab}
          activeNpcRole={activeNpcRole}
          onChangeTab={(nextTab) => {
            const npcTabAllowed =
              (nextTab === 'misiones' && (activeNpcRole === 'misiones' || activeNpcRole === 'tablon')) ||
              (nextTab === 'herrero' && activeNpcRole === 'herrero') ||
              (nextTab === 'tienda' && activeNpcRole === 'tienda') ||
              (nextTab === 'astillero' && activeNpcRole === 'astillero') ||
              (nextTab === 'despertar' && activeNpcRole === 'vegapunk') ||
              (nextTab === 'raid' && activeNpcRole === 'raid');
            const isNpcTab =
              nextTab === 'misiones' ||
              nextTab === 'herrero' ||
              nextTab === 'tienda' ||
              nextTab === 'astillero' ||
              nextTab === 'despertar' ||
              nextTab === 'raid';
            if (isNpcTab && !npcTabAllowed) {
              engineRef.current?.showBanner('Debes acercarte e interactuar [E] con el NPC correspondiente.', 3.0);
              return;
            }
            setModalTab(nextTab);
          }}
          onClose={() => {
            setModalTab(null);
            setActiveNpcRole(null);
          }}
          player={player}
          playerX={hud.x}
          seaKingActive={hud.seaKingActive}
          seaKingTimerSec={hud.seaKingTimerSec}
          seaKingZoneId={hud.seaKingZoneId}
          seaKingZoneName={hud.seaKingZoneName}
          wildFruitActive={hud.wildFruitActive}
          wildFruitZoneName={hud.wildFruitZoneName ?? undefined}
          wildFruitTimerSec={hud.wildFruitTimerSec}
          onSpendStat={spendStat}
          onUpgradeSkill={upgradeSkill}
          onEquip={equipItem}
          onUse={useItem}
          onSell={sellItem}
          onUpgrade={upgradeEquip}
          onBuy={buyItem}
          onClaimQuest={claimQuest}
          onSelectQuest={selectQuest}
          onClaimDaily={claimDaily}
          onNewDaily={newDaily}
          onBuyShip={buyShip}
          onToggleShip={() => engineRef.current?.toggleShip()}
          onBuyPet={buyPet}
          onSelectPet={(id) => setPlayer((p) => (p ? { ...p, activePet: id } : p))}
          onUnlockHaki={unlockHaki}
          onAwakenFruit={awakenCurrentFruit}
          onSetDiscipleMode={setDiscipleMode}
          onUpgradeDiscipleStat={upgradeDiscipleStat}
          onFeedDisciple={feedDisciple}
          onEquipToDisciple={equipToDisciple}
          onUnequipFromDisciple={unequipFromDisciple}
          onActivateDuoFusion={activateDuoFusion}
          onToggleDiscipleAutoStat={toggleDiscipleAutoStat}
          onFeedFruitToDisciple={feedFruitToDisciple}
          discipleHud={hud.disciple ?? null}
          onEnterRaid={handleEnterRaid}
          onCraftMythic={handleCraftMythic}
          onCraftSacred={handleCraftSacred}
          cloudAccount={cloudAccount}
          cloudSaveStatus={cloudSaveStatus}
          onSaveCloudNow={() => {
            void handleSaveCloudNow();
          }}
          onLogoutAccount={() => {
            void handleLogoutAccount();
          }}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onBackMenu={() => {
            setModalTab(null);
            setPlayer(null);
          }}
        />
      )}

      {/* Disciple Devil Fruit Replacement Confirmation Modal */}
      {pendingDiscipleFruit && pendingDiscipleFruit.fruitId && player.disciple && (() => {
        const curFruit = player.disciple.devilFruit ? DEVIL_FRUITS[player.disciple.devilFruit] : null;
        const newFruit = DEVIL_FRUITS[pendingDiscipleFruit.fruitId];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div
              className="w-full max-w-md rounded-2xl naval-card border-2 p-5 space-y-4 shadow-2xl"
              style={{ borderColor: newFruit.auraColor }}
            >
              <div className="flex items-center gap-3">
                <FruitIconCanvas fruitId={newFruit.id} size={44} />
                <div>
                  <div className="text-[11px] font-black uppercase tracking-wider" style={{ color: newFruit.auraColor }}>
                    Reemplazar Fruta del Grumete
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">
                    ¿Dar {newFruit.name} a {player.disciple.name}?
                  </h3>
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#081320] p-3 text-xs text-[#cbd5e1] space-y-1.5">
                {curFruit && (
                  <p>
                    Actualmente tiene <strong style={{ color: curFruit.auraColor }}>{curFruit.name}</strong>. Será reemplazada por{' '}
                    <strong style={{ color: newFruit.auraColor }}>{newFruit.name}</strong>.
                  </p>
                )}
                <p className="text-[#94a3b8]">La fruta del inventario se consumirá al confirmar.</p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDiscipleFruit(null)}
                  className="px-4 py-2 rounded-lg border border-white/20 bg-white/5 text-xs font-bold text-white cursor-pointer hover:bg-white/10"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => feedFruitToDisciple(pendingDiscipleFruit, true)}
                  className="px-4 py-2 rounded-lg text-xs font-black text-[#091522] cursor-pointer hover:brightness-110"
                  style={{ backgroundColor: newFruit.auraColor }}
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Legendary Disciple Replacement Confirmation Modal */}
      {pendingLegendContract && player.disciple && (() => {
        const targetMeta = DISCIPLE_TIER_META[pendingLegendContract.tier];
        const curMeta = DISCIPLE_TIER_META[player.disciple.tier || 'NORMAL'];
        const equippedCount = Object.values(player.disciple.equipment || {}).filter(Boolean).length;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div
              className="w-full max-w-md rounded-2xl naval-card border-2 p-5 space-y-4 shadow-2xl"
              style={{ borderColor: targetMeta.borderColor }}
            >
              <div className="space-y-1">
                <div className="text-xs font-black uppercase tracking-wider" style={{ color: targetMeta.badgeText }}>
                  Reemplazo de Grumete Legendario
                </div>
                <h3 className="font-display text-lg font-bold text-[#fbbf24]">
                  ¿Reemplazar a {player.disciple.name}?
                </h3>
              </div>
              <div className="rounded-lg border border-white/15 bg-[#07111d] p-3 text-xs space-y-2 text-[#cbd5e1]">
                <div>
                  <span className="text-[#94a3b8]">Actual:</span>{' '}
                  <strong className="text-white">{player.disciple.name}</strong> ({curMeta.label} · Poder{' '}
                  {formatPowerCompact(player.disciple.power)})
                </div>
                <div>
                  <span className="text-[#94a3b8]">Nuevo:</span>{' '}
                  <strong style={{ color: targetMeta.borderColor }}>{targetMeta.title}</strong>
                </div>
                <p className="text-[#86efac] font-semibold">
                  {equippedCount > 0
                    ? `Las ${equippedCount} piezas de equipo de tu grumete actual volverán automáticamente a tu mochila.`
                    : 'El nuevo grumete comenzará con Poder 2,000, Potencial 0 y +25% de EXP en todas las fuentes.'}
                </p>
                <p className="text-[#fca5a5] text-[11px]">
                  El grumete anterior será despedido y el contrato se consumirá al confirmar.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingLegendContract(null)}
                  className="px-4 py-2 rounded-lg border border-white/20 bg-white/5 text-[#e2e8f0] text-xs font-bold cursor-pointer hover:bg-white/10"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={confirmReplaceDisciple}
                  className="px-4 py-2 rounded-lg text-[#091522] text-xs font-black cursor-pointer hover:brightness-110"
                  style={{ backgroundColor: targetMeta.borderColor }}
                >
                  Confirmar Reemplazo
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Incoming MMO Invite Banner (Party / Duel / Trade) */}
      {pendingInvite && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 naval-card border-2 border-[#38bdf8] px-4 py-2.5 flex items-center gap-3 shadow-2xl">
          <div className="text-xs text-white">
            <strong className="text-[#fde047]">{pendingInvite.fromName}</strong>{' '}
            {pendingInvite.kind === 'party'
              ? 'te invitó a su grupo'
              : pendingInvite.kind === 'duel'
                ? 'te retó a un duelo'
                : 'quiere comerciar contigo'}
            {pendingInvite.fromLevel ? ` (Nv.${pendingInvite.fromLevel})` : ''}.
          </div>
          <button
            type="button"
            onClick={() => {
              if (pendingInvite.kind === 'party') onlineRef.current?.respondParty(pendingInvite.fromId, true);
              if (pendingInvite.kind === 'duel') onlineRef.current?.respondDuel(pendingInvite.fromId, true);
              if (pendingInvite.kind === 'trade') onlineRef.current?.respondTrade(pendingInvite.fromId, true);
              setPendingInvite(null);
            }}
            className="px-2.5 py-1 rounded bg-[#16a34a] text-white text-xs font-bold cursor-pointer"
          >
            Aceptar
          </button>
          <button
            type="button"
            onClick={() => {
              if (pendingInvite.kind === 'party') onlineRef.current?.respondParty(pendingInvite.fromId, false);
              if (pendingInvite.kind === 'duel') onlineRef.current?.respondDuel(pendingInvite.fromId, false);
              if (pendingInvite.kind === 'trade') onlineRef.current?.respondTrade(pendingInvite.fromId, false);
              setPendingInvite(null);
            }}
            className="px-2.5 py-1 rounded bg-[#7f1d1d] text-white text-xs font-bold cursor-pointer"
          >
            Rechazar
          </button>
        </div>
      )}

      {/* Active PvP Duel HUD Bar */}
      {activeDuel && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[92vw] max-w-md rounded-xl border-2 border-[#ef4444]/85 bg-[#120b10]/92 px-3.5 py-2 shadow-2xl">
          <div className="flex items-center justify-between text-xs font-bold mb-1.5 gap-2">
            <span className="text-[#4ade80] truncate">
              {player.name} · {Math.round(player.hp)}/{Math.round(hud.maxHp || player.hp)}
            </span>
            <span className="text-[#fde047] font-black shrink-0">⚔ DUELO ⚔</span>
            <span className="text-[#f87171] truncate text-right">
              {activeDuel.opponentName} · {Math.round(activeDuel.opponentHp)}/{Math.round(activeDuel.opponentMaxHp)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 items-center">
            <div className="h-2.5 rounded bg-black/75 overflow-hidden border border-white/10">
              <div
                className="h-full bg-[#22c55e] transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (player.hp / Math.max(1, hud.maxHp || player.hp)) * 100))}%` }}
              />
            </div>
            <div className="h-2.5 rounded bg-black/75 overflow-hidden border border-white/10">
              <div
                className="h-full bg-[#ef4444] transition-all duration-100 ml-auto"
                style={{ width: `${Math.max(0, Math.min(100, (activeDuel.opponentHp / Math.max(1, activeDuel.opponentMaxHp)) * 100))}%` }}
              />
            </div>
          </div>
          <div className="flex justify-center mt-1.5">
            <button
              type="button"
              onClick={() => onlineRef.current?.duelEnd()}
              className="px-2.5 py-0.5 rounded bg-[#7f1d1d]/90 hover:bg-[#991b1b] text-white text-[10.5px] font-bold cursor-pointer"
            >
              Rendirse
            </button>
          </div>
        </div>
      )}

      {/* Working 2-Player Secure Trade Modal */}
      {activeTrade && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3">
          <div className="naval-card w-full max-w-2xl border-2 border-[#f59e0b]/80 p-4 space-y-3 text-white shadow-2xl max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div>
                <div className="font-display text-base font-bold text-[#fde047]">
                  Intercambio con {activeTrade.partnerName}
                </div>
                <div className="text-[11px] text-[#94a3b8]">
                  Bloquea tu oferta y luego confirma. Si alguien modifica su oferta, se desbloquea la confirmación.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onlineRef.current?.cancelTrade(activeTrade.tradeId)}
                className="px-2.5 py-1 rounded bg-[#7f1d1d] hover:bg-[#991b1b] text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 overflow-y-auto hud-scroll">
              {/* My Offer */}
              <div className={`rounded-lg border p-3 space-y-2 ${activeTrade.myOffer.locked ? 'border-[#4ade80]/70 bg-[#071f14]/60' : 'border-white/15 bg-[#0a1420]'}`}>
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-[#4ade80]">Tu oferta</span>
                  {activeTrade.myOffer.confirmed && <span className="text-[#fde047]">CONFIRMADO ✓</span>}
                  {!activeTrade.myOffer.confirmed && activeTrade.myOffer.locked && <span className="text-[#4ade80]">BLOQUEADA</span>}
                </div>
                <label className="block text-[11px] text-[#cbd5e1]">
                  Berries (disponible: ฿{player.berries.toLocaleString('es-ES')})
                  <input
                    type="number"
                    min={0}
                    max={player.berries}
                    disabled={activeTrade.myOffer.locked}
                    value={activeTrade.myOffer.berries}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(player.berries, Math.round(Number(e.target.value) || 0)));
                      onlineRef.current?.updateTrade(activeTrade.tradeId, {
                        ...activeTrade.myOffer,
                        berries: val,
                        locked: false,
                        confirmed: false,
                      });
                    }}
                    className="mt-1 w-full rounded border border-white/15 bg-[#060d16] px-2 py-1 text-xs text-[#fde047] font-mono-num"
                  />
                </label>
                <div className="text-[11px] text-[#94a3b8]">Objetos ofrecidos ({activeTrade.myOffer.items.length}/6):</div>
                <div className="flex flex-wrap gap-1 min-h-[28px]">
                  {activeTrade.myOffer.items.map((it) => (
                    <button
                      key={it.uid}
                      type="button"
                      disabled={activeTrade.myOffer.locked}
                      onClick={() => {
                        onlineRef.current?.updateTrade(activeTrade.tradeId, {
                          ...activeTrade.myOffer,
                          items: activeTrade.myOffer.items.filter((x) => x.uid !== it.uid),
                          locked: false,
                          confirmed: false,
                        });
                      }}
                      className="px-2 py-0.5 rounded bg-[#1e293b] border border-[#f59e0b]/50 text-[10.5px] text-white cursor-pointer"
                      title="Quitar de la oferta"
                    >
                      {it.name} {it.qty > 1 ? `x${it.qty}` : ''} ✕
                    </button>
                  ))}
                </div>
                <div className="pt-1 border-t border-white/10">
                  <div className="text-[10.5px] text-[#94a3b8] mb-1">Añadir desde tu mochila:</div>
                  <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1 hud-scroll">
                    {player.inventory
                      .filter((it) => !activeTrade.myOffer.items.some((x) => x.uid === it.uid))
                      .slice(0, 24)
                      .map((it) => (
                        <button
                          key={it.uid}
                          type="button"
                          disabled={activeTrade.myOffer.locked || activeTrade.myOffer.items.length >= 6}
                          onClick={() => {
                            onlineRef.current?.updateTrade(activeTrade.tradeId, {
                              ...activeTrade.myOffer,
                              items: [...activeTrade.myOffer.items, it].slice(0, 6),
                              locked: false,
                              confirmed: false,
                            });
                          }}
                          className="px-2 py-0.5 rounded bg-[#0f172a] hover:bg-[#1e293b] border border-white/15 text-[10.5px] text-[#cbd5e1] cursor-pointer disabled:opacity-40"
                        >
                          + {it.name} {it.qty > 1 ? `x${it.qty}` : ''}
                        </button>
                      ))}
                  </div>
                </div>
              </div>

              {/* Partner Offer */}
              <div className={`rounded-lg border p-3 space-y-2 ${activeTrade.partnerOffer.locked ? 'border-[#38bdf8]/70 bg-[#081c2c]/60' : 'border-white/15 bg-[#0a1420]'}`}>
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-[#38bdf8]">Oferta de {activeTrade.partnerName}</span>
                  {activeTrade.partnerOffer.confirmed && <span className="text-[#fde047]">CONFIRMADO ✓</span>}
                  {!activeTrade.partnerOffer.confirmed && activeTrade.partnerOffer.locked && <span className="text-[#38bdf8]">BLOQUEADA</span>}
                </div>
                <div className="text-sm font-mono-num font-bold text-[#fde047]">
                  ฿ {Number(activeTrade.partnerOffer.berries || 0).toLocaleString('es-ES')} Berries
                </div>
                <div className="text-[11px] text-[#94a3b8]">Objetos ({activeTrade.partnerOffer.items.length}/6):</div>
                <div className="flex flex-wrap gap-1 min-h-[28px]">
                  {activeTrade.partnerOffer.items.length === 0 ? (
                    <span className="text-[11px] text-[#64748b]">Sin objetos aún.</span>
                  ) : (
                    activeTrade.partnerOffer.items.map((it) => (
                      <span
                        key={it.uid}
                        className="px-2 py-0.5 rounded bg-[#1e293b] border border-[#38bdf8]/50 text-[10.5px] text-white"
                      >
                        {it.name} {it.qty > 1 ? `x${it.qty}` : ''}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  onlineRef.current?.updateTrade(activeTrade.tradeId, {
                    ...activeTrade.myOffer,
                    locked: !activeTrade.myOffer.locked,
                    confirmed: false,
                  });
                }}
                className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                  activeTrade.myOffer.locked ? 'bg-[#334155] text-white' : 'bg-[#0284c7] text-white'
                }`}
              >
                {activeTrade.myOffer.locked ? 'Desbloquear' : 'Bloquear oferta'}
              </button>
              <button
                type="button"
                disabled={!activeTrade.myOffer.locked || !activeTrade.partnerOffer.locked || activeTrade.myOffer.confirmed}
                onClick={() => {
                  onlineRef.current?.updateTrade(activeTrade.tradeId, {
                    ...activeTrade.myOffer,
                    confirmed: true,
                  });
                }}
                className="px-4 py-1.5 rounded bg-[#16a34a] text-white text-xs font-black cursor-pointer disabled:opacity-40"
              >
                {activeTrade.myOffer.confirmed ? 'Esperando rival...' : 'Confirmar intercambio'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Online MMO Panel (Events, Chat, Players, Party, Crew) */}
      <OnlinePanel
        open={onlineOpen}
        initialTab={onlineTab}
        onClose={() => setOnlineOpen(false)}
        connected={wsConnected}
        onReconnect={() => {
          setOnlineConnecting(true);
          onlineRef.current?.forceReconnect();
        }}
        myId={playerClientId}
        player={player}
        currentZoneId={hud.zoneId}
        remotePlayers={remotePlayers}
        worldEvents={worldEvents}
        nextWorldBoss={nextWorldBoss}
        krakenActive={hud.krakenActive}
        krakenTimerSec={hud.krakenTimerSec}
        krakenZoneName={hud.krakenZoneName}
        gameClock={gameClock}
        chatMessages={chatMessages}
        party={party}
        crews={crews}
        myCrew={myCrew}
        onSendChat={(channel: ChatChannel, text: string) =>
          onlineRef.current?.sendChat(channel, text, hud.zoneId)
        }
        onSendEmote={(em) => {
          engineRef.current?.setLocalEmote(em);
          onlineRef.current?.sendEmote(em);
        }}
        onInviteParty={(id) => onlineRef.current?.inviteParty(id)}
        onLeaveParty={() => onlineRef.current?.leaveParty()}
        onRequestDuel={(id) => onlineRef.current?.requestDuel(id)}
        onRequestTrade={(id) => onlineRef.current?.requestTrade(id)}
        onCreateCrew={(name, motto) =>
          onlineRef.current?.createCrew(name, motto, { bg: '#0f172a', symbol: 'calavera', border: '#eab308' })
        }
        onJoinCrew={(crewId) => onlineRef.current?.joinCrew(crewId)}
        onLeaveCrew={() => onlineRef.current?.leaveCrew()}
        onCrewChat={(text) => onlineRef.current?.crewChat(text)}
      />

      {/* Settings Modal (Keybinds, Audio, Visual & Gameplay Options) */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onChange={setSettings}
      />

      {/* Verified Administrator Panel */}
      {cloudAccount?.isAdmin && (
        <AdminPanel
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          player={player}
          adminName={cloudAccount.displayName}
          onUnlockAll={() => {
            setPlayer((prev) => {
              if (!prev) return prev;
              const unlocked = applyAdminMaxUnlock(prev);
              void saveCloudProgress(cloudAccount.uid, unlocked).catch(() => undefined);
              return unlocked;
            });
            retroAudio.levelUp();
            engineRef.current?.showBanner(
              `¡TODO desbloqueado! Nv.${MAX_PLAYER_LEVEL}, Haki V, 11 Frutas, Set Sagrado +15 y materiales x99.`,
              4.2,
            );
          }}
          onSetClass={(classId) => {
            setPlayer((prev) => {
              if (!prev) return prev;
              const weaponId = SACRED_WEAPON_BY_CLASS[classId];
              const next: PlayerData = {
                ...prev,
                classId,
                equipment: {
                  ...prev.equipment,
                  arma: weaponId ? makeItem(weaponId, 1, 15) : prev.equipment.arma,
                },
              };
              const d = computeDerived(next);
              next.hp = d.maxHp;
              next.mp = d.maxMp;
              return next;
            });
            engineRef.current?.showBanner(`Clase cambiada a ${CLASSES[classId].name} (+ Arma Sagrada +15).`, 2.6);
          }}
          onSetFruit={(fruitId) => {
            setPlayer((prev) => {
              if (!prev) return prev;
              const allFruits = Object.keys(DEVIL_FRUITS) as (keyof typeof DEVIL_FRUITS)[];
              const next: PlayerData = {
                ...prev,
                devilFruit: fruitId,
                awakenedFruits: allFruits,
              };
              const d = computeDerived(next);
              next.hp = Math.min(d.maxHp, Math.max(next.hp, d.maxHp));
              next.mp = Math.min(d.maxMp, Math.max(next.mp, d.maxMp));
              return next;
            });
            engineRef.current?.showBanner(
              fruitId ? `Fruta equipada y despertada: ${DEVIL_FRUITS[fruitId].name}.` : 'Fruta del Diablo retirada.',
              2.6,
            );
          }}
          onAddResources={(opts) => {
            setPlayer((prev) => {
              if (!prev) return prev;
              const next: PlayerData = { ...prev };
              if (opts.berries) next.berries += opts.berries;
              if (opts.rubies) next.rubies += opts.rubies;
              if (opts.statPoints) next.statPoints += opts.statPoints;
              if (opts.unlockHaki) next.hakiUnlocked = true;
              if (opts.maxLevel) {
                const gained = Math.max(0, MAX_PLAYER_LEVEL - next.level);
                next.level = MAX_PLAYER_LEVEL;
                next.exp = 0;
                next.statPoints += gained * 5;
                next.expNext = expForLevel(next.level);
              } else if (opts.levels) {
                const target = Math.min(MAX_PLAYER_LEVEL, next.level + opts.levels);
                const gained = Math.max(0, target - next.level);
                next.level = target;
                next.statPoints += gained * 5;
                next.expNext = expForLevel(next.level);
              }
              if (opts.heal || opts.levels || opts.maxLevel) {
                const d = computeDerived(next);
                next.hp = d.maxHp;
                next.mp = d.maxMp;
              }
              return next;
            });
            engineRef.current?.showBanner('Acción de administrador aplicada.', 2.2);
          }}
          onGiveItem={(templateId, qty) => {
            if (!ITEM_TEMPLATES[templateId]) return;
            handleGainReward({ item: makeItem(templateId, qty) });
            engineRef.current?.showBanner(`Entregado: ${ITEM_TEMPLATES[templateId].name} x${qty}`, 2.6);
          }}
          onGiveKrakenMaterials={() => {
            for (const matId of KRAKEN_MATERIAL_IDS) {
              if (ITEM_TEMPLATES[matId]) handleGainReward({ item: makeItem(matId, 10) });
            }
            engineRef.current?.showBanner('Entregados los 8 materiales del Kraken x10.', 3.2);
          }}
          onGiveRaidMaterials={() => {
            for (const matId of ['esencia_llamas', 'nucleo_guerra', 'fragmento_mitico']) {
              if (ITEM_TEMPLATES[matId]) handleGainReward({ item: makeItem(matId, 20) });
            }
            engineRef.current?.showBanner('Entregados materiales de Raid Mítico x20.', 3.2);
          }}
          onTeleport={(zoneId) => {
            engineRef.current?.teleportToZone(zoneId);
            engineRef.current?.showBanner(`Teletransportado a ${ZONE_MAP[zoneId]?.name || zoneId}.`, 2.6);
          }}
          onSpawnKraken={() => engineRef.current?.spawnKrakenNow()}
          onSpawnSeaKing={() => engineRef.current?.spawnSeaKingNow()}
          onSpawnWildFruit={() => engineRef.current?.spawnWildFruitNow()}
        />
      )}

      {/* Online-Only Connection Guard (shown only after repeated sync failures while auto-retrying) */}
      {!wsConnected && !onlineConnecting && (
        <div className="fixed inset-0 z-[60] bg-[#060d16]/80 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl naval-card border-2 border-[#38bdf8]/75 p-5 text-center space-y-3 shadow-2xl">
            <div className="font-display text-lg font-bold text-[#fef3c7]">
              Reconectando al Servidor Online
            </div>
            <p className="text-xs text-[#cbd5e1] leading-relaxed">
              Gran Línea 2D es un juego <strong>100% Online</strong>. Estamos restableciendo tu conexión con el mundo automáticamente...
            </p>
            <button
              type="button"
              onClick={() => {
                setOnlineConnecting(true);
                onlineRef.current?.forceReconnect();
              }}
              className="px-4 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-bold cursor-pointer"
            >
              Reintentar ahora
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
