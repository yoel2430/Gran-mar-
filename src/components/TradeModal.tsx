import React from 'react';
import { ArrowLeftRight, Check, Lock, X } from 'lucide-react';
import { RARITY_COLORS, formatBerries } from '../game/data';
import { EquipmentItem, PlayerSave, TradeOffer, TradeSession } from '../game/types';

interface Props {
  session: TradeSession;
  player: PlayerSave;
  onUpdateOffer: (offer: TradeOffer) => void;
  onCancel: () => void;
}

export const TradeModal: React.FC<Props> = ({ session, player, onUpdateOffer, onCancel }) => {
  const my = session.myOffer;
  const partner = session.partnerOffer;

  const toggleItem = (item: EquipmentItem) => {
    if (my.locked) return;
    const exists = my.items.some((i) => i.uid === item.uid);
    const items = exists ? my.items.filter((i) => i.uid !== item.uid) : my.items.length < 6 ? [...my.items, item] : my.items;
    onUpdateOffer({ ...my, items, confirmed: false });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-3xl rounded-xl border border-[#d4a24c]/40 bg-[#0f1a28] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#132235]">
          <div className="flex items-center gap-2 text-[#fbbf24]">
            <ArrowLeftRight className="w-5 h-5" />
            <h2 className="font-display font-bold text-base">Intercambio seguro con {session.partnerName}</h2>
          </div>
          <button type="button" onClick={onCancel} className="text-[#94a3b8] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5">
          {/* My offer */}
          <div className="rounded-lg border border-white/10 bg-[#0b1520] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#f5efe1]">Tu oferta</span>
              <span className="text-[#fbbf24]">{my.confirmed ? 'Confirmado' : my.locked ? 'Bloqueado' : 'Editando'}</span>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs text-[#94a3b8]">Berries:</label>
              <input
                type="number"
                min={0}
                max={player.berries}
                disabled={my.locked}
                value={my.berries}
                onChange={(e) => onUpdateOffer({ ...my, berries: Math.min(player.berries, Math.max(0, Number(e.target.value) || 0)), confirmed: false })}
                className="w-32 px-2.5 py-1 rounded bg-[#09121c] border border-white/15 text-xs font-mono-num text-[#fbbf24]"
              />
            </div>

            <div className="min-h-[70px] rounded bg-[#09121c] p-2 border border-white/10 flex flex-wrap gap-1.5">
              {my.items.length === 0 ? (
                <span className="text-[11px] text-[#64748b]">Selecciona objetos abajo</span>
              ) : (
                my.items.map((it) => (
                  <button
                    type="button"
                    key={it.uid}
                    onClick={() => toggleItem(it)}
                    className="px-2 py-1 rounded bg-[#162638] border text-[11px] cursor-pointer"
                    style={{ borderColor: RARITY_COLORS[it.rarity], color: RARITY_COLORS[it.rarity] }}
                  >
                    {it.name}
                  </button>
                ))
              )}
            </div>

            <div className="max-h-32 overflow-y-auto hud-scroll grid grid-cols-2 gap-1.5">
              {player.inventory.map((it) => {
                const picked = my.items.some((m) => m.uid === it.uid);
                return (
                  <button
                    type="button"
                    key={it.uid}
                    disabled={my.locked}
                    onClick={() => toggleItem(it)}
                    className={`text-left px-2 py-1.5 rounded border text-[11px] truncate cursor-pointer ${
                      picked ? 'bg-[#1f344d] border-[#fbbf24]' : 'bg-[#09121c] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span style={{ color: RARITY_COLORS[it.rarity] }}>{it.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Partner offer */}
          <div className="rounded-lg border border-white/10 bg-[#0b1520] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#f5efe1]">Oferta de {session.partnerName}</span>
              <span className="text-[#38bdf8]">{partner.confirmed ? 'Confirmado' : partner.locked ? 'Bloqueado' : 'Editando'}</span>
            </div>
            <div className="text-xs font-mono-num text-[#fbbf24]">
              Berries: {formatBerries(partner.berries)}
            </div>
            <div className="min-h-[120px] rounded bg-[#09121c] p-2.5 border border-white/10 space-y-1.5">
              {partner.items.length === 0 ? (
                <span className="text-[11px] text-[#64748b]">Sin objetos aún</span>
              ) : (
                partner.items.map((it) => (
                  <div key={it.uid} className="px-2 py-1 rounded bg-[#162638] border text-xs" style={{ borderColor: RARITY_COLORS[it.rarity], color: RARITY_COLORS[it.rarity] }}>
                    {it.name} {it.upgradeLevel ? `+${it.upgradeLevel}` : ''}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-white/10 bg-[#132235]">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg text-xs border border-white/15 text-[#cbd5e1] hover:bg-white/5 cursor-pointer">
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onUpdateOffer({ ...my, locked: !my.locked, confirmed: false })}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1e3a5f] text-white hover:bg-[#284c7a] cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            {my.locked ? 'Desbloquear' : 'Bloquear Oferta'}
          </button>
          <button
            type="button"
            disabled={!my.locked || !partner.locked || my.confirmed}
            onClick={() => onUpdateOffer({ ...my, confirmed: true })}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#d4a24c] text-[#0b1520] disabled:opacity-40 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Confirmar Intercambio
          </button>
        </div>
      </div>
    </div>
  );
};
