import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';

type CombatZoneId =
  | 'isla_inicio'
  | 'ciudad_shell'
  | 'villa_payaso'
  | 'baratie'
  | 'alabasta'
  | 'skypiea'
  | 'marineford';

interface CombatZoneMeta {
  id: CombatZoneId;
  name: string;
  level: number;
  spawnX: number;
}

const COMBAT_ZONES: CombatZoneMeta[] = [
  { id: 'isla_inicio', name: 'Bosque Pirata', level: 8, spawnX: 1280 },
  { id: 'ciudad_shell', name: 'Costa Norte', level: 18, spawnX: 1420 },
  { id: 'villa_payaso', name: 'Campamento Payaso', level: 28, spawnX: 1420 },
  { id: 'baratie', name: 'Alta Mar Baratie', level: 38, spawnX: 1520 },
  { id: 'alabasta', name: 'Desierto de Alabasta', level: 55, spawnX: 1620 },
  { id: 'skypiea', name: 'Mar Blanco de Skypiea', level: 70, spawnX: 1620 },
  { id: 'marineford', name: 'Plaza de Marineford', level: 85, spawnX: 1680 },
];

const WORLD_BOSS_ROTATION_MS = 20 * 60 * 1000;

const WORLD_BOSS_POOL = [
  {
    key: 'doflamingo',
    title: 'Donquixote Doflamingo',
    subtitle: 'Jefe Especial · Ito Ito no Mi · Botín Épico y Legendario',
    color: '#ec4899',
    accent: '#fef08a',
  },
  {
    key: 'barba_blanca',
    title: 'Barba Blanca (Edward Newgate)',
    subtitle: 'Jefe Especial · Gura Gura no Mi · Botín Épico y Legendario',
    color: '#f8fafc',
    accent: '#38bdf8',
  },
  {
    key: 'barba_negra',
    title: 'Barba Negra (Marshall D. Teach)',
    subtitle: 'Jefe Especial · Yami Yami no Mi · Botín Épico y Legendario',
    color: '#6b21a8',
    accent: '#facc15',
  },
  {
    key: 'kaido',
    title: 'Kaido · Rey de las Bestias',
    subtitle: 'Jefe Especial · Yonko · Botín Épico y Legendario',
    color: '#0284c7',
    accent: '#ef4444',
  },
  {
    key: 'big_mom',
    title: 'Big Mom (Charlotte Linlin)',
    subtitle: 'Jefe Especial · Soru Soru no Mi · Botín Épico y Legendario',
    color: '#db2777',
    accent: '#fbbf24',
  },
];

let worldBossRotationIdx = 0;
let nextWorldBossAt = Date.now();

const EXPEDITION_POOL = [
  { title: 'Expedición: Reliquia del Fénix', subtitle: 'Guardián de Expedición · Cofre de clase aleatoria', color: '#ea580c', accent: '#fde047' },
  { title: 'Expedición: Cámara de Poneglyph', subtitle: 'Guardián Ancestral · Rubíes y equipo épico', color: '#2563eb', accent: '#93c5fd' },
  { title: 'Expedición: Cripta del Almirante', subtitle: 'Guardián de Élite · Armas balanceadas', color: '#4f46e5', accent: '#c4b5fd' },
];

const EXCURSION_POOL = [
  { title: 'Excursión: Caravana Dorada', subtitle: 'Cofres del tesoro en zona de combate', color: '#d97706', accent: '#fef08a' },
  { title: 'Excursión: Botín de la Flota', subtitle: 'Reclama recompensas antes de que expire', color: '#059669', accent: '#6ee7b7' },
];

interface ConnectedClient {
  ws: WebSocket | null;
  transport: 'ws' | 'http';
  outbox: Record<string, unknown>[];
  player: {
    id: string;
    name: string;
    classId: string;
    level: number;
    bounty: number;
    hp: number;
    maxHp: number;
    zoneId: string;
    x: number;
    y: number;
    facing: 1 | -1;
    moving: boolean;
    swinging: boolean;
    onShip: boolean;
    shipTier: number;
    shipColor: string;
    avatarStyle?: string;
    hairColor: string;
    devilFruit: string | null;
    equipment: Record<string, unknown>;
    disciple: {
      name: string;
      discipleClass: 'BRAWLER' | 'SWORDSMAN' | 'NAVIGATOR';
      tier: 'NORMAL' | 'LEGENDARY_MYTHIC' | 'LEGENDARY_BERSERKER';
      mode: 'FOLLOW' | 'PROTECT' | 'ATTACK' | 'HIDE';
      x: number;
      y: number;
      facing: 'left' | 'right';
      animState: 'idle' | 'walk' | 'attack';
      hpRatio: number;
      isFused: boolean;
      devilFruit?: string | null;
      phoenixActive?: boolean;
      equipment?: Record<string, { slot: string; color?: string; shape?: string; rarity: string; upgradeLevel?: number }>;
    } | null;
    isFused: boolean;
    fusedTier?: 'NORMAL' | 'LEGENDARY_MYTHIC' | 'LEGENDARY_BERSERKER';
    armaduraActive: boolean;
    armaduraStage: number;
    observacionActive: boolean;
    awakened: boolean;
    fruitAwakened: boolean;
    zActiveFruit: string | null;
    phoenixActive: boolean;
    crewId: string | null;
    crewName: string | null;
    partyId: string | null;
    emote: string | null;
    emoteUntil: number;
    inDuelWith: string | null;
    lastSeen: number;
  };
  lastSkillAt: number;
  isAlive: boolean;
}

function sanitizeDiscipleEquipment(
  raw: unknown,
): Record<string, { slot: string; color?: string; shape?: string; rarity: string; upgradeLevel?: number }> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const src = raw as Record<string, unknown>;
  const allowedSlots = ['arma', 'sombrero', 'abrigo', 'botas', 'accesorio'];
  const out: Record<string, { slot: string; color?: string; shape?: string; rarity: string; upgradeLevel?: number }> = {};
  let hasAny = false;
  for (const key of allowedSlots) {
    const entry = src[key];
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    out[key] = {
      slot: safeText(e.slot, 16) || key,
      color: e.color ? safeText(e.color, 16) : undefined,
      shape: e.shape ? safeText(e.shape, 24) : undefined,
      rarity: safeText(e.rarity, 16) || 'comun',
      upgradeLevel: typeof e.upgradeLevel === 'number' ? safeNum(e.upgradeLevel, 0, 0, 20) : undefined,
    };
    hasAny = true;
  }
  return hasAny ? out : undefined;
}

function sanitizeDisciplePayload(raw: unknown): ConnectedClient['player']['disciple'] {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const cls = String(r.discipleClass || 'BRAWLER');
  const discipleClass: 'BRAWLER' | 'SWORDSMAN' | 'NAVIGATOR' =
    cls === 'SWORDSMAN' || cls === 'NAVIGATOR' ? cls : 'BRAWLER';
  const rawTier = String(r.tier || 'NORMAL');
  const tier: 'NORMAL' | 'LEGENDARY_MYTHIC' | 'LEGENDARY_BERSERKER' =
    rawTier === 'LEGENDARY_MYTHIC' || rawTier === 'LEGENDARY_BERSERKER' ? rawTier : 'NORMAL';
  const rawMode = String(r.mode || 'FOLLOW');
  const mode: 'FOLLOW' | 'PROTECT' | 'ATTACK' | 'HIDE' =
    rawMode === 'PROTECT' || rawMode === 'ATTACK' || rawMode === 'HIDE' ? rawMode : 'FOLLOW';
  const isFused = Boolean(r.isFused);
  if (mode === 'HIDE' || isFused) return null;
  const rawAnim = String(r.animState || 'idle');
  const animState: 'idle' | 'walk' | 'attack' =
    rawAnim === 'walk' || rawAnim === 'attack' ? rawAnim : 'idle';
  return {
    name: safeText(r.name, 20) || 'Grumete',
    discipleClass,
    tier,
    mode,
    x: safeNum(r.x, 180, -200, 8000),
    y: safeNum(r.y, 440, -200, 2000),
    facing: r.facing === 'left' ? 'left' : 'right',
    animState,
    hpRatio: Math.max(0, Math.min(1, Number.isFinite(Number(r.hpRatio)) ? Number(r.hpRatio) : 1)),
    isFused: false,
    devilFruit: r.devilFruit ? safeText(r.devilFruit, 24) : null,
    phoenixActive: Boolean(r.phoenixActive),
    equipment: sanitizeDiscipleEquipment(r.equipment),
  };
}

function sanitizeTier(raw: unknown): 'NORMAL' | 'LEGENDARY_MYTHIC' | 'LEGENDARY_BERSERKER' {
  const s = String(raw || 'NORMAL');
  return s === 'LEGENDARY_MYTHIC' || s === 'LEGENDARY_BERSERKER' ? s : 'NORMAL';
}

interface ChatMessage {
  id: string;
  channel: 'global' | 'zona' | 'grupo';
  senderId: string;
  senderName: string;
  senderClass: string;
  senderLevel: number;
  zoneId?: string;
  text: string;
  ts: number;
}

interface PartyRecord {
  id: string;
  leaderId: string;
  memberIds: string[];
}

interface ServerWorldEvent {
  id: string;
  kind: 'world_boss' | 'expedition' | 'excursion';
  title: string;
  subtitle: string;
  zoneId: CombatZoneId;
  zoneName: string;
  x: number;
  hp: number;
  maxHp: number;
  endsAt: number;
  active: boolean;
  color: string;
  accent: string;
  level: number;
  participants: Set<string>;
  claimedIds: Set<string>;
  rewardBerries: number;
  rewardRubies: number;
  rewardExp: number;
  bossKey?: string;
}

interface CrewChatMsg {
  id: string;
  senderName: string;
  text: string;
  ts: number;
}

interface CrewMember {
  id: string;
  name: string;
  classId: string;
  level: number;
  bounty: number;
  rank: 'Capitán' | 'Oficial' | 'Tripulante';
}

interface CrewRecord {
  id: string;
  name: string;
  motto: string;
  emblem: { bg: string; symbol: string; border: string };
  captainId: string;
  captainName: string;
  members: CrewMember[];
  treasuryBerries: number;
  treasuryRubies: number;
  messages: CrewChatMsg[];
}

interface TradeOffer {
  berries: number;
  items: Record<string, unknown>[];
  locked: boolean;
  confirmed: boolean;
}

interface TradeRecord {
  id: string;
  aId: string;
  bId: string;
  offers: Record<string, TradeOffer>;
}

const PORT = Number(process.env.PORT || 3000);
const clients = new Map<string, ConnectedClient>();
const crews = new Map<string, CrewRecord>();
const parties = new Map<string, PartyRecord>();
const trades = new Map<string, TradeRecord>();
const activeDuels = new Map<string, { aId: string; bId: string }>();
const chatHistory: ChatMessage[] = [];
const worldEvents = new Map<string, ServerWorldEvent>();
let eventSeq = 1;

function safeText(v: unknown, maxLen: number): string {
  if (typeof v !== 'string') return '';
  return v.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function safeNum(v: unknown, fallback = 0, min = -100000, max = 10000000): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sendJson(ws: WebSocket | null | undefined, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // Socket closed mid-send; heartbeat / onclose handles cleanup
    }
  }
}

function deliver(client: ConnectedClient | undefined, payload: Record<string, unknown>) {
  if (!client) return;
  if (client.ws && client.ws.readyState === WebSocket.OPEN) {
    sendJson(client.ws, payload);
  } else {
    client.outbox.push(payload);
    if (client.outbox.length > 120) {
      client.outbox.splice(0, client.outbox.length - 120);
    }
  }
}

function broadcast(payload: Record<string, unknown>, excludeId?: string) {
  const str = JSON.stringify(payload);
  for (const [id, c] of clients) {
    if (excludeId && id === excludeId) continue;
    if (c.ws && c.ws.readyState === WebSocket.OPEN) {
      try {
        c.ws.send(str);
      } catch {
        // ignore stale socket error
      }
    } else {
      c.outbox.push(payload);
      if (c.outbox.length > 120) {
        c.outbox.splice(0, c.outbox.length - 120);
      }
    }
  }
}

function serializeEvent(ev: ServerWorldEvent) {
  return {
    id: ev.id,
    kind: ev.kind,
    title: ev.title,
    subtitle: ev.subtitle,
    zoneId: ev.zoneId,
    zoneName: ev.zoneName,
    x: ev.x,
    hp: ev.hp,
    maxHp: ev.maxHp,
    endsAt: ev.endsAt,
    active: ev.active,
    color: ev.color,
    accent: ev.accent,
    level: ev.level,
    participantsCount: ev.participants.size,
    rewardBerries: ev.rewardBerries,
    rewardRubies: ev.rewardRubies,
    rewardExp: ev.rewardExp,
    claimedIds: Array.from(ev.claimedIds),
    bossKey: ev.bossKey,
  };
}

function getNextWorldBossInfo() {
  const tpl = WORLD_BOSS_POOL[worldBossRotationIdx % WORLD_BOSS_POOL.length];
  return {
    bossKey: tpl.key,
    title: tpl.title,
    spawnsAt: nextWorldBossAt,
  };
}

function getSerializedEvents() {
  return Array.from(worldEvents.values()).filter((e) => e.active).map(serializeEvent);
}

function spawnEvent(kind: 'world_boss' | 'expedition' | 'excursion', avoidZones: Set<string>) {
  const candidates = COMBAT_ZONES.filter((z) => !avoidZones.has(z.id));
  const pool = candidates.length > 0 ? candidates : COMBAT_ZONES;
  const zone = pool[Math.floor(Math.random() * pool.length)];
  const now = Date.now();
  const id = `ev_${kind}_${eventSeq++}_${now}`;
  const xOffset = Math.round((Math.random() - 0.5) * 480);

  if (kind === 'world_boss') {
    const tpl = WORLD_BOSS_POOL[worldBossRotationIdx % WORLD_BOSS_POOL.length];
    worldBossRotationIdx = (worldBossRotationIdx + 1) % WORLD_BOSS_POOL.length;
    nextWorldBossAt = now + WORLD_BOSS_ROTATION_MS;
    const maxHp = 26000 + zone.level * 1850;
    const ev: ServerWorldEvent = {
      id,
      kind,
      bossKey: tpl.key,
      title: tpl.title,
      subtitle: tpl.subtitle,
      zoneId: zone.id,
      zoneName: zone.name,
      x: Math.max(460, zone.spawnX + xOffset),
      hp: maxHp,
      maxHp,
      endsAt: now + 18 * 60 * 1000,
      active: true,
      color: tpl.color,
      accent: tpl.accent,
      level: zone.level,
      participants: new Set(),
      claimedIds: new Set(),
      rewardBerries: 12000 + zone.level * 260,
      rewardRubies: 0,
      rewardExp: 3200 + zone.level * 120,
    };
    worldEvents.set(id, ev);
    return ev;
  }

  if (kind === 'expedition') {
    const tpl = EXPEDITION_POOL[Math.floor(Math.random() * EXPEDITION_POOL.length)];
    const maxHp = 9500 + zone.level * 820;
    const ev: ServerWorldEvent = {
      id,
      kind,
      title: tpl.title,
      subtitle: tpl.subtitle,
      zoneId: zone.id,
      zoneName: zone.name,
      x: Math.max(460, zone.spawnX + xOffset),
      hp: maxHp,
      maxHp,
      endsAt: now + 8 * 60 * 1000,
      active: true,
      color: tpl.color,
      accent: tpl.accent,
      level: zone.level,
      participants: new Set(),
      claimedIds: new Set(),
      rewardBerries: 2200 + zone.level * 80,
      rewardRubies: 0,
      rewardExp: 900 + zone.level * 40,
    };
    worldEvents.set(id, ev);
    return ev;
  }

  const tpl = EXCURSION_POOL[Math.floor(Math.random() * EXCURSION_POOL.length)];
  const ev: ServerWorldEvent = {
    id,
    kind: 'excursion',
    title: tpl.title,
    subtitle: tpl.subtitle,
    zoneId: zone.id,
    zoneName: zone.name,
    x: Math.max(460, zone.spawnX + xOffset),
    hp: 100,
    maxHp: 100,
    endsAt: now + 5 * 60 * 1000,
    active: true,
    color: tpl.color,
    accent: tpl.accent,
    level: zone.level,
    participants: new Set(),
    claimedIds: new Set(),
      rewardBerries: 850 + zone.level * 30,
      rewardRubies: 0,
      rewardExp: 320 + zone.level * 16,
  };
  worldEvents.set(id, ev);
  return ev;
}

function ensureEvents() {
  const now = Date.now();
  let changed = false;
  for (const [id, ev] of worldEvents) {
    if (!ev.active || ev.endsAt <= now) {
      worldEvents.delete(id);
      changed = true;
    }
  }
  const active = Array.from(worldEvents.values()).filter((e) => e.active);
  const usedZones = new Set(active.map((e) => e.zoneId));

  // Special One Piece World Boss: rotates strictly every 20 minutes across random combat zones!
  if (!active.some((e) => e.kind === 'world_boss') && now >= nextWorldBossAt) {
    const created = spawnEvent('world_boss', usedZones);
    usedZones.add(created.zoneId);
    changed = true;
    broadcast({
      type: 'server:notice',
      text: `¡${created.title} ha aparecido en ${created.zoneName}! (Próxima rotación en 20 min)`,
    });
  }

  const otherKinds: ('expedition' | 'excursion')[] = ['expedition', 'excursion'];
  for (const k of otherKinds) {
    if (!active.some((e) => e.kind === k)) {
      const created = spawnEvent(k, usedZones);
      usedZones.add(created.zoneId);
      changed = true;
    }
  }
  if (changed) {
    broadcast({
      type: 'events:update',
      events: getSerializedEvents(),
      nextWorldBoss: getNextWorldBossInfo(),
    });
  }
}

// Initialize initial server-authoritative combat-zone events immediately
ensureEvents();
setInterval(() => {
  ensureEvents();
}, 2000);

function serializeParty(party: PartyRecord | null) {
  if (!party) return null;
  const members = party.memberIds
    .map((id) => clients.get(id)?.player)
    .filter((p): p is ConnectedClient['player'] => Boolean(p))
    .map((p) => ({
      id: p.id,
      name: p.name,
      classId: p.classId,
      level: p.level,
      zoneId: p.zoneId,
      hp: p.hp,
      maxHp: p.maxHp,
    }));
  if (members.length === 0) return null;
  return { id: party.id, leaderId: party.leaderId, members };
}

function broadcastParty(party: PartyRecord) {
  const payload = { type: 'party:sync', party: serializeParty(party) };
  for (const mid of party.memberIds) {
    const c = clients.get(mid);
    if (c) deliver(c, payload);
  }
}

function removeFromParty(playerId: string) {
  const c = clients.get(playerId);
  const partyId = c?.player.partyId;
  if (c) c.player.partyId = null;
  if (!partyId) return;
  const party = parties.get(partyId);
  if (!party) return;
  party.memberIds = party.memberIds.filter((id) => id !== playerId);
  if (c) deliver(c, { type: 'party:sync', party: null });
  if (party.memberIds.length === 0) {
    parties.delete(partyId);
  } else {
    if (party.leaderId === playerId) party.leaderId = party.memberIds[0];
    broadcastParty(party);
  }
}

function broadcastCrew(crew: CrewRecord) {
  const payload = { type: 'crew:update', crew };
  for (const m of crew.members) {
    const c = clients.get(m.id);
    if (c) deliver(c, payload);
  }
  broadcast({ type: 'crew:list', crews: getCrewSummaries() });
}

function getCrewSummaries() {
  return Array.from(crews.values()).map((c) => ({
    id: c.id,
    name: c.name,
    motto: c.motto,
    emblem: c.emblem,
    captainName: c.captainName,
    memberCount: c.members.length,
    treasuryBerries: c.treasuryBerries,
    treasuryRubies: c.treasuryRubies,
  }));
}

async function start() {
  const app = express();
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlinePlayers: clients.size,
      crewsCount: crews.size,
      activeEvents: getSerializedEvents().length,
    });
  });

  app.get('/api/crews', (_req, res) => {
    res.json({ crews: getCrewSummaries() });
  });

  app.get('/api/events', (_req, res) => {
    res.json({ events: getSerializedEvents() });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', perMessageDeflate: false });
  wss.on('error', (err) => {
    console.error('WebSocket server error:', err);
  });

  function cancelTradesForPlayer(pid: string) {
    for (const [tid, trade] of trades) {
      if (trade.aId === pid || trade.bId === pid) {
        const aC = clients.get(trade.aId);
        const bC = clients.get(trade.bId);
        deliver(aC, { type: 'trade:cancelled', tradeId: tid });
        deliver(bC, { type: 'trade:cancelled', tradeId: tid });
        trades.delete(tid);
      }
    }
  }

  function endDuelForPlayer(pid: string, winnerIsOther = true) {
    const leaving = clients.get(pid);
    const oppId = leaving?.player.inDuelWith;
    if (leaving) leaving.player.inDuelWith = null;
    if (!oppId) return;
    const key = [pid, oppId].sort().join(':');
    activeDuels.delete(key);
    const opp = clients.get(oppId);
    if (opp) {
      opp.player.inDuelWith = null;
      deliver(opp, {
        type: 'duel:ended',
        winnerName: winnerIsOther ? opp.player.name : leaving?.player.name || 'Rival',
        won: winnerIsOther,
      });
      broadcast({ type: 'player:updated', player: opp.player });
    }
  }

  function cleanupClient(pid: string, socket: WebSocket | null) {
    const current = clients.get(pid);
    if (!current) return;
    // Crucial guard: never wipe a newer live connection when an older stale socket closes!
    if (socket !== null && current.ws !== socket) return;
    removeFromParty(pid);
    cancelTradesForPlayer(pid);
    endDuelForPlayer(pid, true);
    clients.delete(pid);
    broadcast({ type: 'player:left', id: pid });
  }

  function buildWorldInitPayload(id: string) {
    const record = clients.get(id);
    if (!record) return null;
    const crew = record.player.crewId ? crews.get(record.player.crewId) || null : null;
    const others = Array.from(clients.values())
      .filter((c) => c.player.id !== id)
      .map((c) => c.player);
    const myParty = record.player.partyId ? serializeParty(parties.get(record.player.partyId) || null) : null;
    return {
      type: 'world:init',
      players: others,
      crews: getCrewSummaries(),
      myCrew: crew,
      events: getSerializedEvents(),
      nextWorldBoss: getNextWorldBossInfo(),
      chatHistory: chatHistory.slice(-40),
      myParty,
      serverNow: Date.now(),
    };
  }

  function applyStatePatch(client: ConnectedClient, s: Record<string, unknown>) {
    const p = client.player;
    const prevZone = p.zoneId;
    if (s.name !== undefined) p.name = safeText(s.name, 24) || p.name;
    if (s.classId !== undefined) p.classId = safeText(s.classId, 20) || p.classId;
    if (s.level !== undefined) p.level = safeNum(s.level, p.level, 1, 999);
    if (s.bounty !== undefined) p.bounty = safeNum(s.bounty, p.bounty, 0, 999999999);
    if (s.hp !== undefined) p.hp = safeNum(s.hp, p.hp, 0, 1000000);
    if (s.maxHp !== undefined) p.maxHp = safeNum(s.maxHp, p.maxHp, 1, 1000000);
    if (s.zoneId !== undefined) p.zoneId = safeText(s.zoneId, 40) || p.zoneId;
    if (s.x !== undefined) p.x = safeNum(s.x, p.x, -200, 8000);
    if (s.y !== undefined) p.y = safeNum(s.y, p.y, -200, 2000);
    if (s.facing !== undefined) p.facing = Number(s.facing) === -1 ? -1 : 1;
    if (s.moving !== undefined) p.moving = Boolean(s.moving);
    if (s.swinging !== undefined) p.swinging = Boolean(s.swinging);
    if (s.onShip !== undefined) p.onShip = Boolean(s.onShip);
    if (s.shipTier !== undefined) p.shipTier = safeNum(s.shipTier, p.shipTier, 1, 6);
    if (s.shipColor !== undefined) p.shipColor = safeText(s.shipColor, 16) || p.shipColor;
    if (s.avatarStyle !== undefined) p.avatarStyle = safeText(s.avatarStyle, 32) || undefined;
    if (s.hairColor !== undefined) p.hairColor = safeText(s.hairColor, 16) || p.hairColor;
    if (s.devilFruit !== undefined) p.devilFruit = s.devilFruit ? safeText(s.devilFruit, 24) : null;
    if (s.armaduraActive !== undefined) p.armaduraActive = Boolean(s.armaduraActive);
    if (s.armaduraStage !== undefined) p.armaduraStage = safeNum(s.armaduraStage, p.armaduraStage, 1, 5);
    if (s.observacionActive !== undefined) p.observacionActive = Boolean(s.observacionActive);
    if (s.awakened !== undefined) p.awakened = Boolean(s.awakened);
    if (s.fruitAwakened !== undefined) p.fruitAwakened = Boolean(s.fruitAwakened);
    if (s.zActiveFruit !== undefined) p.zActiveFruit = s.zActiveFruit ? safeText(s.zActiveFruit, 24) : null;
    if (s.phoenixActive !== undefined) p.phoenixActive = Boolean(s.phoenixActive);
    if (s.equipment && typeof s.equipment === 'object') {
      p.equipment = s.equipment as Record<string, unknown>;
    }
    if (s.isFused !== undefined) {
      p.isFused = Boolean(s.isFused);
      p.fusedTier = p.isFused ? sanitizeTier(s.fusedTier) : undefined;
    }
    if (s.disciple !== undefined) {
      p.disciple = p.isFused ? null : sanitizeDisciplePayload(s.disciple);
    } else if (p.isFused) {
      p.disciple = null;
    }
    p.lastSeen = Date.now();
    // End active duel cleanly if a duelist flees to another zone
    if (prevZone !== p.zoneId && p.inDuelWith) {
      endDuelForPlayer(p.id, true);
    }
  }

  function upsertClientJoin(p: Record<string, unknown>, ws: WebSocket | null, transport: 'ws' | 'http'): ConnectedClient | null {
    const id = safeText(p.id, 48);
    if (!id) return null;

    const prev = clients.get(id);
    if (prev && ws && prev.ws && prev.ws !== ws) {
      try {
        prev.ws.close(4000, 'replaced');
      } catch {
        // ignore
      }
    }

    const crewId = typeof p.crewId === 'string' && crews.has(p.crewId) ? p.crewId : prev?.player.crewId || null;
    const crew = crewId ? crews.get(crewId) || null : null;
    const keptPartyId = prev?.player.partyId && parties.has(prev.player.partyId) ? prev.player.partyId : null;
    const keptDuel = prev?.player.inDuelWith || null;
    const keptOutbox = prev && transport === 'http' ? prev.outbox : [];

    const record: ConnectedClient = {
      ws: transport === 'ws' ? ws : prev?.ws && prev.ws.readyState === WebSocket.OPEN ? prev.ws : null,
      transport: transport === 'ws' ? 'ws' : prev?.ws && prev.ws.readyState === WebSocket.OPEN ? 'ws' : 'http',
      outbox: keptOutbox,
      lastSkillAt: prev?.lastSkillAt || 0,
      isAlive: true,
      player: {
        id,
        name: safeText(p.name, 24) || prev?.player.name || 'Pirata',
        classId: safeText(p.classId, 20) || prev?.player.classId || 'espadachin',
        level: safeNum(p.level, prev?.player.level || 1, 1, 999),
        bounty: safeNum(p.bounty, prev?.player.bounty || 0, 0, 999999999),
        hp: safeNum(p.hp, prev?.player.hp || 100, 0, 1000000),
        maxHp: safeNum(p.maxHp, prev?.player.maxHp || 100, 1, 1000000),
        zoneId: safeText(p.zoneId, 40) || prev?.player.zoneId || 'puerto_molino',
        x: safeNum(p.x, prev?.player.x || 180, -200, 8000),
        y: safeNum(p.y, prev?.player.y || 440, -200, 2000),
        facing: Number(p.facing) === -1 ? -1 : 1,
        moving: Boolean(p.moving),
        swinging: Boolean(p.swinging),
        onShip: Boolean(p.onShip),
        shipTier: safeNum(p.shipTier, prev?.player.shipTier || 1, 1, 6),
        shipColor: safeText(p.shipColor, 16) || prev?.player.shipColor || '#2563eb',
        avatarStyle: p.avatarStyle ? safeText(p.avatarStyle, 32) : prev?.player.avatarStyle,
        hairColor: safeText(p.hairColor, 16) || prev?.player.hairColor || '#0f172a',
        devilFruit: p.devilFruit !== undefined ? (p.devilFruit ? safeText(p.devilFruit, 24) : null) : prev?.player.devilFruit || null,
        equipment: (p.equipment && typeof p.equipment === 'object' ? p.equipment : prev?.player.equipment || {}) as Record<string, unknown>,
        disciple: Boolean(p.isFused) ? null : p.disciple !== undefined ? sanitizeDisciplePayload(p.disciple) : prev?.player.disciple || null,
        isFused: Boolean(p.isFused),
        fusedTier: p.isFused ? sanitizeTier(p.fusedTier) : undefined,
        armaduraActive: Boolean(p.armaduraActive),
        armaduraStage: safeNum(p.armaduraStage, prev?.player.armaduraStage || 1, 1, 5),
        observacionActive: Boolean(p.observacionActive),
        awakened: Boolean(p.awakened),
        fruitAwakened: Boolean(p.fruitAwakened),
        zActiveFruit: p.zActiveFruit ? safeText(p.zActiveFruit, 24) : null,
        phoenixActive: Boolean(p.phoenixActive),
        crewId: crew ? crew.id : null,
        crewName: crew ? crew.name : null,
        partyId: keptPartyId,
        emote: prev?.player.emote || null,
        emoteUntil: prev?.player.emoteUntil || 0,
        inDuelWith: keptDuel,
        lastSeen: Date.now(),
      },
    };
    clients.set(id, record);
    broadcast({ type: 'player:updated', player: record.player }, id);
    return record;
  }

  function handleClientMessage(playerId: string, msg: Record<string, unknown>) {
    const client = clients.get(playerId);
    if (!client) return;
    const type = String(msg.type || '');
    client.isAlive = true;
    client.player.lastSeen = Date.now();

    if (type === 'ping') {
      deliver(client, { type: 'pong', ts: Date.now() });
      return;
    }

    if (type === 'player:state') {
      const s = (msg.state || {}) as Record<string, unknown>;
      applyStatePatch(client, s);
      broadcast({ type: 'player:updated', player: client.player }, playerId);
      return;
    }

    // Live real-time ability / Devil Fruit / Haki VFX relay to players in the SAME zone!
    if (type === 'player:skill') {
      const now = Date.now();
      if (now - client.lastSkillAt < 110) return;
      client.lastSkillAt = now;
      const sk = (msg.skill || {}) as Record<string, unknown>;
      const zoneId = client.player.zoneId;
      const ev = {
        playerId,
        playerName: client.player.name,
        zoneId,
        skillId: safeText(sk.skillId, 40) || 'skill',
        kind: safeText(sk.kind, 32) || 'air_slash',
        x: safeNum(sk.x, client.player.x, -200, 8000),
        y: safeNum(sk.y, client.player.y, -200, 2000),
        facing: Number(sk.facing) === -1 ? -1 : 1,
        color: safeText(sk.color, 20) || '#38bdf8',
        secondaryColor: sk.secondaryColor ? safeText(sk.secondaryColor, 20) : undefined,
        accentColor: sk.accentColor ? safeText(sk.accentColor, 20) : undefined,
        radius: safeNum(sk.radius, 110, 20, 480),
        label: sk.label ? safeText(sk.label, 36) : undefined,
        masteryLevel: sk.masteryLevel !== undefined ? safeNum(sk.masteryLevel, 1, 1, 20) : 1,
        isAwk: Boolean(sk.isAwk),
        isProjectile: Boolean(sk.isProjectile),
        multiHit: sk.multiHit !== undefined ? safeNum(sk.multiHit, 1, 1, 6) : 1,
        isRoom: Boolean(sk.isRoom),
        isMeteors: Boolean(sk.isMeteors),
        isAoe: Boolean(sk.isAoe),
      };
      for (const [cid, c] of clients) {
        if (cid === playerId) continue;
        if (c.player.zoneId === zoneId) {
          deliver(c, { type: 'player:skill', event: ev });
        }
      }
      return;
    }

    if (type === 'player:emote') {
      const emote = safeText(msg.emote, 8);
      if (!emote) return;
      client.player.emote = emote;
      client.player.emoteUntil = Date.now() + 2800;
      broadcast({ type: 'player:emote', id: playerId, emote });
      return;
    }

    if (type === 'chat:send') {
      const text = safeText(msg.text, 220);
      if (!text) return;
      const rawChannel = String(msg.channel || 'global');
      const channel: ChatMessage['channel'] =
        rawChannel === 'zona' || rawChannel === 'grupo' ? rawChannel : 'global';
      const chatMsg: ChatMessage = {
        id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        channel,
        senderId: playerId,
        senderName: client.player.name,
        senderClass: client.player.classId,
        senderLevel: client.player.level,
        zoneId: channel === 'zona' ? client.player.zoneId : undefined,
        text,
        ts: Date.now(),
      };

      if (channel === 'global') {
        chatHistory.push(chatMsg);
        if (chatHistory.length > 60) chatHistory.splice(0, chatHistory.length - 60);
        broadcast({ type: 'chat:msg', msg: chatMsg });
      } else if (channel === 'zona') {
        const z = client.player.zoneId;
        for (const c of clients.values()) {
          if (c.player.zoneId === z) deliver(c, { type: 'chat:msg', msg: chatMsg });
        }
      } else if (channel === 'grupo') {
        const pid = client.player.partyId;
        if (!pid) {
          deliver(client, { type: 'server:notice', text: 'No estás en ningún grupo.' });
          return;
        }
        const party = parties.get(pid);
        if (!party) return;
        for (const mid of party.memberIds) {
          const c = clients.get(mid);
          if (c) deliver(c, { type: 'chat:msg', msg: chatMsg });
        }
      }
      return;
    }

    // Parties (Grupos)
    if (type === 'party:invite') {
      const targetId = safeText(msg.targetId, 48);
      const target = clients.get(targetId);
      if (!target || targetId === playerId) return;
      deliver(target, {
        type: 'party:invite',
        fromId: playerId,
        fromName: client.player.name,
        fromLevel: client.player.level,
      });
      deliver(client, { type: 'server:notice', text: `Invitación de grupo enviada a ${target.player.name}.` });
      return;
    }

    if (type === 'party:respond') {
      const fromId = safeText(msg.fromId, 48);
      const accept = Boolean(msg.accept);
      const inviter = clients.get(fromId);
      if (!inviter) return;
      if (!accept) {
        deliver(inviter, { type: 'server:notice', text: `${client.player.name} rechazó tu invitación de grupo.` });
        return;
      }
      removeFromParty(playerId);
      let party: PartyRecord | undefined = inviter.player.partyId ? parties.get(inviter.player.partyId) : undefined;
      if (!party) {
        const pid = `party_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        party = { id: pid, leaderId: inviter.player.id, memberIds: [inviter.player.id] };
        parties.set(pid, party);
        inviter.player.partyId = pid;
      }
      if (party.memberIds.length >= 4) {
        deliver(client, { type: 'server:notice', text: 'El grupo ya está lleno (máx. 4 jugadores).' });
        return;
      }
      if (!party.memberIds.includes(playerId)) {
        party.memberIds.push(playerId);
      }
      client.player.partyId = party.id;
      broadcastParty(party);
      broadcast({ type: 'player:updated', player: inviter.player });
      broadcast({ type: 'player:updated', player: client.player });
      return;
    }

    if (type === 'party:leave') {
      removeFromParty(playerId);
      broadcast({ type: 'player:updated', player: client.player });
      return;
    }

    // Server-authoritative Special World Events (combat zones ONLY)
    if (type === 'event:hit') {
      const eventId = safeText(msg.eventId, 80);
      const ev = worldEvents.get(eventId);
      if (!ev || !ev.active || ev.kind === 'excursion') return;
      if (client.player.zoneId !== ev.zoneId) return;
      const rawDmg = Math.max(1, Math.min(2500, Math.round(safeNum(msg.damage, 10, 1, 2500))));
      const resistMult = ev.kind === 'world_boss' ? 0.65 : 0.8;
      const dmgCap = ev.kind === 'world_boss' ? 1600 : 1800;
      const dmg = Math.max(1, Math.min(dmgCap, Math.round(rawDmg * resistMult)));
      ev.participants.add(playerId);
      ev.hp = Math.max(0, ev.hp - dmg);
      if (ev.hp <= 0) {
        ev.active = false;
        const payloadBase = {
          type: 'event:completed',
          eventId: ev.id,
          kind: ev.kind,
          title: ev.title,
          zoneName: ev.zoneName,
          rewardBerries: ev.rewardBerries,
          rewardRubies: ev.rewardRubies,
          rewardExp: ev.rewardExp,
        };
        for (const [cid, c] of clients) {
          deliver(c, { ...payloadBase, wonReward: ev.participants.has(cid) });
        }
        worldEvents.delete(eventId);
        // Next One Piece World Boss keeps the 20-minute rotation schedule
        broadcast({
          type: 'events:update',
          events: getSerializedEvents(),
          nextWorldBoss: getNextWorldBossInfo(),
        });
        ensureEvents();
      } else {
        broadcast({
          type: 'events:update',
          events: getSerializedEvents(),
          nextWorldBoss: getNextWorldBossInfo(),
        });
      }
      return;
    }

    if (type === 'event:claim') {
      const eventId = safeText(msg.eventId, 80);
      const ev = worldEvents.get(eventId);
      if (!ev || !ev.active || ev.kind !== 'excursion') return;
      if (client.player.zoneId !== ev.zoneId) return;
      if (ev.claimedIds.has(playerId)) {
        deliver(client, { type: 'server:notice', text: 'Ya reclamaste el cofre de esta excursión.' });
        return;
      }
      ev.claimedIds.add(playerId);
      ev.participants.add(playerId);
      deliver(client, {
        type: 'event:claim_ok',
        eventId: ev.id,
        title: ev.title,
        berries: ev.rewardBerries,
        rubies: ev.rewardRubies,
        exp: ev.rewardExp,
      });
      broadcast({
        type: 'events:update',
        events: getSerializedEvents(),
        nextWorldBoss: getNextWorldBossInfo(),
      });
      return;
    }

    if (type === 'crew:create') {
      const name = safeText(msg.name, 28);
      const motto = safeText(msg.motto, 80) || 'Rumbo al tesoro del Gran Mar';
      const emb = (msg.emblem || {}) as Record<string, unknown>;
      if (name.length < 3) {
        deliver(client, { type: 'server:notice', text: 'El nombre de la tripulación debe tener al menos 3 letras.' });
        return;
      }
      const id = `crew_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const crew: CrewRecord = {
        id,
        name,
        motto,
        emblem: {
          bg: safeText(emb.bg, 16) || '#0f172a',
          symbol: safeText(emb.symbol, 20) || 'calavera',
          border: safeText(emb.border, 16) || '#eab308',
        },
        captainId: playerId,
        captainName: client.player.name,
        members: [
          {
            id: playerId,
            name: client.player.name,
            classId: client.player.classId,
            level: client.player.level,
            bounty: client.player.bounty,
            rank: 'Capitán',
          },
        ],
        treasuryBerries: 0,
        treasuryRubies: 0,
        messages: [
          {
            id: `sys_${Date.now()}`,
            senderName: 'Tripulación',
            text: `${client.player.name} fundó la banda pirata ${name}.`,
            ts: Date.now(),
          },
        ],
      };
      crews.set(id, crew);
      client.player.crewId = id;
      client.player.crewName = name;
      broadcastCrew(crew);
      broadcast({ type: 'player:updated', player: client.player });
      return;
    }

    if (type === 'crew:join') {
      const crewId = safeText(msg.crewId, 60);
      const crew = crews.get(crewId);
      if (!crew) return;
      if (!crew.members.some((m) => m.id === playerId)) {
        crew.members.push({
          id: playerId,
          name: client.player.name,
          classId: client.player.classId,
          level: client.player.level,
          bounty: client.player.bounty,
          rank: 'Tripulante',
        });
        crew.messages.push({
          id: `sys_${Date.now()}`,
          senderName: 'Tripulación',
          text: `${client.player.name} se unió a la tripulación.`,
          ts: Date.now(),
        });
      }
      client.player.crewId = crew.id;
      client.player.crewName = crew.name;
      broadcastCrew(crew);
      broadcast({ type: 'player:updated', player: client.player });
      return;
    }

    if (type === 'crew:leave') {
      const crewId = client.player.crewId;
      if (!crewId) return;
      const crew = crews.get(crewId);
      client.player.crewId = null;
      client.player.crewName = null;
      if (crew) {
        crew.members = crew.members.filter((m) => m.id !== playerId);
        if (crew.members.length === 0) {
          crews.delete(crewId);
        } else {
          if (crew.captainId === playerId) {
            crew.captainId = crew.members[0].id;
            crew.captainName = crew.members[0].name;
            crew.members[0].rank = 'Capitán';
          }
          broadcastCrew(crew);
        }
      }
      deliver(client, { type: 'crew:update', crew: null });
      broadcast({ type: 'crew:list', crews: getCrewSummaries() });
      broadcast({ type: 'player:updated', player: client.player });
      return;
    }

    if (type === 'crew:chat') {
      const crewId = client.player.crewId;
      const text = safeText(msg.text, 220);
      if (!crewId || !text) return;
      const crew = crews.get(crewId);
      if (!crew) return;
      crew.messages.push({
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        senderName: client.player.name,
        text,
        ts: Date.now(),
      });
      if (crew.messages.length > 50) crew.messages = crew.messages.slice(-50);
      broadcastCrew(crew);
      return;
    }

    if (type === 'crew:deposit') {
      const crewId = client.player.crewId;
      if (!crewId) return;
      const crew = crews.get(crewId);
      if (!crew) return;
      const berries = Math.round(safeNum(msg.berries, 0, 0, 1000000));
      const rubies = Math.round(safeNum(msg.rubies, 0, 0, 10000));
      if (berries <= 0 && rubies <= 0) return;
      crew.treasuryBerries += berries;
      crew.treasuryRubies += rubies;
      crew.messages.push({
        id: `dep_${Date.now()}`,
        senderName: 'Cofre',
        text: `${client.player.name} aportó ${berries} Berries${rubies > 0 ? ` y ${rubies} Rubíes` : ''}.`,
        ts: Date.now(),
      });
      broadcastCrew(crew);
      return;
    }

    if (type === 'crew:withdraw') {
      const crewId = client.player.crewId;
      if (!crewId) return;
      const crew = crews.get(crewId);
      if (!crew || crew.captainId !== playerId) return;
      const berries = Math.min(crew.treasuryBerries, Math.round(safeNum(msg.berries, 0, 0, 1000000)));
      if (berries <= 0) return;
      crew.treasuryBerries -= berries;
      crew.messages.push({
        id: `wdr_${Date.now()}`,
        senderName: 'Cofre',
        text: `Capitán ${client.player.name} retiró ${berries} Berries del tesoro.`,
        ts: Date.now(),
      });
      deliver(client, { type: 'crew:withdraw_ok', berries });
      broadcastCrew(crew);
      return;
    }

    // PvP 1v1 Duel
    if (type === 'duel:request') {
      const targetId = safeText(msg.targetId, 48);
      const target = clients.get(targetId);
      if (!target || targetId === playerId) return;
      if (client.player.zoneId !== target.player.zoneId) {
        deliver(client, { type: 'server:notice', text: `Debes estar en la misma zona que ${target.player.name} para retarlo a duelo.` });
        return;
      }
      if (client.player.inDuelWith || target.player.inDuelWith) {
        deliver(client, { type: 'server:notice', text: 'Uno de los dos ya está en un duelo activo.' });
        return;
      }
      deliver(target, {
        type: 'duel:invite',
        fromId: playerId,
        fromName: client.player.name,
        fromLevel: client.player.level,
      });
      deliver(client, { type: 'server:notice', text: `Reto de duelo enviado a ${target.player.name}.` });
      return;
    }

    if (type === 'duel:respond') {
      const fromId = safeText(msg.fromId, 48);
      const accept = Boolean(msg.accept);
      const challenger = clients.get(fromId);
      if (!challenger) return;
      if (!accept) {
        deliver(challenger, { type: 'server:notice', text: `${client.player.name} rechazó tu reto de duelo.` });
        return;
      }
      if (challenger.player.zoneId !== client.player.zoneId) {
        deliver(client, { type: 'server:notice', text: 'Ya no están en la misma zona para iniciar el duelo.' });
        return;
      }
      if (challenger.player.inDuelWith || client.player.inDuelWith) return;
      const key = [fromId, playerId].sort().join(':');
      activeDuels.set(key, { aId: fromId, bId: playerId });
      challenger.player.inDuelWith = playerId;
      client.player.inDuelWith = fromId;
      deliver(challenger, {
        type: 'duel:start',
        opponentId: playerId,
        opponentName: client.player.name,
        opponentHp: client.player.hp,
        opponentMaxHp: client.player.maxHp,
      });
      deliver(client, {
        type: 'duel:start',
        opponentId: fromId,
        opponentName: challenger.player.name,
        opponentHp: challenger.player.hp,
        opponentMaxHp: challenger.player.maxHp,
      });
      broadcast({ type: 'player:updated', player: challenger.player });
      broadcast({ type: 'player:updated', player: client.player });
      return;
    }

    if (type === 'duel:hit') {
      const targetId = client.player.inDuelWith;
      if (!targetId) return;
      const target = clients.get(targetId);
      if (!target || target.player.zoneId !== client.player.zoneId) return;
      const dmg = Math.round(safeNum(msg.damage, 10, 1, 8000));
      const skillLabel = msg.skillLabel ? safeText(msg.skillLabel, 30) : undefined;
      deliver(target, {
        type: 'duel:damage',
        fromId: playerId,
        amount: dmg,
        fromName: client.player.name,
        skillLabel,
      });
      return;
    }

    if (type === 'duel:end') {
      endDuelForPlayer(playerId, true);
      broadcast({ type: 'player:updated', player: client.player });
      return;
    }

    // Secure 2-Player Trading
    if (type === 'trade:request') {
      const targetId = safeText(msg.targetId, 48);
      const target = clients.get(targetId);
      if (!target || targetId === playerId) return;
      deliver(target, {
        type: 'trade:invite',
        fromId: playerId,
        fromName: client.player.name,
      });
      return;
    }

    if (type === 'trade:respond') {
      const fromId = safeText(msg.fromId, 48);
      const accept = Boolean(msg.accept);
      const fromClient = clients.get(fromId);
      if (!fromClient) return;
      if (!accept) {
        deliver(fromClient, { type: 'server:notice', text: `${client.player.name} rechazó el intercambio.` });
        return;
      }
      const id = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const trade: TradeRecord = {
        id,
        aId: fromId,
        bId: playerId,
        offers: {
          [fromId]: { berries: 0, items: [], locked: false, confirmed: false },
          [playerId]: { berries: 0, items: [], locked: false, confirmed: false },
        },
      };
      trades.set(id, trade);
      deliver(fromClient, {
        type: 'trade:open',
        tradeId: id,
        partnerId: playerId,
        partnerName: client.player.name,
        myOffer: trade.offers[fromId],
        partnerOffer: trade.offers[playerId],
      });
      deliver(client, {
        type: 'trade:open',
        tradeId: id,
        partnerId: fromId,
        partnerName: fromClient.player.name,
        myOffer: trade.offers[playerId],
        partnerOffer: trade.offers[fromId],
      });
      return;
    }

    if (type === 'trade:update') {
      const tradeId = safeText(msg.tradeId, 60);
      const trade = trades.get(tradeId);
      if (!trade || (trade.aId !== playerId && trade.bId !== playerId)) return;
      const otherId = trade.aId === playerId ? trade.bId : trade.aId;
      const otherClient = clients.get(otherId);
      const rawOffer = (msg.offer || {}) as Record<string, unknown>;
      trade.offers[playerId] = {
        berries: Math.max(0, Math.round(safeNum(rawOffer.berries, 0, 0, 5000000))),
        items: Array.isArray(rawOffer.items) ? rawOffer.items.slice(0, 6) : [],
        locked: Boolean(rawOffer.locked),
        confirmed: Boolean(rawOffer.confirmed),
      };
      if (!trade.offers[playerId].locked) {
        trade.offers[playerId].confirmed = false;
        trade.offers[otherId].confirmed = false;
      }
      const aC = clients.get(trade.aId);
      const bC = clients.get(trade.bId);
      if (
        trade.offers[trade.aId].confirmed &&
        trade.offers[trade.bId].confirmed &&
        trade.offers[trade.aId].locked &&
        trade.offers[trade.bId].locked
      ) {
        deliver(aC, {
          type: 'trade:complete',
          tradeId,
          give: trade.offers[trade.aId],
          receive: trade.offers[trade.bId],
        });
        deliver(bC, {
          type: 'trade:complete',
          tradeId,
          give: trade.offers[trade.bId],
          receive: trade.offers[trade.aId],
        });
        trades.delete(tradeId);
      } else {
        deliver(client, {
          type: 'trade:sync',
          tradeId,
          myOffer: trade.offers[playerId],
          partnerOffer: trade.offers[otherId],
        });
        deliver(otherClient, {
          type: 'trade:sync',
          tradeId,
          myOffer: trade.offers[otherId],
          partnerOffer: trade.offers[playerId],
        });
      }
      return;
    }

    if (type === 'trade:cancel') {
      const tradeId = safeText(msg.tradeId, 60);
      const trade = trades.get(tradeId);
      if (!trade) return;
      const aC = clients.get(trade.aId);
      const bC = clients.get(trade.bId);
      deliver(aC, { type: 'trade:cancelled', tradeId });
      deliver(bC, { type: 'trade:cancelled', tradeId });
      trades.delete(tradeId);
    }
  }

  // Real HTTP fallback endpoints sharing the exact same server-authoritative state as WebSockets
  app.post('/api/online/sync', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawPlayer = (body.player || {}) as Record<string, unknown>;
    const id = safeText(body.playerId || rawPlayer.id, 48);
    if (!id) {
      res.status(400).json({ ok: false, error: 'missing_player_id' });
      return;
    }
    const isJoin = Boolean(body.init) || !clients.has(id);
    let client = clients.get(id) || null;
    if (isJoin) {
      client = upsertClientJoin({ ...rawPlayer, id }, null, 'http');
    } else if (client) {
      if (client.ws && client.ws.readyState === WebSocket.OPEN) {
        client.transport = 'ws';
      } else {
        client.transport = 'http';
      }
      client.isAlive = true;
      if (body.state && typeof body.state === 'object') {
        applyStatePatch(client, body.state as Record<string, unknown>);
        broadcast({ type: 'player:updated', player: client.player }, id);
      } else {
        client.player.lastSeen = Date.now();
      }
    }
    if (!client) {
      res.status(400).json({ ok: false, error: 'join_failed' });
      return;
    }
    const drained = client.outbox.splice(0, client.outbox.length);
    const others = Array.from(clients.values())
      .filter((c) => c.player.id !== id)
      .map((c) => c.player);
    const myCrew = client.player.crewId ? crews.get(client.player.crewId) || null : null;
    const myParty = client.player.partyId ? serializeParty(parties.get(client.player.partyId) || null) : null;
    res.json({
      ok: true,
      init: isJoin ? buildWorldInitPayload(id) : null,
      players: others,
      events: getSerializedEvents(),
      nextWorldBoss: getNextWorldBossInfo(),
      myCrew,
      myParty,
      messages: drained,
      onlinePlayers: clients.size,
      serverNow: Date.now(),
    });
  });

  app.post('/api/online/action', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const id = safeText(body.playerId, 48);
    const msg = (body.msg || {}) as Record<string, unknown>;
    if (!id || !msg.type) {
      res.status(400).json({ ok: false });
      return;
    }
    if (!clients.has(id) && body.player && typeof body.player === 'object') {
      upsertClientJoin({ ...(body.player as Record<string, unknown>), id }, null, 'http');
    }
    const client = clients.get(id);
    if (!client) {
      res.status(404).json({ ok: false });
      return;
    }
    handleClientMessage(id, msg);
    const drained = client.outbox.splice(0, client.outbox.length);
    res.json({ ok: true, messages: drained });
  });

  app.post('/api/online/leave', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const id = safeText(body.playerId, 48);
    if (id) {
      const c = clients.get(id);
      if (c && (!c.ws || c.ws.readyState !== WebSocket.OPEN)) {
        cleanupClient(id, null);
      }
    }
    res.json({ ok: true });
  });

  // Heartbeat to remove dead/ghost connections cleanly (WS & HTTP fallback)
  const heartbeatInterval = setInterval(() => {
    const now = Date.now();
    for (const [id, c] of clients) {
      const age = now - c.player.lastSeen;
      if (c.ws && c.ws.readyState === WebSocket.OPEN) {
        if (!c.isAlive && age > 45000) {
          try {
            c.ws.terminate();
          } catch {
            // ignore
          }
          cleanupClient(id, c.ws);
          continue;
        }
        c.isAlive = false;
        try {
          c.ws.ping();
        } catch {
          cleanupClient(id, c.ws);
        }
      } else {
        // HTTP fallback client: remove if no poll for > 28s
        if (age > 28000) {
          cleanupClient(id, null);
        }
      }
    }
  }, 15000);
  wss.on('close', () => clearInterval(heartbeatInterval));

  wss.on('connection', (ws) => {
    let playerId: string | null = null;

    ws.on('error', () => {
      if (playerId) cleanupClient(playerId, ws);
    });

    ws.on('pong', () => {
      if (playerId) {
        const c = clients.get(playerId);
        if (c && c.ws === ws) {
          c.isAlive = true;
          c.player.lastSeen = Date.now();
        }
      }
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      const type = String(msg.type || '');
      if (type === 'player:join') {
        const p = (msg.player || {}) as Record<string, unknown>;
        const record = upsertClientJoin(p, ws, 'ws');
        if (!record) return;
        playerId = record.player.id;
        const init = buildWorldInitPayload(playerId);
        if (init) sendJson(ws, init);
        if (record.outbox.length > 0) {
          for (const pending of record.outbox.splice(0, record.outbox.length)) {
            sendJson(ws, pending);
          }
        }
        return;
      }

      if (!playerId) return;
      const client = clients.get(playerId);
      if (!client || client.ws !== ws) return;
      handleClientMessage(playerId, msg);
    });

    ws.on('close', () => {
      if (playerId) {
        cleanupClient(playerId, ws);
      }
    });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Gran Mar server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
