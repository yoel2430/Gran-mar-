export type KeybindAction =
  | 'left'
  | 'right'
  | 'jump'
  | 'attack'
  | 'interact'
  | 'skill1'
  | 'skill2'
  | 'skill3'
  | 'skill4'
  | 'fruit1'
  | 'fruit2'
  | 'ultimateZ'
  | 'hakiArmadura'
  | 'hakiObservacion'
  | 'despertarR'
  | 'inventario'
  | 'stats'
  | 'habilidades'
  | 'mapa';

export interface GameSettings {
  keybinds: Record<KeybindAction, string>;
  masterVolume: number; // 0..1
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  screenShake: boolean;
  damageNumbers: boolean;
  showOtherPlayers: boolean;
  showRemoteNames: boolean;
  showEmotes: boolean;
  showTouchControls: boolean;
  uiScale: 'compacto' | 'normal' | 'grande';
}

export const SETTINGS_STORAGE_KEY = 'gran_linea_2d_settings_v1';

export const DEFAULT_KEYBINDS: Record<KeybindAction, string> = {
  left: 'a',
  right: 'd',
  jump: 'w',
  attack: 'j',
  interact: 'e',
  skill1: 'u',
  skill2: 'i',
  skill3: 'o',
  skill4: 'p',
  fruit1: 'k',
  fruit2: 'l',
  ultimateZ: 'z',
  hakiArmadura: 'h',
  hakiObservacion: 'g',
  despertarR: 'r',
  inventario: 'b',
  stats: 'c',
  habilidades: 'v',
  mapa: 'm',
};

export const DEFAULT_SETTINGS: GameSettings = {
  keybinds: { ...DEFAULT_KEYBINDS },
  masterVolume: 0.85,
  bgmEnabled: true,
  sfxEnabled: true,
  screenShake: true,
  damageNumbers: true,
  showOtherPlayers: true,
  showRemoteNames: true,
  showEmotes: true,
  showTouchControls: false,
  uiScale: 'normal',
};

export const KEYBIND_GROUPS: {
  title: string;
  items: { action: KeybindAction; label: string; hint?: string }[];
}[] = [
  {
    title: 'Movimiento y Combate',
    items: [
      { action: 'left', label: 'Mover Izquierda', hint: 'También funciona ←' },
      { action: 'right', label: 'Mover Derecha', hint: 'También funciona →' },
      { action: 'jump', label: 'Saltar', hint: 'También funciona ↑ / Espacio' },
      { action: 'attack', label: 'Ataque Básico' },
      { action: 'interact', label: 'Interactuar / Barco' },
    ],
  },
  {
    title: 'Habilidades y Fruta',
    items: [
      { action: 'skill1', label: 'Habilidad 1' },
      { action: 'skill2', label: 'Habilidad 2' },
      { action: 'skill3', label: 'Habilidad 3' },
      { action: 'skill4', label: 'Habilidad 4' },
      { action: 'fruit1', label: 'Fruta Habilidad 1' },
      { action: 'fruit2', label: 'Fruta Habilidad 2' },
      { action: 'ultimateZ', label: 'Definitiva Despertar' },
    ],
  },
  {
    title: 'Haki y Menús',
    items: [
      { action: 'hakiArmadura', label: 'Haki Armadura' },
      { action: 'hakiObservacion', label: 'Haki Observación' },
      { action: 'despertarR', label: 'Modo Furia / Despertar' },
      { action: 'inventario', label: 'Mochila / Inventario' },
      { action: 'stats', label: 'Estadísticas' },
      { action: 'habilidades', label: 'Habilidades / Maestría' },
      { action: 'mapa', label: 'Mapa Mundial' },
    ],
  },
];

export function formatKeyLabel(key: string): string {
  if (!key) return '?';
  if (key === ' ') return 'ESPACIO';
  if (key === 'arrowup') return '↑';
  if (key === 'arrowdown') return '↓';
  if (key === 'arrowleft') return '←';
  if (key === 'arrowright') return '→';
  if (key === 'shift') return 'SHIFT';
  if (key === 'control') return 'CTRL';
  if (key === 'enter') return 'ENTER';
  return key.toUpperCase();
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.masterVolume))
          : DEFAULT_SETTINGS.masterVolume,
      keybinds: {
        ...DEFAULT_KEYBINDS,
        ...(parsed.keybinds || {}),
      },
    };
  } catch {
    return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  }
}

export function saveSettings(s: GameSettings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Ignore storage errors
  }
}
