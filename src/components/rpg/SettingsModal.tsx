import React, { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, Settings, SlidersHorizontal, Volume2, X } from 'lucide-react';
import {
  DEFAULT_KEYBINDS,
  DEFAULT_SETTINGS,
  GameSettings,
  KEYBIND_GROUPS,
  KeybindAction,
  formatKeyLabel,
} from '../../rpg/settings';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
}

type SettingsTab = 'controles' | 'audio' | 'juego';

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose, settings, onChange }) => {
  const [tab, setTab] = useState<SettingsTab>('controles');
  const [listening, setListening] = useState<KeybindAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setListening(null);
      setNotice(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !listening) return;

    const handleCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const raw = e.key.toLowerCase();
      if (raw === 'escape') {
        setListening(null);
        setNotice(null);
        return;
      }
      // Prevent accidental unmapped keys like dead/modifier-only
      if (raw === 'meta' || raw === 'alt' || raw === 'capslock' || raw === 'tab') {
        return;
      }
      const nextBinds = { ...settings.keybinds };
      // If another action already used this key, swap it cleanly!
      const prevOwner = (Object.keys(nextBinds) as KeybindAction[]).find(
        (act) => act !== listening && nextBinds[act] === raw
      );
      if (prevOwner) {
        nextBinds[prevOwner] = nextBinds[listening];
        setNotice(`Tecla ${formatKeyLabel(raw)} reasignada (intercambiada con "${prevOwner}").`);
      } else {
        setNotice(`Tecla guardada: ${formatKeyLabel(raw)}`);
      }
      nextBinds[listening] = raw;
      onChange({ ...settings, keybinds: nextBinds });
      setListening(null);
    };

    window.addEventListener('keydown', handleCapture, true);
    return () => window.removeEventListener('keydown', handleCapture, true);
  }, [open, listening, settings, onChange]);

  if (!open) return null;

  const toggle = (field: keyof GameSettings) => {
    onChange({ ...settings, [field]: !settings[field] });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-3">
      <div className="naval-card w-full max-w-2xl max-h-[86vh] flex flex-col overflow-hidden text-[#f8fafc]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#091522] border-b border-[#d4a24c]/30">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[#fbbf24]" />
            <div>
              <div className="font-display font-bold text-base text-[#fef3c7] leading-tight">
                Ajustes del Juego
              </div>
              <div className="text-xs text-[#94a3b8]">
                Personaliza controles, audio y opciones visuales
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-[#cbd5e1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-3 py-2 bg-[#0a1420] border-b border-white/10">
          {[
            { id: 'controles' as const, label: 'Controles', icon: <Keyboard className="w-3.5 h-3.5" /> },
            { id: 'audio' as const, label: 'Audio', icon: <Volume2 className="w-3.5 h-3.5" /> },
            { id: 'juego' as const, label: 'Juego y Gráficos', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setListening(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                tab === t.id ? 'bg-[#d4a24c] text-[#091522]' : 'text-[#cbd5e1] hover:bg-white/10'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 hud-scroll text-[13px]">
          {tab === 'controles' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#38bdf8]/35 bg-[#0b1f33]/70 px-3 py-2 text-xs text-[#e0f2fe]">
                <span>
                  {listening
                    ? 'Pulsa cualquier tecla nueva para asignar (ESC para cancelar)...'
                    : 'Haz clic en una tecla para cambiarla. Los cambios se guardan automáticamente.'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onChange({ ...settings, keybinds: { ...DEFAULT_KEYBINDS } });
                    setListening(null);
                    setNotice('Controles restablecidos por defecto.');
                  }}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[#fde047] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restablecer
                </button>
              </div>

              {notice && (
                <div className="rounded border border-[#4ade80]/40 bg-[#052e16]/70 px-3 py-1.5 text-xs text-[#86efac] font-semibold">
                  {notice}
                </div>
              )}

              {KEYBIND_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2">
                  <div className="font-display font-bold text-xs text-[#fbbf24] uppercase tracking-wider">
                    {group.title}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.items.map((item) => {
                      const isListening = listening === item.action;
                      return (
                        <div
                          key={item.action}
                          className="rounded border border-white/10 bg-[#0a1420] px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f1f5f9] truncate">{item.label}</div>
                            {item.hint && <div className="text-[11px] text-[#64748b]">{item.hint}</div>}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setListening(isListening ? null : item.action);
                              setNotice(null);
                            }}
                            className={`px-3 py-1 rounded font-mono-num text-xs font-bold min-w-[74px] text-center cursor-pointer border transition-colors ${
                              isListening
                                ? 'bg-[#fbbf24] text-[#091522] border-[#fde047] animate-pulse'
                                : 'bg-[#13263a] text-[#fde047] border-[#d4a24c]/50 hover:bg-[#1e3a5f]'
                            }`}
                          >
                            {isListening ? 'Tecla...' : formatKeyLabel(settings.keybinds[item.action])}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-white/10 bg-[#0a1420] p-3.5 space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-[#f1f5f9]">Volumen General</span>
                  <span className="font-mono-num text-[#fbbf24]">{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.masterVolume * 100)}
                  onChange={(e) => onChange({ ...settings, masterVolume: Number(e.target.value) / 100 })}
                  className="w-full accent-[#d4a24c] cursor-pointer"
                />
              </div>

              {[
                {
                  key: 'bgmEnabled' as const,
                  title: 'Música de fondo (BGM)',
                  desc: 'Melodías retro distintas para zonas seguras, combate y jefes.',
                },
                {
                  key: 'sfxEnabled' as const,
                  title: 'Efectos de sonido (SFX)',
                  desc: 'Sonidos de golpes, saltos, habilidades, cofres y alertas.',
                },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.key}
                  onClick={() => toggle(opt.key)}
                  className="w-full text-left rounded-lg border border-white/10 bg-[#0a1420] p-3.5 flex items-center justify-between gap-3 hover:border-white/25 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-xs text-white">{opt.title}</div>
                    <div className="text-xs text-[#94a3b8] mt-0.5">{opt.desc}</div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded text-xs font-bold shrink-0 ${
                      settings[opt.key] ? 'bg-[#16a34a] text-white' : 'bg-[#334155] text-[#cbd5e1]'
                    }`}
                  >
                    {settings[opt.key] ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {tab === 'juego' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-white/10 bg-[#0a1420] p-3.5 space-y-2">
                <div className="font-bold text-xs text-white">Tamaño de la Interfaz (HUD)</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'compacto', label: 'Compacto' },
                      { id: 'normal', label: 'Normal' },
                      { id: 'grande', label: 'Grande' },
                    ] as const
                  ).map((opt) => (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => onChange({ ...settings, uiScale: opt.id })}
                      className={`py-2 rounded text-xs font-bold border cursor-pointer ${
                        settings.uiScale === opt.id
                          ? 'bg-[#d4a24c] text-[#091522] border-[#fbbf24]'
                          : 'bg-[#060d16] text-[#cbd5e1] border-white/15 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {[
                {
                  key: 'screenShake' as const,
                  title: 'Temblor de cámara en impactos',
                  desc: 'Vibración de pantalla al lanzar definitivas o golpear jefes.',
                },
                {
                  key: 'damageNumbers' as const,
                  title: 'Números de daño flotantes',
                  desc: 'Muestra los daños, críticos y textos flotantes en combate.',
                },
                {
                  key: 'showOtherPlayers' as const,
                  title: 'Mostrar otros jugadores online',
                  desc: 'Renderiza otros piratas conectados en tu misma zona.',
                },
                {
                  key: 'showRemoteNames' as const,
                  title: 'Mostrar nombres sobre jugadores',
                  desc: 'Muestra el nivel y nombre de otros jugadores en pantalla.',
                },
                {
                  key: 'showEmotes' as const,
                  title: 'Mostrar emotes flotantes',
                  desc: 'Muestra globos de emotes sobre los personajes.',
                },
                {
                  key: 'showTouchControls' as const,
                  title: 'Controles táctiles en pantalla',
                  desc: 'Útil para jugar desde celular o tablet.',
                },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.key}
                  onClick={() => toggle(opt.key)}
                  className="w-full text-left rounded-lg border border-white/10 bg-[#0a1420] p-3 flex items-center justify-between gap-3 hover:border-white/25 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-xs text-white">{opt.title}</div>
                    <div className="text-xs text-[#94a3b8] mt-0.5">{opt.desc}</div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded text-xs font-bold shrink-0 ${
                      settings[opt.key] ? 'bg-[#16a34a] text-white' : 'bg-[#334155] text-[#cbd5e1]'
                    }`}
                  >
                    {settings[opt.key] ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}

              <div className="pt-2 border-t border-white/10 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onChange({ ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } });
                    setNotice('Todos los ajustes fueron restablecidos.');
                  }}
                  className="px-3 py-1.5 rounded bg-[#7f1d1d] hover:bg-[#991b1b] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restablecer todos los ajustes
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
