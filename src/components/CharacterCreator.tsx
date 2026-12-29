import React, { useState } from 'react';
import { Anchor, Compass, Flame, Shield, Swords } from 'lucide-react';
import { CLASS_DEFS } from '../game/data';
import { ClassId } from '../game/types';

interface Props {
  onCreate: (name: string, classId: ClassId) => void;
}

const CLASS_ORDER: ClassId[] = ['espadachin', 'pugilista', 'tirador', 'cocinero', 'navegante'];

export const CharacterCreator: React.FC<Props> = ({ onCreate }) => {
  const [name, setName] = useState('Capitán Leo');
  const [selected, setSelected] = useState<ClassId>('espadachin');
  const cls = CLASS_DEFS[selected];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(name.trim() || 'Pirata Libre', selected);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09131e]/95 px-4 py-6 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-xl border border-[#d4a24c]/35 bg-[#0f1a28] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="border-b border-[#d4a24c]/20 px-6 py-5 flex flex-wrap items-center justify-between gap-4 bg-[#132235]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#d4a24c]/15 border border-[#d4a24c]/40 flex items-center justify-center text-[#fbbf24]">
              <Anchor className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-wide text-[#f5efe1]">
                Gran Mar: Leyendas Piratas
              </h1>
              <p className="text-xs text-[#b7c4d6]">
                Aventura 3D · 5 clases · Frutas del Diablo · Barcos · Tripulaciones
              </p>
            </div>
          </div>
          <div className="text-xs text-[#d4a24c] font-mono-num">
            Archipiélago Abierto · 3 Islas
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
          {/* Left: Name + 5 Class selector */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#d4a24c] mb-2">
                Nombre de tu Pirata
              </label>
              <input
                type="text"
                maxLength={20}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Barba Negra"
                className="w-full px-4 py-2.5 rounded-lg bg-[#09121c] border border-[#d4a24c]/30 text-[#f5efe1] text-sm focus:outline-none focus:border-[#fbbf24]"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-[#d4a24c] mb-2.5">
                Elige tu Clase de Combate
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CLASS_ORDER.map((id) => {
                  const c = CLASS_DEFS[id];
                  const active = id === selected;
                  return (
                    <button
                      type="button"
                      key={id}
                      onClick={() => setSelected(id)}
                      className={`text-left rounded-lg px-4 py-3 border transition-colors ${
                        active
                          ? 'bg-[#1a2e45] border-[#fbbf24] text-[#f5efe1]'
                          : 'bg-[#0b1520] border-white/10 text-[#cbd5e1] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{c.name}</span>
                        <span
                          className="w-3 h-3 rounded-sm shrink-0"
                          style={{ backgroundColor: c.primaryColor }}
                        />
                      </div>
                      <p className="text-xs text-[#94a3b8] mt-1">{c.role}</p>
                      <p className="text-[11px] text-[#d4a24c] mt-1">
                        Arma: {c.weaponLabel} · {c.isRanged ? 'Distancia' : 'Cuerpo a cuerpo'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Selected class details */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-lg bg-[#0b1520] border border-white/10 p-5 gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#fbbf24]">{cls.name}</h2>
                  <p className="text-xs text-[#94a3b8]">{cls.role}</p>
                </div>
                <div className="text-[#d4a24c]">
                  {cls.id === 'espadachin' ? <Swords className="w-6 h-6" /> : cls.id === 'pugilista' ? <Shield className="w-6 h-6" /> : cls.id === 'navegante' ? <Compass className="w-6 h-6" /> : <Flame className="w-6 h-6" />}
                </div>
              </div>

              {/* Base Stats */}
              <div className="space-y-2">
                {(
                  [
                    ['Fuerza', cls.baseStats.fuerza, '#ef4444'],
                    ['Agilidad', cls.baseStats.agilidad, '#22c55e'],
                    ['Vitalidad', cls.baseStats.vitalidad, '#eab308'],
                    ['Espíritu', cls.baseStats.espiritu, '#38bdf8'],
                  ] as const
                ).map(([label, val, col]) => (
                  <div key={label} className="flex items-center gap-3 text-xs">
                    <span className="w-16 text-[#cbd5e1]">{label}</span>
                    <div className="flex-1 h-2 bg-white/10 rounded overflow-hidden">
                      <div
                        className="h-full rounded transition-all"
                        style={{ width: `${Math.min(100, (val / 16) * 100)}%`, backgroundColor: col }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono-num text-[#f5efe1]">{val}</span>
                  </div>
                ))}
              </div>

              {/* Starting Skills */}
              <div>
                <p className="text-xs font-semibold text-[#d4a24c] mb-2">Habilidades Iniciales (1-5)</p>
                <div className="space-y-1.5">
                  {cls.skills.map((sk) => (
                    <div key={sk.id} className="flex items-start gap-2.5 text-xs">
                      <span className="font-mono-num font-bold text-[#fbbf24] w-4 shrink-0">{sk.key}.</span>
                      <div className="min-w-0">
                        <span className="font-semibold text-[#f5efe1]">{sk.name}</span>
                        <span className="text-[#94a3b8]"> · {sk.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-lg font-display font-bold text-sm tracking-wide bg-[#d4a24c] hover:bg-[#e5b55e] text-[#0b1520] transition-colors cursor-pointer"
            >
              Zarpar al Gran Mar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
