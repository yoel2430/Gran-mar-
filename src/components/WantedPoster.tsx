import React from 'react';
import { X } from 'lucide-react';
import { CLASS_DEFS, formatBerries, getBountyRank } from '../game/data';
import { PlayerSave } from '../game/types';

interface Props {
  player: PlayerSave;
  onClose?: () => void;
  compact?: boolean;
}

export const WantedPoster: React.FC<Props> = ({ player, onClose, compact = false }) => {
  const rank = getBountyRank(player.bounty);
  const cls = CLASS_DEFS[player.classId];

  return (
    <div
      className={`wanted-paper text-[#2f1d0e] rounded-md border-2 border-[#6e4722] ${
        compact ? 'w-44 p-2.5' : 'w-64 p-4'
      } relative`}
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute top-1.5 right-1.5 p-1 rounded hover:bg-black/10 text-[#4a2e16] cursor-pointer"
          aria-label="Cerrar cartel"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <div className="text-center border-b-2 border-[#593617]/60 pb-1">
        <div className={`font-display font-extrabold tracking-[0.18em] ${compact ? 'text-base' : 'text-2xl'}`}>
          SE BUSCA
        </div>
        <div className="text-[10px] font-semibold tracking-widest uppercase text-[#5c3919]">
          Vivo o Derrotado
        </div>
      </div>

      {/* Stylized vector pirate portrait frame */}
      <div
        className={`my-2 border border-[#5c3919]/70 rounded-sm bg-[#2b2016] flex items-center justify-center relative overflow-hidden ${
          compact ? 'h-16' : 'h-28'
        }`}
      >
        <div
          className="w-12 h-12 rounded-full border-2 border-[#d4a24c] flex items-center justify-center"
          style={{ backgroundColor: cls.primaryColor }}
        >
          <svg viewBox="0 0 40 40" className="w-8 h-8 fill-[#f5efe1]">
            <circle cx="20" cy="18" r="10" />
            <rect x="14" y="25" width="12" height="6" rx="2" />
            <circle cx="16" cy="17" r="2.2" fill="#1e293b" />
            <circle cx="24" cy="17" r="2.2" fill="#1e293b" />
          </svg>
        </div>
        {player.devilFruit && (
          <span className="absolute bottom-1 right-1.5 text-[9px] font-bold uppercase text-[#fbbf24]">
            Fruta
          </span>
        )}
      </div>

      <div className="text-center">
        <div className={`font-display font-bold truncate ${compact ? 'text-xs' : 'text-base'}`}>
          {player.name}
        </div>
        <div className="text-[10px] font-semibold text-[#6b411c]">
          {cls.name} · {rank.title}
        </div>
        <div className={`mt-1 font-mono-num font-bold border-t border-[#593617]/50 pt-1 ${compact ? 'text-xs' : 'text-base'}`}>
          ฿ {formatBerries(player.bounty)}
        </div>
      </div>
    </div>
  );
};
