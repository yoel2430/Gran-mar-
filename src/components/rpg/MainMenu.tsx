import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  CheckCircle2,
  Cloud,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Play,
  Swords,
  Upload,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  CloudAccountMeta,
  checkNameAvailability,
  loginCloudAccount,
  registerCloudAccount,
  validateCharacterName,
  validatePassword,
} from '../../rpg/accountService';
import { AVATAR_STYLES, CLASSES, HAIR_COLORS, createNewPlayer } from '../../rpg/data';
import { drawChibiPlayer } from '../../rpg/sprites';
import { AvatarStyleId, ClassId, PlayerData } from '../../rpg/types';

interface Props {
  savedPlayer: PlayerData | null;
  cloudAccount: CloudAccountMeta | null;
  authLoading: boolean;
  onContinue: () => void;
  onStartNew: (p: PlayerData, account?: CloudAccountMeta) => void;
  onLoginSuccess: (p: PlayerData, account: CloudAccountMeta) => void;
  onLogout: () => void;
  onImportJson: (json: string) => void;
  onExportJson: () => void;
}

const ORDER: ClassId[] = ['espadachin', 'pugilista', 'tirador', 'cocinero', 'navegante'];

export const MainMenu: React.FC<Props> = ({
  savedPlayer,
  cloudAccount,
  authLoading,
  onContinue,
  onStartNew,
  onLoginSuccess,
  onLogout,
  onImportJson,
  onExportJson,
}) => {
  const [mode, setMode] = useState<'title' | 'login' | 'create'>(savedPlayer || cloudAccount ? 'title' : 'title');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [loginName, setLoginName] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [nameStatus, setNameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [hairColor, setHairColor] = useState(HAIR_COLORS[0]);
  const [classId, setClassId] = useState<ClassId>('espadachin');
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyleId>('sombrero_paja');
  const [testAttack, setTestAttack] = useState(false);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);

  const previewRef = useRef<HTMLCanvasElement | null>(null);

  // Debounced live uniqueness check when choosing character name in creation mode
  useEffect(() => {
    if (mode !== 'create') return;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameStatus('idle');
      return;
    }
    const valid = validateCharacterName(trimmed);
    if (!valid.ok) {
      setNameStatus('invalid');
      return;
    }
    setNameStatus('checking');
    let cancelled = false;
    const t = window.setTimeout(async () => {
      const res = await checkNameAvailability(trimmed);
      if (!cancelled) setNameStatus(res);
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [name, mode]);

  useEffect(() => {
    if (mode !== 'create' || !previewRef.current) return;
    const canvas = previewRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sample = createNewPlayer(name.trim() || 'Pirata', hairColor, classId, avatarStyle);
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

  const handleRegisterSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError(null);
    const nCheck = validateCharacterName(name);
    if (!nCheck.ok) {
      setFormError(nCheck.error);
      return;
    }
    if (nameStatus === 'taken') {
      setFormError('Ese nombre de personaje ya está en uso. Elige otro nombre único.');
      return;
    }
    const pwErr = validatePassword(password);
    if (pwErr) {
      setFormError(pwErr);
      return;
    }
    if (password !== passwordConfirm) {
      setFormError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      const initialPlayer = createNewPlayer(nCheck.displayName, hairColor, classId, avatarStyle);
      const { account, player: saved } = await registerCloudAccount(nCheck.displayName, password, initialPlayer);
      setPassword('');
      setPasswordConfirm('');
      onStartNew(saved, account);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const nCheck = validateCharacterName(loginName);
    if (!nCheck.ok) {
      setFormError(nCheck.error);
      return;
    }
    const pwErr = validatePassword(loginPassword);
    if (pwErr) {
      setFormError(pwErr);
      return;
    }
    setSubmitting(true);
    try {
      const { account, player: loaded } = await loginCloudAccount(nCheck.displayName, loginPassword);
      setLoginPassword('');
      onLoginSuccess(loaded, account);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  if (mode === 'title') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091522] p-4">
        <div className="w-full max-w-md rounded-2xl naval-card p-7 text-center space-y-5">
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

          {authLoading ? (
            <div className="rounded-lg border border-white/10 bg-[#0a1420] p-3 text-xs text-[#94a3b8] flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#38bdf8]" />
              Conectando con tu cuenta en la nube...
            </div>
          ) : savedPlayer ? (
            <div className="rounded-lg border border-[#d4a24c]/30 bg-[#0a1420] p-3 text-xs text-[#e2e8f0] space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold">
                <Cloud className={`w-3.5 h-3.5 ${cloudAccount ? 'text-[#4ade80]' : 'text-[#94a3b8]'}`} />
                <span className={cloudAccount ? 'text-[#4ade80]' : 'text-[#94a3b8]'}>
                  {cloudAccount ? 'Cuenta en la nube sincronizada' : 'Guardado local en este dispositivo'}
                </span>
              </div>
              <div>
                <span className="font-bold text-[#fbbf24]">{savedPlayer.name}</span> · Nv. {savedPlayer.level} · {CLASSES[savedPlayer.classId].name}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-[#38bdf8]/30 bg-[#0a1420] p-3 text-xs text-[#bae6fd]">
              Crea tu pirata con <strong>nombre único y contraseña</strong> para jugar desde cualquier dispositivo.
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
              onClick={() => {
                setFormError(null);
                setMode('create');
              }}
              className="w-full py-2.5 rounded-lg bg-[#0e7490] hover:bg-[#0891b2] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Crear Cuenta y Personaje
            </button>

            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setMode('login');
              }}
              className="w-full py-2.5 rounded-lg bg-[#1a2f45] hover:bg-[#23405e] border border-[#d4a24c]/30 text-[#f5efe1] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Iniciar Sesión (Otro Dispositivo)
            </button>

            {cloudAccount && (
              <button
                type="button"
                onClick={onLogout}
                className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#fca5a5] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Cerrar Sesión ({cloudAccount.displayName})
              </button>
            )}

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

  if (mode === 'login') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091522] p-4">
        <form onSubmit={handleLoginSubmit} className="w-full max-w-md rounded-2xl naval-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h1 className="font-display text-xl font-bold text-[#fbbf24] flex items-center gap-2">
                <LogIn className="w-5 h-5" /> Iniciar Sesión
              </h1>
              <p className="text-xs text-[#b7c4d6] mt-0.5">
                Entra a tu cuenta desde cualquier dispositivo
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setMode('title');
              }}
              className="text-xs text-[#cbd5e1] hover:text-white cursor-pointer"
            >
              Volver
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#d4a24c] mb-1">
                Nombre único del personaje
              </label>
              <input
                type="text"
                maxLength={18}
                autoComplete="username"
                placeholder="Ej: Luffy_77"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#091420] border border-[#d4a24c]/30 text-sm text-[#f5efe1]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#d4a24c] mb-1">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  maxLength={64}
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[#091420] border border-[#d4a24c]/30 text-sm text-[#f5efe1]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-white cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {formError && (
            <div className="rounded-lg border border-[#ef4444]/50 bg-[#2b0b0e] px-3 py-2 text-xs text-[#fecaca]">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#d4a24c] hover:bg-[#e5b55e] text-[#091522] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            {submitting ? 'Ingresando...' : 'Entrar a mi Cuenta'}
          </button>

          <div className="text-center text-xs text-[#94a3b8]">
            ¿Aún no tienes cuenta?{' '}
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setMode('create');
              }}
              className="text-[#38bdf8] font-bold hover:underline cursor-pointer"
            >
              Crear personaje
            </button>
          </div>
        </form>
      </div>
    );
  }

  const cls = CLASSES[classId];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#091522] p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-xl border-2 border-[#d4a24c]/45 bg-[#0f1f30] overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-white/10 bg-[#13263a] flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-[#fbbf24]">Crear Cuenta y Pirata</h1>
            <p className="text-xs text-[#b7c4d6]">
              Elige un nombre único y una contraseña para guardar tu personaje en la nube
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setMode('title');
            }}
            className="text-xs text-[#cbd5e1] hover:text-white cursor-pointer"
          >
            Volver
          </button>
        </div>

        <form onSubmit={handleRegisterSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
          <div className="md:col-span-7 space-y-4">
            {/* Unique Name + Live Availability Check */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#d4a24c]">
                  Nombre único del personaje
                </label>
                <span className="text-[11px] font-bold flex items-center gap-1">
                  {nameStatus === 'checking' && (
                    <span className="text-[#38bdf8] flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Comprobando...
                    </span>
                  )}
                  {nameStatus === 'available' && (
                    <span className="text-[#4ade80] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Disponible
                    </span>
                  )}
                  {nameStatus === 'taken' && (
                    <span className="text-[#f87171] flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5" /> Ya está en uso
                    </span>
                  )}
                  {nameStatus === 'invalid' && (
                    <span className="text-[#fbbf24]">Mínimo 3 caracteres</span>
                  )}
                </span>
              </div>
              <input
                type="text"
                maxLength={18}
                autoComplete="username"
                placeholder="Ej: Zoro_Roronoa"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-3.5 py-2 rounded-lg bg-[#091420] border text-sm text-[#f5efe1] ${
                  nameStatus === 'taken'
                    ? 'border-[#ef4444]'
                    : nameStatus === 'available'
                      ? 'border-[#4ade80]'
                      : 'border-[#d4a24c]/30'
                }`}
              />
            </div>

            {/* Password & Confirmation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#d4a24c] mb-1 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Contraseña (mín. 6)
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    maxLength={64}
                    autoComplete="new-password"
                    placeholder="Contraseña segura"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2 pr-9 rounded-lg bg-[#091420] border border-[#d4a24c]/30 text-sm text-[#f5efe1]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#d4a24c] mb-1">
                  Confirmar contraseña
                </label>
                <input
                  type={showPass ? 'text' : 'password'}
                  maxLength={64}
                  autoComplete="new-password"
                  placeholder="Repite la contraseña"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#091420] border border-[#d4a24c]/30 text-sm text-[#f5efe1]"
                />
              </div>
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

            {formError && (
              <div className="rounded-lg border border-[#ef4444]/50 bg-[#2b0b0e] px-3 py-2 text-xs text-[#fecaca]">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || nameStatus === 'taken'}
              className="w-full py-2.5 rounded-lg bg-[#d4a24c] hover:bg-[#e5b55e] text-[#091522] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              {submitting ? 'Creando cuenta...' : 'Crear Cuenta y Comenzar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
