import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Coins,
  Crown,
  Flame,
  Gift,
  Heart,
  MapPin,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CLASSES,
  DEVIL_FRUITS,
  ITEM_TEMPLATES,
  KRAKEN_MATERIAL_IDS,
  MAX_PLAYER_LEVEL,
  RARITY_COLORS,
  ZONES,
} from '../../rpg/data';
import { ClassId, DevilFruitId, PlayerData, ZoneId } from '../../rpg/types';

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
  player: PlayerData;
  adminName: string;
  onUnlockAll: () => void;
  onSetClass: (classId: ClassId) => void;
  onSetFruit: (fruitId: DevilFruitId | null) => void;
  onAddResources: (opts: { berries?: number; rubies?: number; statPoints?: number; levels?: number; maxLevel?: boolean; heal?: boolean; unlockHaki?: boolean }) => void;
  onGiveItem: (templateId: string, qty: number) => void;
  onGiveKrakenMaterials: () => void;
  onGiveRaidMaterials: () => void;
  onTeleport: (zoneId: ZoneId) => void;
  onSpawnKraken: () => void;
  onSpawnSeaKing: () => void;
  onSpawnWildFruit: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = (props) => {
  const { open, onClose, player, adminName } = props;
  const [selectedZone, setSelectedZone] = useState<ZoneId>(player.zoneId);
  const [selectedItemId, setSelectedItemId] = useState<string>('perla_sagrada');
  const [itemQty, setItemQty] = useState<number>(1);
  const [itemSearch, setItemSearch] = useState<string>('');

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    const list = Object.values(ITEM_TEMPLATES);
    if (!q) return list;
    return list.filter(
      (it) =>
        it.name.toLowerCase().includes(q) ||
        it.templateId.toLowerCase().includes(q) ||
        it.rarity.toLowerCase().includes(q),
    );
  }, [itemSearch]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl border-2 border-[#fbbf24]/80 bg-[#0b1522] shadow-2xl overflow-hidden text-[#f8fafc]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#2a1d06] border-b border-[#fbbf24]/45 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#fbbf24]/20 border border-[#fbbf24] flex items-center justify-center">
              <Crown className="w-5 h-5 text-[#fde047]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#fde047]">Panel de Administrador</h2>
              <p className="text-[11px] text-[#fef08a]/85">
                Sesión verificada: <strong>{adminName}</strong> · Nv. {player.level}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 hud-scroll text-xs">
          {/* Full Unlock Hero Action */}
          <section className="rounded-xl border border-[#fde047]/65 bg-[#2a1d06]/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-display font-bold text-sm text-[#fde047] flex items-center gap-1.5">
                <Crown className="w-4 h-4" /> Cuenta Suprema de Administrador
              </div>
              <p className="text-[11px] text-[#fef08a]/85 leading-snug">
                Nivel {MAX_PLAYER_LEVEL}, Haki Etapa V (Nv.100), 11 Frutas despertadas, Maestría Nv.10, Set Tesoro Sagrado +15, Arca Maxim, 3 mascotas, todas las islas abiertas, Grumete Legendario, ฿99M, 99,999 Rubíes y materiales x99.
              </p>
            </div>
            <button
              type="button"
              onClick={props.onUnlockAll}
              className="shrink-0 px-4 py-2.5 rounded-lg bg-[#eab308] hover:bg-[#facc15] text-[#0b1522] font-black text-xs cursor-pointer shadow-lg"
            >
              Desbloquear TODO + Nv.{MAX_PLAYER_LEVEL}
            </button>
          </section>

          {/* Class & Devil Fruit Switchers */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-bold text-[#fbbf24] uppercase tracking-wider text-[11px] block">
                Cambiar Clase (equipa arma Sagrada +15)
              </label>
              <select
                value={player.classId}
                onChange={(e) => props.onSetClass(e.target.value as ClassId)}
                className="w-full px-3 py-2 rounded-lg bg-[#060d16] border border-white/20 text-[#f8fafc]"
              >
                {Object.values(CLASSES).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="font-bold text-[#f472b6] uppercase tracking-wider text-[11px] block">
                Cambiar Fruta del Diablo (Despertada)
              </label>
              <select
                value={player.devilFruit || ''}
                onChange={(e) => props.onSetFruit((e.target.value || null) as DevilFruitId | null)}
                className="w-full px-3 py-2 rounded-lg bg-[#060d16] border border-white/20 text-[#f8fafc]"
              >
                <option value="">Sin fruta</option>
                {Object.values(DEVIL_FRUITS).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.type})
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Resources & Level */}
          <section className="space-y-2">
            <h3 className="font-bold text-[#fde047] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <Coins className="w-3.5 h-3.5" /> Recursos, Nivel y Estado
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => props.onAddResources({ berries: 1000000 })}
                className="py-2 px-3 rounded-lg bg-[#3b2a08] hover:bg-[#523b0d] border border-[#fbbf24]/50 text-[#fde047] font-bold cursor-pointer"
              >
                +฿ 1,000,000
              </button>
              <button
                type="button"
                onClick={() => props.onAddResources({ rubies: 1000 })}
                className="py-2 px-3 rounded-lg bg-[#3b0b12] hover:bg-[#57111c] border border-[#fb7185]/50 text-[#fecdd3] font-bold cursor-pointer"
              >
                +1,000 Rubíes
              </button>
              <button
                type="button"
                onClick={() => props.onAddResources({ statPoints: 50 })}
                className="py-2 px-3 rounded-lg bg-[#0d2842] hover:bg-[#153e63] border border-[#38bdf8]/50 text-[#bae6fd] font-bold cursor-pointer"
              >
                +50 Puntos Stat
              </button>
              <button
                type="button"
                onClick={() => props.onAddResources({ heal: true })}
                className="py-2 px-3 rounded-lg bg-[#082c1d] hover:bg-[#0e422c] border border-[#4ade80]/50 text-[#bbf7d0] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5" /> Curar 100%
              </button>
              <button
                type="button"
                onClick={() => props.onAddResources({ levels: 10 })}
                className="py-2 px-3 rounded-lg bg-[#1e293b] hover:bg-[#334155] border border-white/20 text-white font-bold cursor-pointer"
              >
                +10 Niveles
              </button>
              <button
                type="button"
                onClick={() => props.onAddResources({ maxLevel: true })}
                className="py-2 px-3 rounded-lg bg-[#2e1065] hover:bg-[#4c1d95] border border-[#c084fc]/60 text-[#e9d5ff] font-bold cursor-pointer"
              >
                Nivel Máximo (120)
              </button>
              <button
                type="button"
                onClick={() => props.onAddResources({ unlockHaki: true })}
                className="py-2 px-3 rounded-lg bg-[#1c1917] hover:bg-[#292524] border border-[#f59e0b]/60 text-[#fde68a] font-bold flex items-center justify-center gap-1 cursor-pointer col-span-2"
              >
                <Shield className="w-3.5 h-3.5" /> Desbloquear Haki
              </button>
            </div>
          </section>

          {/* Events & Spawners */}
          <section className="space-y-2">
            <h3 className="font-bold text-[#e879f9] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <Sparkles className="w-3.5 h-3.5" /> Eventos Marinos y Jefes
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  props.onSpawnKraken();
                  onClose();
                }}
                className="py-2.5 px-3 rounded-lg bg-[#3b0764] hover:bg-[#581c87] border border-[#e879f9]/60 text-[#f5d0fe] font-bold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Anchor className="w-3.5 h-3.5" /> Invocar Kraken Abisal
              </button>
              <button
                type="button"
                onClick={() => {
                  props.onSpawnSeaKing();
                  onClose();
                }}
                className="py-2.5 px-3 rounded-lg bg-[#172554] hover:bg-[#1e3a8a] border border-[#60a5fa]/60 text-[#bfdbfe] font-bold cursor-pointer"
              >
                Invocar Rey Marino
              </button>
              <button
                type="button"
                onClick={() => {
                  props.onSpawnWildFruit();
                  onClose();
                }}
                className="py-2.5 px-3 rounded-lg bg-[#4a044e] hover:bg-[#701a75] border border-[#f472b6]/60 text-[#fbcfe8] font-bold cursor-pointer"
              >
                Brotar Fruta Salvaje
              </button>
            </div>
          </section>

          {/* Teleport */}
          <section className="space-y-2">
            <h3 className="font-bold text-[#38bdf8] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <MapPin className="w-3.5 h-3.5" /> Teletransporte Instantáneo
            </h3>
            <div className="flex flex-wrap gap-2">
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value as ZoneId)}
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#060d16] border border-white/20 text-[#f8fafc]"
              >
                {ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} ({z.id})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  props.onTeleport(selectedZone);
                  onClose();
                }}
                className="px-4 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold cursor-pointer"
              >
                Ir a Zona
              </button>
            </div>
          </section>

          {/* Give Items / Materials */}
          <section className="space-y-2.5">
            <h3 className="font-bold text-[#4ade80] flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              <Gift className="w-3.5 h-3.5" /> Entregar Ítems y Materiales
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={props.onGiveKrakenMaterials}
                className="py-2 px-3 rounded-lg bg-[#241c05] hover:bg-[#382b07] border border-[#fef08a]/60 text-[#fef08a] font-bold cursor-pointer"
              >
                Pack 8 Materiales Kraken x10 ({KRAKEN_MATERIAL_IDS.length} tipos)
              </button>
              <button
                type="button"
                onClick={props.onGiveRaidMaterials}
                className="py-2 px-3 rounded-lg bg-[#3b0c18] hover:bg-[#571223] border border-[#fb7185]/60 text-[#fda4af] font-bold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Flame className="w-3.5 h-3.5" /> Pack Materiales Raid Mítico x20
              </button>
            </div>

            <div className="space-y-2 rounded-lg border border-white/10 bg-[#07111d] p-3">
              <input
                type="text"
                placeholder="Buscar ítem por nombre o rareza (ej: sagrado, mitico, fruta)..."
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                className="w-full px-3 py-1.5 rounded bg-[#0a1626] border border-white/15 text-[#f8fafc]"
              />
              <div className="flex flex-wrap gap-2">
                <select
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="flex-1 min-w-[200px] px-3 py-2 rounded bg-[#0a1626] border border-white/15 text-[#f8fafc]"
                >
                  {filteredItems.map((it) => (
                    <option
                      key={it.templateId}
                      value={it.templateId}
                      style={{ color: RARITY_COLORS[it.rarity] || '#f8fafc' }}
                    >
                      [{it.rarity.toUpperCase()}] {it.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={itemQty}
                  onChange={(e) => setItemQty(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
                  className="w-20 px-2.5 py-2 rounded bg-[#0a1626] border border-white/15 text-[#fde047] font-mono-num text-center"
                />
                <button
                  type="button"
                  onClick={() => props.onGiveItem(selectedItemId, itemQty)}
                  className="px-4 py-2 rounded bg-[#16a34a] hover:bg-[#15803d] text-white font-bold cursor-pointer"
                >
                  Entregar
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
