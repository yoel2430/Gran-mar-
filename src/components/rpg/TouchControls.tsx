import React from 'react';
import { TouchInputState } from '../../rpg/types';

interface Props {
  onChange: (state: TouchInputState) => void;
  state: TouchInputState;
  onShip: boolean;
  onSkillKey: (k: 'U' | 'I' | 'O' | 'P' | 'K' | 'L' | 'H' | 'G' | 'R') => void;
}

export const TouchControls: React.FC<Props> = ({ onChange, state, onShip, onSkillKey }) => {
  const set = (patch: Partial<TouchInputState>) => onChange({ ...state, ...patch });

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-24 z-30 flex items-end justify-between select-none">
      {/* Left virtual directional pad */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onTouchStart={() => set({ left: true })}
          onTouchEnd={() => set({ left: false })}
          onMouseDown={() => set({ left: true })}
          onMouseUp={() => set({ left: false })}
          onMouseLeave={() => set({ left: false })}
          className="w-14 h-14 rounded-full bg-black/45 border border-white/30 text-white text-xl font-bold active:bg-white/25"
        >
          ◀
        </button>
        <button
          type="button"
          onTouchStart={() => set({ right: true })}
          onTouchEnd={() => set({ right: false })}
          onMouseDown={() => set({ right: true })}
          onMouseUp={() => set({ right: false })}
          onMouseLeave={() => set({ right: false })}
          className="w-14 h-14 rounded-full bg-black/45 border border-white/30 text-white text-xl font-bold active:bg-white/25"
        >
          ▶
        </button>
      </div>

      {/* Right virtual action buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex gap-1.5">
          {(['U', 'I', 'O', 'P', 'K', 'L'] as const).map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => onSkillKey(k)}
              className="w-10 h-10 rounded-full bg-black/45 border border-[#fbbf24]/50 text-[#fbbf24] text-xs font-bold active:bg-white/25"
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onTouchStart={() => set({ jump: true })}
            onTouchEnd={() => set({ jump: false })}
            onMouseDown={() => set({ jump: true })}
            onMouseUp={() => set({ jump: false })}
            className="w-13 h-13 rounded-full bg-[#0e7490]/65 border border-white/35 text-white text-xs font-bold"
          >
            Salto
          </button>
          <button
            type="button"
            onTouchStart={() => set(onShip ? { cannon: true } : { attack: true })}
            onTouchEnd={() => set({ attack: false, cannon: false })}
            onMouseDown={() => set(onShip ? { cannon: true } : { attack: true })}
            onMouseUp={() => set({ attack: false, cannon: false })}
            className="w-16 h-16 rounded-full bg-[#b91c1c]/75 border-2 border-[#fbbf24] text-white text-xs font-extrabold"
          >
            {onShip ? 'Cañón' : 'Atacar'}
          </button>
        </div>
      </div>
    </div>
  );
};
