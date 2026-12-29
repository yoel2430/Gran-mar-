import React, { useEffect, useRef, useState } from 'react';
import { Anchor, Download, Play, Swords, Upload } from 'lucide-react';
import { AVATAR_STYLES, CLASSES, HAIR_COLORS, createNewPlayer } from '../../rpg/data';
import { drawChibiPlayer } from '../../rpg/sprites';
import { AvatarStyleId, ClassId, PlayerData } from '../../rpg/types';

interface Props {
  savedPlayer: PlayerData | null;
  onContinue: () => void;
  onStartNew: (p: PlayerData) => void;
  onImportJson: (json: string) => void;
  onExportJson: () => void;
}

const ORDER: ClassId[] = ['espadachin', 'pugilista', 'tirador', 'cocinero', 'navegante'];

export const MainMenu: React.FC<Props> = ({ savedPlayer, onContinue, onStartNew, onImportJson, onExportJson }) => {
  const [mode, setMode] = useState<'title' | 'create'>(savedPlayer ? 'title' : 'create');
  const [name, setName] = useState('Monkey D. Leo');
  const [hairColor, setHairColor] = useState(HAIR_COLORS[0]);
  const [classId, setClassId] = useState<ClassId>('espadachin');
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyleId>('sombrero_paja');
  const [testAttack, setTestAttack] = useState(false);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);

  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (mode !== 'create' || !previewRef.current) return;
    const canvas = previewRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sample = createNewPlayer(name, hairColor, classId, avatarStyle);
    let raf = 0;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 152, canvas.width, 33);
      ctx.fillStyle = '#4d9b44';
      ctx.fillRect(0, 145, canvas.width, 10);
      const swing = testAttack ? Math.max(0, 0.34 - ((t * 0.0012) % 0.65)) : 0;
      drawChibiPlayer(ctx, sample, {
        x: canvas.width / 2,
        y: 145,
        facing: 1,
        walkPhase: t * 0.006,
        moving: !testAttack,
        vy: 0,
        squashX: swing > 0.1 ? 1.08 : 1,
        squashY: swing > 0.1 ? 0.94 : 1,
        swingTimer: swing,
        combo: testAttack ? (Math.floor(t * 0.0016) % 3) + 1 : 0,
        invulnTimer: 0,
        armaduraActive: false,
        observacionCharges: 0,
        awakened: false,
        fruitAwakened: false,
        zActiveFruit: null,
        inWater: false,
        time: t * 0.001,
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mode, name, hairColor, classId, avatarStyle, testAttack]);

  if (mode === 'title') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091522] p-4">
        <div className="w-full max-w-md rounded-2xl naval-card p-7 text-center space-y-6">
          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-2xl bg-[#d4a24c]/18 border border-[#fbbf24]/55 flex items-center justify-center text-[#fbbf24] animate-float-slow shadow-lg">
              <Anchor className="w-9 h-9" />
            </div>
            <h1 className="font-display text-3xl font-extrabold text-[#fbbf24] tracking-wide">
              Gran Línea 2D
            </h1>
            <p className="text-[13px] text-[#b7c4d6] leading-relaxed">
              Villa Molino · Ciudad Shell · Villa Payaso · Baratie · Alabasta · Skypiea · Marineford
            </p>
          </div>

          {savedPlayer && (
            <div className="rounded-lg border border-white/10 bg-[#0a1420] p-3 text-xs text-[#e2e8f0]">
              Partida guardada: <span className="font-bold text-[#fbbf24]">{savedPlayer.name}</span> · Nv. {savedPlayer.level} · {CLASSES[savedPlayer.classId].name}
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            {savedPlayer && (
              <button
                type="button"
                onClick={onContinue}
                className="w-full py-3 rounded-lg bg-[#d4a24c] hover:bg-[#e5b55e] text-[#091522] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Continuar Aventura
              </button>
            )}
            <button
              type="button"
              onClick={() => setMode('create')}
              className="w-full py-2.5 rounded-lg bg-[#1a2f45] hover:bg-[#23405e] border border-[#d4a24c]/30 text-[#f5efe1] font-semibold text-sm cursor-pointer"
            >
              Nueva Partida
            </button>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onExportJson}
                className="py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#cbd5e1] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar JSON
              </button>
              <button
                type="button"
                onClick={() => setShowImport((v) => !v)}
                className="py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#cbd5e1] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Importar JSON
              </button>
            </div>
            {showImport && (
              <div className="space-y-2 pt-2">
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Pega aquí tu código JSON de guardado..."
                  className="w-full h-20 rounded bg-[#09121c] border border-white/15 p-2 text-[13px] font-mono text-[#e2e8f0]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (importText.trim()) onImportJson(importText.trim());
                  }}
                  className="w-full py-1.5 rounded bg-[#0e7490] text-white text-xs font-bold cursor-pointer"
                >
                  Cargar Guardado
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const cls = CLASSES[classId];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091522] p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-xl border-2 border-[#d4a24c]/45 bg-[#0f1f30] overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-white/10 bg-[#13263a] flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-[#fbbf24]">Creación de Pirata</h1>
            <p className="text-xs text-[#b7c4d6]">Elige nombre, color de cabello y una de las 5 clases originales</p>
          </div>
          {savedPlayer && (
            <button type="button" onClick={() => setMode('title')} className="text-xs text-[#cbd5e1] hover:text-white cursor-pointer">
              Volver
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
          <div className="md:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#d4a24c] mb-1.5">Nombre</label>
              <input
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#091420] border border-[#d4a24c]/30 text-sm text-[#f5efe1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#d4a24c] mb-1.5">Color de Cabello</label>
              <div className="flex items-center gap-2 flex-wrap">
                {HAIR_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setHairColor(c)}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${hairColor === c ? 'border-[#fbbf24] scale-110' : 'border-white/25'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#d4a24c] mb-1.5">Estilo Chibi (Apariencia Pirata)</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {AVATAR_STYLES.map((st) => {
                  const active = avatarStyle === st.id;
                  return (
                    <button
                      type="button"
                      key={st.id}
                      onClick={() => {
                        setAvatarStyle(st.id);
                        setHairColor(st.defaultHair);
                        setClassId(st.defaultClass);
                      }}
                      className={`text-left p-2 rounded-lg border cursor-pointer transition ${
                        active ? 'bg-[#1f3b58] border-[#fbbf24]' : 'bg-[#0a1420] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="font-bold text-[13px] text-[#f5efe1] leading-tight">{st.name}</div>
                      <div className="text-[11.5px] text-[#94a3b8] mt-0.5 line-clamp-2 leading-tight">{st.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#d4a24c] mb-1.5">Clase de Combate</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ORDER.map((id) => {
                  const c = CLASSES[id];
                  const active = classId === id;
                  return (
                    <button
                      type="button"
                      key={id}
                      onClick={() => setClassId(id)}
                      className={`text-left p-2.5 rounded-lg border cursor-pointer ${
                        active ? 'bg-[#1a314a] border-[#fbbf24]' : 'bg-[#0a1420] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="font-bold text-sm text-[#f5efe1]">{c.name}</div>
                      <div className="text-[13px] text-[#94a3b8] mt-0.5">{c.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col justify-between gap-3 rounded-lg border border-white/10 bg-[#0a1420] p-4">
            <div className="space-y-2">
              <canvas ref={previewRef} width={280} height={175} className="w-full rounded-md border border-white/10" />
              <button
                type="button"
                onClick={() => setTestAttack((v) => !v)}
                className={`w-full py-1.5 rounded-md border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  testAttack
                    ? 'bg-[#7c2d12] border-[#fb923c] text-[#fed7aa]'
                    : 'bg-white/5 border-white/15 text-[#cbd5e1] hover:border-[#fbbf24]'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                {testAttack ? 'Detener Animación' : 'Probar Ataque'}
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-[#fbbf24]">{cls.name} · Habilidades (U / I / O / P)</div>
              {cls.skills.map((s) => (
                <div key={s.id} className="text-[13px] text-[#cbd5e1]">
                  <span className="font-mono font-bold text-[#fbbf24]">{s.key}:</span> {s.name}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onStartNew(createNewPlayer(name, hairColor, classId, avatarStyle))}
              className="w-full py-2.5 rounded-lg bg-[#d4a24c] hover:bg-[#e5b55e] text-[#091522] font-display font-bold text-sm cursor-pointer"
            >
              Comenzar en Villa Molino
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
