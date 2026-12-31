import type {
  ChatChannel,
  ChatMessage,
  CrewFull,
  CrewSummary,
  PartyState,
  RemotePlayerState,
  RemoteSkillEvent,
  TradeOfferPayload,
  WorldEventState,
  ZoneId,
} from './types';

export interface OnlineCallbacks {
  onConnection: (connected: boolean) => void;
  onWorldInit: (data: {
    players: RemotePlayerState[];
    crews: CrewSummary[];
    myCrew: CrewFull | null;
    events: WorldEventState[];
    chatHistory: ChatMessage[];
    myParty: PartyState | null;
  }) => void;
  onPlayerUpdated: (player: RemotePlayerState) => void;
  onPlayerLeft: (id: string) => void;
  onPlayerEmote: (id: string, emote: string) => void;
  onPlayerSkill?: (event: RemoteSkillEvent) => void;
  onChatMsg: (msg: ChatMessage) => void;
  onPartySync: (party: PartyState | null) => void;
  onPartyInvite: (data: { fromId: string; fromName: string; fromLevel: number }) => void;
  onEventsUpdate: (events: WorldEventState[]) => void;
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
  private lastJoinPayload: Record<string, unknown> | null = null;

  constructor(cb: OnlineCallbacks) {
    this.cb = cb;
  }

  public connect(joinPlayer: Record<string, unknown>) {
    this.lastJoinPayload = joinPlayer;
    this.closedByUser = false;
    this.openSocket();
  }

  private openSocket() {
    if (this.closedByUser) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${proto}://${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempt = 0;
      this.cb.onConnection(true);
      if (this.lastJoinPayload) {
        this.send({ type: 'player:join', player: this.lastJoinPayload });
      }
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
      this.cb.onConnection(false);
      this.ws = null;
      if (!this.closedByUser) {
        const delay = Math.min(10000, 1000 * Math.pow(1.6, this.reconnectAttempt++));
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), delay);
      }
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };
  }

  public disconnect() {
    this.closedByUser = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private dispatch(msg: Record<string, unknown>) {
    switch (String(msg.type || '')) {
      case 'world:init': {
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
          chatHistory: (msg.chatHistory as ChatMessage[]) || [],
          myParty: (msg.myParty as PartyState | null) || null,
        });
        break;
      }
      case 'player:updated':
        if (msg.player) {
          const rp = msg.player as RemotePlayerState;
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
        this.cb.onEventsUpdate((msg.events as WorldEventState[]) || []);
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
