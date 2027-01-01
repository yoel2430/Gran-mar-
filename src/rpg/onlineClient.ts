import type {
  ChatChannel,
  ChatMessage,
  CrewFull,
  CrewSummary,
  NextWorldBossInfo,
  PartyState,
  RemotePlayerState,
  RemoteSkillEvent,
  TradeOfferPayload,
  WorldEventState,
  ZoneId,
} from './types';

export type OnlineTransport = 'ws' | 'http';
const RENDER_HTTP = window.location.hostname.endsWith('onrender.com') || window.location.hostname === 'localhost' ? '' : 'https://onrender.com';
const RENDER_WS = window.location.hostname.endsWith('onrender.com') || window.location.hostname === 'localhost' ? `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws` : 'wss://https://onrender.com';


export interface OnlineCallbacks {
  onConnection: (connected: boolean, transport?: OnlineTransport) => void;
  onWorldInit: (data: {
    players: RemotePlayerState[];
    crews: CrewSummary[];
    myCrew: CrewFull | null;
    events: WorldEventState[];
    nextWorldBoss?: NextWorldBossInfo | null;
    chatHistory: ChatMessage[];
    myParty: PartyState | null;
    serverNow?: number;
  }) => void;
  onPlayerUpdated: (player: RemotePlayerState) => void;
  onPlayersReplace?: (players: RemotePlayerState[]) => void;
  onServerNow?: (serverNow: number) => void;
  onPlayerLeft: (id: string) => void;
  onPlayerEmote: (id: string, emote: string) => void;
  onPlayerSkill?: (event: RemoteSkillEvent) => void;
  onChatMsg: (msg: ChatMessage) => void;
  onPartySync: (party: PartyState | null) => void;
  onPartyInvite: (data: { fromId: string; fromName: string; fromLevel: number }) => void;
  onEventsUpdate: (events: WorldEventState[], nextWorldBoss?: NextWorldBossInfo | null) => void;
  onEventCompleted: (data: {
    eventId: string;
    kind: WorldEventState['kind'];
    title: string;
    zoneName: string;
    rewardBerries: number;
    rewardRubies: number;
    rewardExp: number;
    wonReward: boolean;
  }) => void;
  onEventClaimOk: (data: {
    eventId: string;
    title: string;
    berries: number;
    rubies: number;
    exp: number;
  }) => void;
  onCrewList: (crews: CrewSummary[]) => void;
  onCrewUpdate: (crew: CrewFull | null) => void;
  onDuelInvite: (data: { fromId: string; fromName: string; fromLevel: number }) => void;
  onDuelStart: (data: { opponentId: string; opponentName: string; opponentHp: number; opponentMaxHp: number }) => void;
  onDuelDamage: (data: { fromId?: string; amount: number; fromName: string; skillLabel?: string }) => void;
  onDuelEnded: (data: { winnerName: string; won: boolean }) => void;
  onTradeInvite: (data: { fromId: string; fromName: string }) => void;
  onTradeOpen: (data: { tradeId: string; partnerId: string; partnerName: string; myOffer: TradeOfferPayload; partnerOffer: TradeOfferPayload }) => void;
  onTradeSync: (data: { tradeId: string; myOffer: TradeOfferPayload; partnerOffer: TradeOfferPayload }) => void;
  onTradeComplete: (data: { tradeId: string; give: TradeOfferPayload; receive: TradeOfferPayload }) => void;
  onTradeCancelled: (tradeId: string) => void;
  onNotice: (text: string) => void;
}

export class OnlineClient {
  private ws: WebSocket | null = null;
  private cb: OnlineCallbacks;
  private closedByUser = false;
  private reconnectAttempt = 0;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private httpBootTimer: number | null = null;
  private httpPollTimer: number | null = null;
  private httpPolling = false;
  private httpSyncInFlight = false;
  private httpConnected = false;
  private httpFailCount = 0;
  private wsConnected = false;
  private pendingState: Record<string, unknown> | null = null;
  private lastJoinPayload: Record<string, unknown> | null = null;
  private hasWorldInit = false;

  constructor(cb: OnlineCallbacks) {
    this.cb = cb;
  }

  private get playerId(): string {
    return String(this.lastJoinPayload?.id || '');
  }

  private reportConnection() {
    if (this.wsConnected) {
      this.cb.onConnection(true, 'ws');
    } else if (this.httpConnected) {
      this.cb.onConnection(true, 'http');
    } else {
      this.cb.onConnection(false);
    }
  }

  public connect(joinPlayer: Record<string, unknown>) {
    this.lastJoinPayload = { ...joinPlayer };
    this.closedByUser = false;
    this.hasWorldInit = false;
    this.httpFailCount = 0;
    // Start both WebSocket and HTTP sync immediately so the player is live on frame 1 with zero wait!
    this.openSocket();
    this.startHttpPolling(true);
  }

  public forceReconnect() {
    if (this.closedByUser || !this.lastJoinPayload) return;
    this.reconnectAttempt = 0;
    this.httpFailCount = 0;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.openSocket();
    this.startHttpPolling(!this.hasWorldInit);
  }

  private openSocket() {
    if (this.closedByUser) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    let ws: WebSocket;
    try {
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const url = (window.location.hostname.endsWith('onrender.com') || window.location.hostname === 'localhost' ? `${proto}://${window.location.host}/ws` : 'wss://https://onrender.com');
      ws = new WebSocket(url);
    } catch {
      this.startHttpPolling(!this.hasWorldInit);
      this.scheduleWsRetry();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.closedByUser || this.ws !== ws) {
        try {
          ws.close();
        } catch {
          // ignore
        }
        return;
      }
      this.reconnectAttempt = 0;
      this.wsConnected = true;
      this.stopHttpPolling();
      if (this.httpBootTimer !== null) {
        window.clearTimeout(this.httpBootTimer);
        this.httpBootTimer = null;
      }
      this.reportConnection();
      if (this.lastJoinPayload) {
        this.sendRawWs({ type: 'player:join', player: this.lastJoinPayload });
      }
      this.startPingLoop();
    };

    ws.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      this.dispatch(msg);
    };

    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
      this.wsConnected = false;
      this.stopPingLoop();
      if (!this.closedByUser) {
        // Keep the session seamlessly alive via HTTP sync while WS reconnects in the background
        this.startHttpPolling(!this.hasWorldInit);
        if (this.httpConnected) this.reportConnection();
        this.scheduleWsRetry();
      } else {
        this.httpConnected = false;
        this.reportConnection();
      }
    };

    ws.onerror = () => {
      // onclose handles fallback + reconnect
    };
  }

  private scheduleWsRetry() {
    if (this.closedByUser || this.reconnectTimer !== null) return;
    const delay = Math.min(10000, 1200 * Math.pow(1.5, this.reconnectAttempt++));
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket();
    }, delay);
  }

  private startPingLoop() {
    this.stopPingLoop();
    this.pingTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.sendRawWs({ type: 'ping' });
      }
    }, 10000);
  }

  private stopPingLoop() {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private startHttpPolling(immediateInit = false) {
    if (this.closedByUser) return;
    if (!this.httpPolling) {
      this.httpPolling = true;
      void this.runHttpSync(immediateInit || !this.hasWorldInit);
      this.httpPollTimer = window.setInterval(() => {
        if (this.closedByUser || this.wsConnected) {
          this.stopHttpPolling();
          return;
        }
        void this.runHttpSync(!this.hasWorldInit);
      }, 420);
    } else if (immediateInit && !this.hasWorldInit) {
      void this.runHttpSync(true);
    }
  }

  private stopHttpPolling() {
    this.httpPolling = false;
    if (this.httpPollTimer !== null) {
      window.clearInterval(this.httpPollTimer);
      this.httpPollTimer = null;
    }
  }

  private async runHttpSync(init: boolean) {
    if (this.closedByUser || this.httpSyncInFlight || !this.playerId) return;
    this.httpSyncInFlight = true;
    const statePatch = this.pendingState;
    this.pendingState = null;
    try {
      const res = await fetch((window.location.hostname.endsWith('onrender.com') || window.location.hostname === 'localhost' ? '/api/online/sync' : 'https://onrender.com'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          playerId: this.playerId,
          init: init && !this.hasWorldInit,
          player: this.lastJoinPayload,
          state: statePatch || undefined,
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        ok?: boolean;
        init?: Record<string, unknown> | null;
        players?: RemotePlayerState[];
        events?: WorldEventState[];
        nextWorldBoss?: NextWorldBossInfo | null;
        myCrew?: CrewFull | null;
        myParty?: PartyState | null;
        serverNow?: number;
        messages?: Record<string, unknown>[];
      };
      if (this.closedByUser) return;
      if (data.ok) {
        this.httpFailCount = 0;
        if (!this.httpConnected) {
          this.httpConnected = true;
          this.reportConnection();
        }
        if (typeof data.serverNow === 'number') {
          this.cb.onServerNow?.(data.serverNow);
        }
        if (data.init && !this.hasWorldInit) {
          this.dispatch(data.init);
        } else {
          if (Array.isArray(data.players)) {
            const sanitized = data.players
              .filter((rp) => rp.id !== this.playerId)
              .map((rp) => ({
                ...rp,
                disciple: rp.isFused || rp.disciple?.mode === 'HIDE' ? null : (rp.disciple ?? null),
                isFused: Boolean(rp.isFused),
              }));
            if (this.cb.onPlayersReplace) {
              this.cb.onPlayersReplace(sanitized);
            } else {
              for (const rp of sanitized) this.cb.onPlayerUpdated(rp);
            }
          }
          if (Array.isArray(data.events)) {
            this.cb.onEventsUpdate(data.events, data.nextWorldBoss ?? null);
          }
          if (data.myParty !== undefined) {
            this.cb.onPartySync(data.myParty || null);
          }
          if (data.myCrew !== undefined) {
            this.cb.onCrewUpdate(data.myCrew || null);
          }
        }
        if (Array.isArray(data.messages)) {
          for (const m of data.messages) {
            this.dispatch(m);
          }
        }
      }
    } catch {
      this.httpFailCount += 1;
      if (!this.wsConnected && this.httpConnected && this.httpFailCount >= 3) {
        this.httpConnected = false;
        this.reportConnection();
      }
      if (statePatch && !this.pendingState) {
        this.pendingState = statePatch;
      }
    } finally {
      this.httpSyncInFlight = false;
    }
  }

  private async sendHttpAction(payload: Record<string, unknown>) {
    if (this.closedByUser || !this.playerId) return;
    try {
      const res = await fetch((window.location.hostname.endsWith('onrender.com') || window.location.hostname === 'localhost' ? '/api/online/action' : 'https://onrender.com'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: this.playerId,
          player: this.lastJoinPayload,
          msg: payload,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; messages?: Record<string, unknown>[] };
      if (data.ok && !this.httpConnected && !this.wsConnected) {
        this.httpConnected = true;
        this.reportConnection();
      }
      if (Array.isArray(data.messages)) {
        for (const m of data.messages) {
          this.dispatch(m);
        }
      }
    } catch {
      // ignore transient network error
    }
  }

  public disconnect() {
    this.closedByUser = true;
    const pid = this.playerId;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.httpBootTimer !== null) {
      window.clearTimeout(this.httpBootTimer);
      this.httpBootTimer = null;
    }
    this.stopPingLoop();
    this.stopHttpPolling();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.wsConnected = false;
    this.httpConnected = false;
    if (pid && typeof navigator !== 'undefined' && navigator.sendBeacon) {
      try {
        const blob = new Blob([JSON.stringify({ playerId: pid })], { type: 'application/json' });
        navigator.sendBeacon((window.location.hostname.endsWith('onrender.com') || window.location.hostname === 'localhost' ? '/api/online/leave' : 'https://onrender.com'), blob);
      } catch {
        // ignore
      }
    }
  }

  private sendRawWs(payload: Record<string, unknown>): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  private send(payload: Record<string, unknown>) {
    if (this.sendRawWs(payload)) return;
    if (payload.type === 'player:state' && payload.state && typeof payload.state === 'object') {
      this.pendingState = { ...(this.pendingState || {}), ...(payload.state as Record<string, unknown>) };
      if (!this.httpPolling && !this.closedByUser) {
        this.startHttpPolling(!this.hasWorldInit);
      }
      return;
    }
    void this.sendHttpAction(payload);
  }

  private dispatch(msg: Record<string, unknown>) {
    switch (String(msg.type || '')) {
      case 'pong':
        break;
      case 'world:init': {
        this.hasWorldInit = true;
        const players = ((msg.players as RemotePlayerState[]) || []).map((rp) => ({
          ...rp,
          disciple: rp.isFused || rp.disciple?.mode === 'HIDE' ? null : (rp.disciple ?? null),
          isFused: Boolean(rp.isFused),
        }));
        this.cb.onWorldInit({
          players,
          crews: (msg.crews as CrewSummary[]) || [],
          myCrew: (msg.myCrew as CrewFull | null) || null,
          events: (msg.events as WorldEventState[]) || [],
          nextWorldBoss: (msg.nextWorldBoss as NextWorldBossInfo | null) || null,
          chatHistory: (msg.chatHistory as ChatMessage[]) || [],
          myParty: (msg.myParty as PartyState | null) || null,
          serverNow: typeof msg.serverNow === 'number' ? msg.serverNow : undefined,
        });
        break;
      }
      case 'player:updated':
        if (msg.player) {
          const rp = msg.player as RemotePlayerState;
          if (rp.id === this.playerId) break;
          this.cb.onPlayerUpdated({
            ...rp,
            disciple: rp.isFused || rp.disciple?.mode === 'HIDE' ? null : (rp.disciple ?? null),
            isFused: Boolean(rp.isFused),
          });
        }
        break;
      case 'player:left':
        if (msg.id) this.cb.onPlayerLeft(String(msg.id));
        break;
      case 'player:emote':
        if (msg.id && msg.emote) this.cb.onPlayerEmote(String(msg.id), String(msg.emote));
        break;
      case 'player:skill':
        if (msg.event) this.cb.onPlayerSkill?.(msg.event as RemoteSkillEvent);
        break;
      case 'chat:msg':
        if (msg.msg) this.cb.onChatMsg(msg.msg as ChatMessage);
        break;
      case 'party:sync':
        this.cb.onPartySync((msg.party as PartyState | null) || null);
        break;
      case 'party:invite':
        this.cb.onPartyInvite({
          fromId: String(msg.fromId || ''),
          fromName: String(msg.fromName || 'Pirata'),
          fromLevel: Number(msg.fromLevel || 1),
        });
        break;
      case 'events:update':
        this.cb.onEventsUpdate(
          (msg.events as WorldEventState[]) || [],
          (msg.nextWorldBoss as NextWorldBossInfo | null) || undefined,
        );
        break;
      case 'event:completed':
        this.cb.onEventCompleted({
          eventId: String(msg.eventId || ''),
          kind: (msg.kind as WorldEventState['kind']) || 'world_boss',
          title: String(msg.title || 'Evento Mundial'),
          zoneName: String(msg.zoneName || ''),
          rewardBerries: Number(msg.rewardBerries || 0),
          rewardRubies: Number(msg.rewardRubies || 0),
          rewardExp: Number(msg.rewardExp || 0),
          wonReward: Boolean(msg.wonReward),
        });
        break;
      case 'event:claim_ok':
        this.cb.onEventClaimOk({
          eventId: String(msg.eventId || ''),
          title: String(msg.title || 'Excursión'),
          berries: Number(msg.berries || 0),
          rubies: Number(msg.rubies || 0),
          exp: Number(msg.exp || 0),
        });
        break;
      case 'crew:list':
        this.cb.onCrewList((msg.crews as CrewSummary[]) || []);
        break;
      case 'crew:update':
        this.cb.onCrewUpdate((msg.crew as CrewFull | null) || null);
        break;
      case 'duel:invite':
        this.cb.onDuelInvite({
          fromId: String(msg.fromId || ''),
          fromName: String(msg.fromName || 'Rival'),
          fromLevel: Number(msg.fromLevel || 1),
        });
        break;
      case 'duel:start':
        this.cb.onDuelStart({
          opponentId: String(msg.opponentId || ''),
          opponentName: String(msg.opponentName || 'Rival'),
          opponentHp: Number(msg.opponentHp || 100),
          opponentMaxHp: Number(msg.opponentMaxHp || 100),
        });
        break;
      case 'duel:damage':
        this.cb.onDuelDamage({
          fromId: msg.fromId ? String(msg.fromId) : undefined,
          amount: Number(msg.amount || 0),
          fromName: String(msg.fromName || 'Rival'),
          skillLabel: msg.skillLabel ? String(msg.skillLabel) : undefined,
        });
        break;
      case 'duel:ended':
        this.cb.onDuelEnded({
          winnerName: String(msg.winnerName || ''),
          won: Boolean(msg.won),
        });
        break;
      case 'trade:invite':
        this.cb.onTradeInvite({
          fromId: String(msg.fromId || ''),
          fromName: String(msg.fromName || 'Pirata'),
        });
        break;
      case 'trade:open':
        this.cb.onTradeOpen({
          tradeId: String(msg.tradeId || ''),
          partnerId: String(msg.partnerId || ''),
          partnerName: String(msg.partnerName || 'Pirata'),
          myOffer: msg.myOffer as TradeOfferPayload,
          partnerOffer: msg.partnerOffer as TradeOfferPayload,
        });
        break;
      case 'trade:sync':
        this.cb.onTradeSync({
          tradeId: String(msg.tradeId || ''),
          myOffer: msg.myOffer as TradeOfferPayload,
          partnerOffer: msg.partnerOffer as TradeOfferPayload,
        });
        break;
      case 'trade:complete':
        this.cb.onTradeComplete({
          tradeId: String(msg.tradeId || ''),
          give: msg.give as TradeOfferPayload,
          receive: msg.receive as TradeOfferPayload,
        });
        break;
      case 'trade:cancelled':
        this.cb.onTradeCancelled(String(msg.tradeId || ''));
        break;
      case 'server:notice':
        if (msg.text) this.cb.onNotice(String(msg.text));
        break;
    }
  }

  public sendState(state: Record<string, unknown>) {
    if (this.lastJoinPayload) {
      this.lastJoinPayload = { ...this.lastJoinPayload, ...state };
    }
    this.send({ type: 'player:state', state });
  }

  public sendChat(channel: ChatChannel, text: string, zoneId?: ZoneId) {
    this.send({ type: 'chat:send', channel, text, zoneId });
  }

  public sendEmote(emote: string) {
    this.send({ type: 'player:emote', emote });
  }

  public sendSkill(skill: Omit<RemoteSkillEvent, 'playerId' | 'playerName' | 'zoneId'>) {
    this.send({ type: 'player:skill', skill });
  }

  public inviteParty(targetId: string) {
    this.send({ type: 'party:invite', targetId });
  }

  public respondParty(fromId: string, accept: boolean) {
    this.send({ type: 'party:respond', fromId, accept });
  }

  public leaveParty() {
    this.send({ type: 'party:leave' });
  }

  public hitEvent(eventId: string, damage: number) {
    this.send({ type: 'event:hit', eventId, damage });
  }

  public claimEvent(eventId: string) {
    this.send({ type: 'event:claim', eventId });
  }

  public requestDuel(targetId: string) {
    this.send({ type: 'duel:request', targetId });
  }

  public respondDuel(fromId: string, accept: boolean) {
    this.send({ type: 'duel:respond', fromId, accept });
  }

  public duelHit(damage: number, skillLabel?: string) {
    this.send({ type: 'duel:hit', damage, skillLabel });
  }

  public duelEnd() {
    this.send({ type: 'duel:end' });
  }

  public requestTrade(targetId: string) {
    this.send({ type: 'trade:request', targetId });
  }

  public respondTrade(fromId: string, accept: boolean) {
    this.send({ type: 'trade:respond', fromId, accept });
  }

  public updateTrade(tradeId: string, offer: TradeOfferPayload) {
    this.send({ type: 'trade:update', tradeId, offer });
  }

  public cancelTrade(tradeId: string) {
    this.send({ type: 'trade:cancel', tradeId });
  }

  public createCrew(name: string, motto: string, emblem: { bg: string; symbol: string; border: string }) {
    this.send({ type: 'crew:create', name, motto, emblem });
  }

  public joinCrew(crewId: string) {
    this.send({ type: 'crew:join', crewId });
  }

  public leaveCrew() {
    this.send({ type: 'crew:leave' });
  }

  public crewChat(text: string) {
    this.send({ type: 'crew:chat', text });
  }

  public depositCrew(berries: number, rubies: number) {
    this.send({ type: 'crew:deposit', berries, rubies });
  }
}
