import {
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { FIREBASE_PROJECT_ID, OperationType, auth, db, handleFirestoreError } from './firebase';
import { PlayerData } from './types';

export const ACCOUNT_SCHEMA_VERSION = 1;
const SYNTHETIC_DOMAIN = 'accounts.granlinea.app';

export interface CloudAccountMeta {
  uid: string;
  nameKey: string;
  displayName: string;
  isAdmin?: boolean;
}

/** Normalizes any pirate display name into a strict unique Firestore/Auth key (3..24 [a-z0-9_]). */
export function normalizeNameKey(rawName: string): string {
  return rawName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
}

export function validateCharacterName(rawName: string): { ok: true; displayName: string; nameKey: string } | { ok: false; error: string } {
  const displayName = rawName.trim().replace(/\s+/g, ' ');
  if (displayName.length < 3 || displayName.length > 18) {
    return { ok: false, error: 'El nombre debe tener entre 3 y 18 caracteres.' };
  }
  const nameKey = normalizeNameKey(displayName);
  if (nameKey.length < 3 || !/^[a-z0-9_]+$/.test(nameKey)) {
    return { ok: false, error: 'El nombre debe incluir al menos 3 letras o números.' };
  }
  return { ok: true, displayName, nameKey };
}

export function validatePassword(password: string): string | null {
  if (!password || password.length < 6) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (password.length > 64) {
    return 'La contraseña es demasiado larga (máximo 64 caracteres).';
  }
  return null;
}

function toSyntheticEmail(nameKey: string): string {
  return `${nameKey}@${SYNTHETIC_DOMAIN}`;
}

/** Recursively strips `undefined` values because Firestore rejects undefined fields inside Maps/Arrays. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err);

  if (code === 'auth/email-already-in-use') {
    return 'Ese nombre de personaje ya está registrado. Elige otro nombre único.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Nombre o contraseña incorrectos.';
  }
  if (code === 'auth/weak-password') {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Demasiados intentos seguidos. Espera unos segundos e inténtalo de nuevo.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Error de red. Verifica tu conexión a internet.';
  }
  if (code === 'auth/operation-not-allowed') {
    return `Activa "Correo electrónico/Contraseña" en Firebase Console (Proyecto: ${FIREBASE_PROJECT_ID} → Authentication → Sign-in method).`;
  }
  if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
    return 'Permisos insuficientes en la base de datos o ese nombre ya está ocupado.';
  }
  return 'No se pudo conectar con la base de datos. Inténtalo nuevamente.';
}

/** Checks if a unique character name is currently available (single doc get, no list query). */
export async function checkNameAvailability(rawName: string): Promise<'available' | 'taken' | 'invalid' | 'error'> {
  const valid = validateCharacterName(rawName);
  if (!valid.ok) return 'invalid';
  try {
    const snap = await getDoc(doc(db, 'usernames', valid.nameKey));
    return snap.exists() ? 'taken' : 'available';
  } catch (err) {
    console.warn('No se pudo verificar disponibilidad del nombre:', err);
    return 'error';
  }
}

/** Creates a brand-new account with unique name + password and atomically saves the character to Firestore. */
export async function registerCloudAccount(
  rawName: string,
  password: string,
  initialPlayer: PlayerData,
): Promise<{ account: CloudAccountMeta; player: PlayerData }> {
  const nameCheck = validateCharacterName(rawName);
  if (!nameCheck.ok) throw new Error(nameCheck.error);
  const pwErr = validatePassword(password);
  if (pwErr) throw new Error(pwErr);

  const { displayName, nameKey } = nameCheck;
  const usernameRef = doc(db, 'usernames', nameKey);

  // Fast pre-check before creating Auth credential
  try {
    const existingSnap = await getDoc(usernameRef);
    if (existingSnap.exists()) {
      throw new Error(`El nombre "${displayName}" ya está ocupado. Elige otro nombre único.`);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('ya está ocupado')) throw err;
    handleFirestoreError(err, OperationType.GET, `usernames/${nameKey}`);
  }

  let createdUser: User | null = null;
  try {
    const cred = await createUserWithEmailAndPassword(auth, toSyntheticEmail(nameKey), password);
    createdUser = cred.user;

    const cleanPlayer: PlayerData = stripUndefined({
      ...initialPlayer,
      name: displayName,
    });

    const batch = writeBatch(db);
    batch.set(usernameRef, {
      ownerUid: createdUser.uid,
      nameKey,
      displayName,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'players', createdUser.uid), {
      ownerUid: createdUser.uid,
      nameKey,
      displayName,
      saveData: cleanPlayer,
      schemaVersion: ACCOUNT_SCHEMA_VERSION,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const isAdmin = await checkIsAdmin(createdUser.uid);
    return {
      account: { uid: createdUser.uid, nameKey, displayName, isAdmin },
      player: cleanPlayer,
    };
  } catch (err) {
    // Roll back orphan Auth account if Firestore reservation batch lost a race condition
    if (createdUser) {
      try {
        await deleteUser(createdUser);
      } catch {
        // Ignore rollback failure
      }
    }
    throw new Error(friendlyAuthError(err));
  }
}

/** Signs in from any device using unique character name + password and loads the player's cloud save. */
export async function loginCloudAccount(
  rawName: string,
  password: string,
): Promise<{ account: CloudAccountMeta; player: PlayerData }> {
  const nameCheck = validateCharacterName(rawName);
  if (!nameCheck.ok) throw new Error(nameCheck.error);
  const pwErr = validatePassword(password);
  if (pwErr) throw new Error(pwErr);

  try {
    const cred = await signInWithEmailAndPassword(auth, toSyntheticEmail(nameCheck.nameKey), password);
    const loaded = await fetchCloudSave(cred.user.uid);
    if (!loaded) {
      throw new Error('La cuenta existe pero no se encontró su personaje guardado en la nube.');
    }
    return loaded;
  } catch (err) {
    if (err instanceof Error && err.message.includes('no se encontró su personaje')) throw err;
    throw new Error(friendlyAuthError(err));
  }
}

/** Checks Firestore /admins/{uid} to verify whether the signed-in user holds administrator privileges. */
export async function checkIsAdmin(uid: string): Promise<boolean> {
  if (!uid || auth.currentUser?.uid !== uid) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists() && snap.data()?.active !== false;
  } catch {
    return false;
  }
}

/** Fetches the authenticated user's own cloud save document. */
export async function fetchCloudSave(
  uid: string,
): Promise<{ account: CloudAccountMeta; player: PlayerData } | null> {
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as {
      ownerUid: string;
      nameKey: string;
      displayName: string;
      saveData: PlayerData;
    };
    if (!data?.saveData || !data?.displayName) return null;
    const isAdmin = await checkIsAdmin(uid);
    return {
      account: {
        uid: data.ownerUid || uid,
        nameKey: data.nameKey,
        displayName: data.displayName,
        isAdmin,
      },
      player: {
        ...data.saveData,
        name: data.displayName,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/** Saves the player's latest progress to Firestore (owner-only update). */
export async function saveCloudProgress(uid: string, player: PlayerData): Promise<void> {
  if (!uid || auth.currentUser?.uid !== uid) return;
  const path = `players/${uid}`;
  try {
    const cleanSave = stripUndefined(player);
    await updateDoc(doc(db, 'players', uid), {
      saveData: cleanSave,
      schemaVersion: ACCOUNT_SCHEMA_VERSION,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function logoutCloudAccount(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}
