import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Backpack,
  Crown,
  Gamepad2,
  Hammer,
  Map as MapIcon,
  PawPrint,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MainMenu } from './components/rpg/MainMenu';
import { OnlinePanel, OnlineTab } from './components/rpg/OnlinePanel';
import { FruitIconCanvas, RpgModals } from './components/rpg/RpgModals';
import { SettingsModal } from './components/rpg/SettingsModal';
import { TouchControls } from './components/rpg/TouchControls';
import { retroAudio } from './rpg/audio';
import {
  ALLY_TEMPLATES,
  AWAKENINGS,
  AWAKENING_REQ_BERRIES,
  AWAKENING_REQ_LEVEL,
  CLASSES,
  DEVIL_FRUITS,
  INV_MAX,
  ITEM_TEMPLATES,
  MAX_PLAYER_LEVEL,
  MAX_SKILL_LEVEL,
  PETS,
  QUESTS,
  SAVE_KEY_2D,
  SHIP_TIERS,
  SKILL_REQ_LEVELS,
  ZONES,
  ZONE_MAP,
  computeDerived,
  computePower,
  expForLevel,
  generateDailyQuest,
  getBountyRank,
  getSafeZoneFor,
  getSkillProgress,
  makeItem,
  rollBalancedBossGearDrop,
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
  AllyRole,
  BaseStats,
  ChatChannel,
  ChatMessage,
  CrewFull,
  CrewSummary,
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

function loadSaved(): PlayerData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY_2D);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerData;
    if (!parsed?.name || !parsed?.classId || !parsed?.stats) return null;
    if (parsed.activeQuestId && LEGACY_QUEST_MAP[parsed.activeQuestId]) {
      parsed.activeQuestId = LEGACY_QUEST_MAP[parsed.activeQuestId];
    }
    if (parsed.activeQuestId && !QUESTS.some((q) => q.id === parsed.activeQuestId)) {
      parsed.activeQuestId = QUESTS[0].id;
    }
    const savedZone = ZONE_MAP[parsed.zoneId] || ZONES[0];
    parsed.zoneId = savedZone.id;
    if (!parsed.lastSafeZoneId || !ZONE_MAP[parsed.lastSafeZoneId]?.isSafeZone) {
      parsed.lastSafeZoneId = getSafeZoneFor(savedZone.id);
    }
    if (typeof parsed.x !== 'number' || parsed.x < savedZone.startX + 48 || parsed.x > savedZone.endX - 48) {
      parsed.x = Math.round((savedZone.startX + savedZone.endX) / 2);
      parsed.y = savedZone.groundY;
    }
    return parsed;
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
    newItem.kind === 'piedra_despertar';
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
  const [savedPlayer, setSavedPlayer] = useState<PlayerData | null>(() => loadSaved());
  const [player, setPlayer] = useState<PlayerData | null>(null);
  const [hud, setHud] = useState<HudState>(DEFAULT_HUD);
  const [modalTab, setModalTab] = useState<ModalTab | null>(null);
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
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [worldEvents, setWorldEvents] = useState<WorldEventState[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [party, setParty] = useState<PartyState | null>(null);
  const [crews, setCrews] = useState<CrewSummary[]>([]);
  const [myCrew, setMyCrew] = useState<CrewFull | null>(null);
  const [pendingInvite, setPendingInvite] = useState<
    | { kind: 'party' | 'duel' | 'trade'; fromId: string; fromName: string; fromLevel?: number }
    | null
  >(null);
  const [playerClientId] = useState(() => {
    try {
      const existing = localStorage.getItem('gran_linea_client_id');
      if (existing) return existing;
      const gen = `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      localStorage.setItem('gran_linea_client_id', gen);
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

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GranLineaEngine | null>(null);
  const onlineRef = useRef<OnlineClient | null>(null);
  const playerRef = useRef<PlayerData | null>(null);
  playerRef.current = player;

  // Persist player progress automatically in localStorage
  useEffect(() => {
    if (!player) return;
    try {
      const toSave: PlayerData = {
        ...player,
        zoneId: hud.zoneId,
        x: hud.x,
        y: hud.y,
      };
      localStorage.setItem(SAVE_KEY_2D, JSON.stringify(toSave));
      setSavedPlayer(toSave);
    } catch {
      // Ignore quota errors
    }
    engineRef.current?.setPlayer(player);
  }, [player, hud.zoneId, hud.x, hud.y]);

  useEffect(() => {
    engineRef.current?.setModalOpen(modalTab !== null || onlineOpen || settingsOpen);
  }, [modalTab, onlineOpen, settingsOpen]);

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
    }) => {
      setPlayer((prev) => {
        if (!prev) return prev;
        let next: PlayerData = { ...prev };
        if (r.berries) next.berries += r.berries;
        if (r.rubies) next.rubies += r.rubies;
        if (r.bounty) next.bounty += r.bounty;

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

        // Chest tracking + Quest progress
        if (r.chestId && !next.chestsOpened.includes(r.chestId)) {
          next.chestsOpened = [...next.chestsOpened, r.chestId];
        }

        if (next.activeQuestId) {
          const qDef = QUESTS.find((q) => q.id === next.activeQuestId);
          const qState = next.questStates[next.activeQuestId] || {
            id: next.activeQuestId,
            progress: 0,
            done: false,
            claimed: false,
          };
          if (qDef && !qState.done) {
            const matchKill =
              (qDef.type === 'matar' || qDef.type === 'jefe') &&
              r.enemyKilledId === qDef.targetId;
            const matchChest = qDef.type === 'cofres' && Boolean(r.chestId);
            if (matchKill || matchChest) {
              const p = Math.min(qDef.required, qState.progress + 1);
              next.questStates = {
                ...next.questStates,
                [qDef.id]: { ...qState, progress: p, done: p >= qDef.required },
              };
              if (p >= qDef.required) {
                engineRef.current?.showBanner(`¡Misión lista para entregar: ${qDef.title}!`, 3.5);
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
    if (npc.role === 'misiones' || npc.role === 'tablon') setModalTab('misiones');
    else if (npc.role === 'herrero') setModalTab('herrero');
    else if (npc.role === 'tienda') setModalTab('tienda');
    else if (npc.role === 'astillero') setModalTab('astillero');
    else if (npc.role === 'ray') setModalTab('stats');
    else if (npc.role === 'vegapunk') setModalTab('despertar');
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

  // Mount & dispose the 2D HTML5 Canvas engine when entering/exiting gameplay
  const isPlaying = player !== null;
  useEffect(() => {
    if (!isPlaying || !canvasRef.current || !playerRef.current) return;
    const engine = new GranLineaEngine(canvasRef.current, playerRef.current, {
      onHud: setHud,
      onGainReward: handleGainReward,
      onGainSkillMastery: handleGainSkillMastery,
      onDropHistory: handleDropHistory,
      onHpMpWillFury: handleHpMpWillFury,
      onInteractNpc: handleInteractNpc,
      onOpenModal: handleOpenModal,
      onPlayerDied: handlePlayerDied,
      onZoneChanged: handleZoneChanged,
      onZoneTransition: setZoneFade,
      onSyncState: (s) => {
        onlineRef.current?.sendState(s);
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
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [isPlaying, handleGainReward, handleGainSkillMastery, handleDropHistory, handleHpMpWillFury, handleInteractNpc, handleOpenModal, handlePlayerDied, handleZoneChanged]);

  // Connect real WebSocket multiplayer & server-authoritative combat-zone events
  useEffect(() => {
    if (!isPlaying || !playerRef.current) return;
    const p = playerRef.current;
    const eqSummary: Partial<Record<EquipSlot, RemoteEquipVisual>> = {};
    (['arma', 'sombrero', 'abrigo', 'pantalon', 'botas', 'amuleto'] as EquipSlot[]).forEach((slot) => {
      const it = p.equipment[slot];
      if (it) eqSummary[slot] = { slot, color: it.color, shape: it.shape, rarity: it.rarity, upgradeLevel: it.upgradeLevel };
    });

    const client = new OnlineClient({
      onConnection: setWsConnected,
      onWorldInit: (data) => {
        setRemotePlayers(data.players);
        setCrews(data.crews);
        setMyCrew(data.myCrew);
        setWorldEvents(data.events);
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
      onPlayerLeft: (id) => {
        setRemotePlayers((prev) => prev.filter((x) => x.id !== id));
      },
      onPlayerEmote: (id, emote) => {
        setRemotePlayers((prev) =>
          prev.map((x) => (x.id === id ? { ...x, emote, emoteUntil: Date.now() + 2800 } : x))
        );
      },
      onChatMsg: (msg) => {
        setChatMessages((prev) => [...prev.slice(-80), msg]);
      },
      onPartySync: setParty,
      onPartyInvite: (data) => setPendingInvite({ kind: 'party', ...data }),
      onEventsUpdate: setWorldEvents,
      onEventCompleted: (data) => {
        if (data.wonReward) {
          const dropId = rollBalancedBossGearDrop(playerRef.current?.level || 20, data.kind === 'world_boss');
          handleGainReward({
            berries: data.rewardBerries,
            rubies: data.rewardRubies,
            exp: data.rewardExp,
            bounty: data.kind === 'world_boss' ? 8500 : 3500,
            itemTemplateId: dropId,
          });
          engineRef.current?.showBanner(
            `¡${data.title} derrotado! +฿${data.rewardBerries.toLocaleString('es-ES')}, ${data.rewardRubies} Rubíes y equipo aleatorio.`,
            5
          );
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
        engineRef.current?.showBanner(`¡Duelo iniciado contra ${data.opponentName}!`, 3.5);
      },
      onDuelDamage: (data) => {
        engineRef.current?.showBanner(`${data.fromName} te golpeó por ${data.amount} en duelo.`, 2.0);
      },
      onDuelEnded: (data) => {
        engineRef.current?.showBanner(data.won ? `¡Ganaste el duelo!` : `Duelo finalizado. Ganador: ${data.winnerName}.`, 3.5);
      },
      onTradeInvite: (data) => setPendingInvite({ kind: 'trade', ...data }),
      onTradeOpen: (data) => {
        engineRef.current?.showBanner(`Intercambio abierto con ${data.partnerName}.`, 3);
      },
      onTradeSync: () => {},
      onTradeComplete: () => {
        engineRef.current?.showBanner('¡Intercambio completado!', 3.2);
      },
      onTradeCancelled: () => {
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

    return () => {
      client.disconnect();
      onlineRef.current = null;
    };
  }, [isPlaying, playerClientId, handleGainReward]);

  // Keep engine synced with latest online players & combat-zone world events
  useEffect(() => {
    engineRef.current?.setRemotePlayers(remotePlayers);
  }, [remotePlayers]);

  useEffect(() => {
    engineRef.current?.setWorldEvents(worldEvents);
  }, [worldEvents]);

  const handleStartNew = (p: PlayerData) => {
    retroAudio.unlock();
    setPlayer(p);
    setModalTab(null);
  };

  const handleContinue = () => {
    if (!savedPlayer) return;
    retroAudio.unlock();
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
      localStorage.setItem(SAVE_KEY_2D, JSON.stringify(parsed));
      setSavedPlayer(parsed);
      setPlayer(parsed);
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

  const useItem = (it: ItemInstance) => {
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

  const sellItem = (it: ItemInstance) => {
    setPlayer((prev) => {
      if (!prev) return prev;
      const inv = prev.inventory.filter((x) => x.uid !== it.uid);
      retroAudio.coin();
      return { ...prev, inventory: inv, berries: prev.berries + Math.max(10, Math.round(it.price * 0.45 * it.qty)) };
    });
  };

  const equipToAlly = (allyId: string, it: ItemInstance) => {
    setPlayer((prev) => {
      if (!prev || it.slot !== 'arma') return prev;
      const ally = prev.allies.find((a) => a.id === allyId);
      if (!ally) return prev;
      const expectedClass = ally.role === 'espadachin' ? 'espadachin' : 'tirador';
      if (it.classReq && it.classReq !== expectedClass) {
        engineRef.current?.showBanner(
          `${ally.name} solo puede equipar armas de ${CLASSES[expectedClass].name}.`,
          3.0,
        );
        return prev;
      }
      let inv = prev.inventory.filter((x) => x.uid !== it.uid);
      if (ally.equippedWeapon) inv = addItemToInventory(inv, ally.equippedWeapon);
      return {
        ...prev,
        inventory: inv,
        allies: prev.allies.map((a) => (a.id === allyId ? { ...a, equippedWeapon: it } : a)),
      };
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

  const claimQuest = () => {
    setPlayer((prev) => {
      if (!prev || !prev.activeQuestId) return prev;
      const qDef = QUESTS.find((q) => q.id === prev.activeQuestId);
      const st = prev.questStates[prev.activeQuestId];
      if (!qDef || !st?.done || st.claimed) return prev;
      let inv = prev.inventory;
      if (qDef.rewardItem) inv = addItemToInventory(inv, makeItem(qDef.rewardItem, 1));
      const nextStates = { ...prev.questStates, [qDef.id]: { ...st, claimed: true } };
      if (qDef.nextId) {
        nextStates[qDef.nextId] = { id: qDef.nextId, progress: 0, done: false, claimed: false };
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
        activeQuestId: qDef.nextId || null,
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

  const recruitAlly = (role: AllyRole) => {
    setPlayer((prev) => {
      if (!prev || prev.allies.length >= 2) return prev;
      if (prev.allies.some((a) => a.role === role)) return prev;
      const tpl = ALLY_TEMPLATES[role];
      if (prev.berries < tpl.costBerries) return prev;
      retroAudio.levelUp();
      return {
        ...prev,
        berries: prev.berries - tpl.costBerries,
        allies: [
          ...prev.allies,
          {
            id: `ally_${role}`,
            name: tpl.name,
            role,
            level: prev.level,
            equippedWeapon: null,
            color: tpl.color,
            accent: tpl.accent,
          },
        ],
      };
    });
  };

  const unlockHaki = () => {
    setPlayer((prev) => {
      if (!prev || prev.level < 25 || prev.hakiUnlocked) return prev;
      retroAudio.haki();
      engineRef.current?.showBanner('¡Haki Desbloqueado! Usa [H] Armadura y [G] Observación.', 4);
      return { ...prev, hakiUnlocked: true };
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
        onContinue={handleContinue}
        onStartNew={handleStartNew}
        onImportJson={handleImportJson}
        onExportJson={handleExportJson}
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
      <div className={`fixed top-3 left-3 z-20 flex items-start gap-2.5 pointer-events-none origin-top-left transition-transform ${uiScaleCls}`}>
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

      {/* Top-Right Controls & Quest Tracker */}
      <div className={`fixed top-3 right-3 z-20 flex flex-col items-end gap-2 w-80 origin-top-right transition-transform ${uiScaleCls}`}>
        <div className="flex flex-wrap justify-end items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setOnlineTab('eventos');
              setOnlineOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-md border border-[#fbbf24]/70 bg-[#2a1d06]/95 text-[#fde047] text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:brightness-110"
            title="Eventos y Jefes Mundiales"
          >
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
            <span>{wsConnected ? `Online: ${remotePlayers.length + 1}` : 'Offline'}</span>
          </button>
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
            <button type="button" onClick={() => setModalTab('misiones')} className="w-full text-left cursor-pointer hover:opacity-90">
              <div className="text-[#fbbf24] text-[13px] font-bold">! {activeQuest.title}</div>
              <div className="text-[#e2e8f0] mt-0.5">
                {activeQState?.done ? 'Lista para entregar (?)' : `${activeQState?.progress || 0}/${activeQuest.required} · ${activeQuest.desc}`}
              </div>
            </button>
          )}
          {player.dailyQuest && (
            <button type="button" onClick={() => setModalTab('misiones')} className="w-full text-left border-t border-white/15 pt-1.5 cursor-pointer hover:opacity-90">
              <div className="text-[#38bdf8] font-bold">Diaria: {player.dailyQuest.title}</div>
              <div className="text-[#cbd5e1] mt-0.5">
                {player.dailyDone ? '¡Completada! Cobrar' : `${player.dailyProgress}/${player.dailyQuest.required}`}
              </div>
            </button>
          )}
          <div className="border-t border-white/15 pt-1.5 text-[#fca5a5] font-mono-num text-[11.5px] font-semibold">
            {hud.seaKingActive ? (
              <button
                type="button"
                onClick={() => engineRef.current?.teleportToZone('mar_abierto')}
                className="w-full text-left text-[#fca5a5] hover:text-[#fde047] cursor-pointer underline decoration-[#fca5a5]/50"
              >
                ¡Rey Marino ACTIVO en Mar Abierto! (Zarpar)
              </button>
            ) : (
              `Rey Marino en ${Math.floor(hud.seaKingTimerSec / 60)}m ${hud.seaKingTimerSec % 60}s`
            )}
          </div>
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
          <div className="w-full rounded-xl border border-[#fbbf24]/70 bg-[#0c1826]/95 px-3.5 py-2 shadow-xl">
            <div className="flex justify-between text-xs font-bold text-[#fbbf24]">
              <span>{hud.bossBar.name}</span>
              <span className="font-mono-num">Nv.{hud.bossBar.level} · {Math.round(hud.bossBar.hp)}/{hud.bossBar.maxHp}</span>
            </div>
            <div className="h-3.5 mt-1.5 rounded bg-black/75 overflow-hidden border border-white/10">
              <div className="h-full bg-[#ef4444]" style={{ width: `${Math.max(0, (hud.bossBar.hp / hud.bossBar.maxHp) * 100)}%` }} />
            </div>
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
        {hud.inWater && player.devilFruit && (
          <div className="rounded-md border border-[#38bdf8] bg-[#0c4a6e]/95 px-3.5 py-1.5 text-xs font-bold text-[#e0f2fe]">
            Debilidad al mar: ¡Sal del agua!
          </div>
        )}
      </div>

      {/* Optional Virtual Touch Controls */}
      {showTouch && (
        <TouchControls
          state={touchState}
          onChange={handleTouchChange}
          onShip={hud.onShip}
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
                <button
                  type="button"
                  onClick={() => setModalTab('despertar')}
                  className="text-[11px] text-[#fbbf24] underline cursor-pointer"
                >
                  Despertar con Vegapunk (Nv.80)
                </button>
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
          <button
            type="button"
            onClick={() => setModalTab('tienda')}
            title="Abrir Catálogo de Frutas del Diablo"
            className="w-24 h-13 rounded-lg border border-dashed border-white/25 bg-white/5 text-[11px] font-bold leading-tight text-[#ddd6fe] px-1.5 shrink-0 cursor-pointer hover:border-[#a78bfa]"
          >
            Frutas<br />Catálogo
          </button>
        )}

        <div className="w-px h-9 bg-white/20 mx-0.5" />

        {/* Haki H/G & Awakening R */}
        <button
          type="button"
          onClick={() => engineRef.current?.activateArmadura()}
          className={`w-11 h-13 rounded-lg border text-[11px] font-bold leading-tight shrink-0 cursor-pointer ${
            hud.armaduraActive ? 'bg-[#6b21a8] border-[#e879f9] text-white' : 'bg-[#15283d] border-white/20 text-[#d8b4fe]'
          }`}
          title="Haki de Armadura (H)"
        >
          H<br />Arm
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
            hud.onShip ? 'bg-[#0e7490] border-[#67e8f9] text-white' : 'bg-[#15283d] border-white/20 text-[#7dd3fc]'
          }`}
          title="Mapa / Viaje (E)"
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
          { id: 'herrero' as ModalTab, icon: <Hammer className="w-4 h-4" />, label: '+15', alert: false },
          { id: 'misiones' as ModalTab, icon: <ScrollText className="w-4 h-4" />, label: 'Mis', alert: false },
          { id: 'tienda' as ModalTab, icon: <ShoppingBag className="w-4 h-4" />, label: 'Tienda', alert: false },
          { id: 'mascotas' as ModalTab, icon: <PawPrint className="w-4 h-4" />, label: 'IA', alert: false },
          { id: 'mapa' as ModalTab, icon: <MapIcon className="w-4 h-4" />, label: 'M', alert: false },
        ].map((btn) => (
          <button
            type="button"
            key={btn.id}
            onClick={() => setModalTab(btn.id)}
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
          onChangeTab={setModalTab}
          onClose={() => setModalTab(null)}
          player={player}
          playerX={hud.x}
          seaKingActive={hud.seaKingActive}
          seaKingTimerSec={hud.seaKingTimerSec}
          wildFruitActive={hud.wildFruitActive}
          wildFruitZoneName={hud.wildFruitZoneName ?? undefined}
          wildFruitTimerSec={hud.wildFruitTimerSec}
          onSpendStat={spendStat}
          onUpgradeSkill={upgradeSkill}
          onEquip={equipItem}
          onUse={useItem}
          onSell={sellItem}
          onEquipToAlly={equipToAlly}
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
          onRecruitAlly={recruitAlly}
          onUnlockHaki={unlockHaki}
          onAwakenFruit={awakenCurrentFruit}
          onTravel={(z: ZoneId) => engineRef.current?.teleportToZone(z)}
          onSpawnSeaKing={() => engineRef.current?.spawnSeaKingNow()}
          onSpawnWildFruit={() => engineRef.current?.spawnWildFruitNow()}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onBackMenu={() => {
            setModalTab(null);
            setPlayer(null);
          }}
        />
      )}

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

      {/* Online MMO Panel (Events, Chat, Players, Party, Crew) */}
      <OnlinePanel
        open={onlineOpen}
        initialTab={onlineTab}
        onClose={() => setOnlineOpen(false)}
        connected={wsConnected}
        myId={playerClientId}
        player={player}
        currentZoneId={hud.zoneId}
        remotePlayers={remotePlayers}
        worldEvents={worldEvents}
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
        onTravelEvent={(zoneId, x) => engineRef.current?.travelToEvent(zoneId, x)}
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
    </div>
  );
}
