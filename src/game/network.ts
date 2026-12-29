import { CrewData, PlayerSave, RemotePlayer, TradeOffer } from './types';
import { computeDerivedStats, getPlayerAppearance } from './data';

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

export interface NetworkHandlers {
  onInit: (players: RemotePlayer[], crews: CrewSummary[], myCrew: CrewData | null) => void;
  onPlayerUpdated: (player: RemotePlayer) => void;
  onPlayerLeft: (id: string) => void;
  onCrewUpdate: (crew: CrewData | null) => void;
  onCrewList: (crews: CrewSummary[]) => void;
  onWithdrawOk: (berries: number) => void;
  onNotice: (text: string) => void;
  onDuelInvite: (fromId: string, fromName: string, fromLevel: number) => void;
  onDuelStart: (opponentId: string, opponentName: string, opponentHp: number, opponentMaxHp: number) => void;
  onDuelDamage: (amount: number, fromName: string) => void;
  onDuelEnded: (winnerName: string, won: boolean) => void;
  onTradeInvite: (fromId: string, fromName: string) => void;
  onTradeOpen: (tradeId: string, partnerId: string, partnerName: string, myOffer: TradeOffer, partnerOffer: TradeOffer) => void;
  onTradeSync: (tradeId: string, myOffer: TradeOffer, partnerOffer: TradeOffer) => void;
  onTradeComplete: (tradeId: string, give: TradeOffer, receive: TradeOffer) => void;
  onTradeCancelled: (tradeId: string) => void;
}

export class GameNetwork {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private lastJoinPayload: PlayerSave | null = null;
  private closedManually = false;
  public handlers: NetworkHandlers;

  constructor(handlers: NetworkHandlers) {
    this.handlers = handlers;
  }

  public connect(player: PlayerSave, onShip: boolean) {
    this.closedManually = false;
    this.lastJoinPayload = player;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      if (this.lastJoinPayload) {
        this.sendJoin(this.lastJoinPayload, onShip);
      }
    };

    ws.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      const type = String(msg.type || '');
      switch (type) {
        case 'world:init':
          this.handlers.onInit(
            (msg.players as RemotePlayer[]) || [],
            (msg.crews as CrewSummary[]) || [],
            (msg.myCrew as CrewData | null) || null,
          );
          break;
        case 'player:updated':
          this.handlers.onPlayerUpdated(msg.player as RemotePlayer);
          break;
        case 'player:left':
          this.handlers.onPlayerLeft(String(msg.id));
          break;
        case 'crew:update':
          this.handlers.onCrewUpdate((msg.crew as CrewData | null) || null);
          break;
        case 'crew:list':
          this.handlers.onCrewList((msg.crews as CrewSummary[]) || []);
          break;
        case 'crew:withdraw_ok':
          this.handlers.onWithdrawOk(Number(msg.berries || 0));
          break;
        case 'server:notice':
          this.handlers.onNotice(String(msg.text || ''));
          break;
        case 'duel:invite':
          this.handlers.onDuelInvite(String(msg.fromId), String(msg.fromName), Number(msg.fromLevel || 1));
          break;
        case 'duel:start':
          this.handlers.onDuelStart(
            String(msg.opponentId),
            String(msg.opponentName),
            Number(msg.opponentHp || 100),
            Number(msg.opponentMaxHp || 100),
          );
          break;
        case 'duel:damage':
          this.handlers.onDuelDamage(Number(msg.amount || 0), String(msg.fromName || 'Rival'));
          break;
        case 'duel:ended':
          this.handlers.onDuelEnded(String(msg.winnerName || 'Rival'), Boolean(msg.won));
          break;
        case 'trade:invite':
          this.handlers.onTradeInvite(String(msg.fromId), String(msg.fromName));
          break;
        case 'trade:open':
          this.handlers.onTradeOpen(
            String(msg.tradeId),
            String(msg.partnerId),
            String(msg.partnerName),
            msg.myOffer as TradeOffer,
            msg.partnerOffer as TradeOffer,
          );
          break;
        case 'trade:sync':
          this.handlers.onTradeSync(String(msg.tradeId), msg.myOffer as TradeOffer, msg.partnerOffer as TradeOffer);
          break;
        case 'trade:complete':
          this.handlers.onTradeComplete(String(msg.tradeId), msg.give as TradeOffer, msg.receive as TradeOffer);
          break;
        case 'trade:cancelled':
          this.handlers.onTradeCancelled(String(msg.tradeId));
          break;
      }
    };

    ws.onclose = () => {
      this.ws = null;
      if (!this.closedManually) {
        this.reconnectTimer = window.setTimeout(() => {
          if (this.lastJoinPayload) this.connect(this.lastJoinPayload, false);
        }, 3000);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }

  public send(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public sendJoin(player: PlayerSave, onShip: boolean) {
    const derived = computeDerivedStats(player);
    this.lastJoinPayload = player;
    this.send({
      type: 'player:join',
      player: {
        id: player.id,
        name: player.name,
        classId: player.classId,
        level: player.level,
        bounty: player.bounty,
        hp: player.hp,
        maxHp: derived.maxHp,
        x: player.pos.x,
        y: player.pos.y,
        z: player.pos.z,
        angle: player.pos.angle,
        onShip,
        shipColor: player.ship.sailColor,
        crewId: player.crewId,
        appearance: getPlayerAppearance(player),
      },
    });
  }

  public sendState(player: PlayerSave, x: number, y: number, z: number, angle: number, onShip: boolean) {
    const derived = computeDerivedStats(player);
    this.lastJoinPayload = player;
    this.send({
      type: 'player:state',
      state: {
        name: player.name,
        level: player.level,
        bounty: player.bounty,
        hp: player.hp,
        maxHp: derived.maxHp,
        x,
        y,
        z,
        angle,
        onShip,
        shipColor: player.ship.sailColor,
        appearance: getPlayerAppearance(player),
      },
    });
  }

  public disconnect() {
    this.closedManually = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
