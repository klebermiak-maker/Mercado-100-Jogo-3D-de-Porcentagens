import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { DifficultyTier, DuelMatch, LeaderboardEntry, PlayerProgress } from './types/game';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

function sanitizeDisplayName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Estudante';
  return cleaned.slice(0, 40);
}

function sanitizeHexColor(hex: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#2563EB';
}

export async function loadPlayerProgress(uid: string): Promise<Partial<PlayerProgress> | null> {
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      displayName: typeof data.displayName === 'string' ? data.displayName : 'Estudante',
      avatarColor: typeof data.avatarColor === 'string' ? data.avatarColor : '#2563EB',
      xp: typeof data.xp === 'number' ? data.xp : 0,
      coins: typeof data.coins === 'number' ? data.coins : 0,
      level: typeof data.level === 'number' ? data.level : 1,
      totalCorrect: typeof data.totalCorrect === 'number' ? data.totalCorrect : 0,
      totalAttempts: typeof data.totalAttempts === 'number' ? data.totalAttempts : 0,
      bestStreak: typeof data.bestStreak === 'number' ? data.bestStreak : 0,
      difficultyTier:
        data.difficultyTier === 'facil' ||
        data.difficultyTier === 'medio' ||
        data.difficultyTier === 'desafio'
          ? data.difficultyTier
          : 'facil',
      tutorialsCompleted: typeof data.tutorialsCompleted === 'number' ? data.tutorialsCompleted : 0,
      unlockedAchievements: Array.isArray(data.unlockedAchievements)
        ? data.unlockedAchievements.slice(0, 20)
        : [],
      activeTheme:
        data.activeTheme === 'classica' ||
        data.activeTheme === 'padaria' ||
        data.activeTheme === 'parque' ||
        data.activeTheme === 'espacial'
          ? data.activeTheme
          : 'classica',
      unlockedThemes: Array.isArray(data.unlockedThemes) && data.unlockedThemes.length > 0
        ? data.unlockedThemes.slice(0, 10)
        : ['classica'],
      publishedToLeaderboard: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncPlayerAndLeaderboard(
  uid: string,
  progress: PlayerProgress
): Promise<void> {
  const playerPath = `players/${uid}`;
  const leaderPath = `leaderboard/${uid}`;

  const safeName = sanitizeDisplayName(progress.displayName);
  const safeColor = sanitizeHexColor(progress.avatarColor);
  const safeXp = Math.max(0, Math.min(1000000, Math.round(progress.xp)));
  const safeCoins = Math.max(0, Math.min(1000000, Math.round(progress.coins)));
  const safeLevel = Math.max(1, Math.min(50, Math.round(progress.level)));
  const safeCorrect = Math.max(0, Math.min(100000, Math.round(progress.totalCorrect)));
  const safeAttempts = Math.max(safeCorrect, Math.min(200000, Math.round(progress.totalAttempts)));
  const safeStreak = Math.max(0, Math.min(10000, Math.round(progress.bestStreak)));
  const safeTutorials = Math.max(0, Math.min(1000, Math.round(progress.tutorialsCompleted)));
  const safeAchievements = progress.unlockedAchievements
    .filter((a) => typeof a === 'string' && a.length >= 1 && a.length <= 40)
    .slice(0, 20);
  const validThemes = ['classica', 'padaria', 'parque', 'espacial'] as const;
  const safeThemes = progress.unlockedThemes.filter((t) =>
    (validThemes as readonly string[]).includes(t)
  );
  if (safeThemes.length === 0) safeThemes.push('classica');

  const accuracy =
    safeAttempts > 0 ? Math.min(100, Math.round((safeCorrect / safeAttempts) * 100)) : 100;

  try {
    const playerRef = doc(db, 'players', uid);
    const existingPlayer = await getDoc(playerRef);
    if (!existingPlayer.exists()) {
      await setDoc(playerRef, {
        uid,
        displayName: safeName,
        avatarColor: safeColor,
        xp: safeXp,
        coins: safeCoins,
        level: safeLevel,
        totalCorrect: safeCorrect,
        totalAttempts: safeAttempts,
        bestStreak: safeStreak,
        difficultyTier: progress.difficultyTier,
        tutorialsCompleted: safeTutorials,
        unlockedAchievements: safeAchievements,
        activeTheme: progress.activeTheme,
        unlockedThemes: safeThemes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(playerRef, {
        displayName: safeName,
        avatarColor: safeColor,
        xp: safeXp,
        coins: safeCoins,
        level: safeLevel,
        totalCorrect: safeCorrect,
        totalAttempts: safeAttempts,
        bestStreak: safeStreak,
        difficultyTier: progress.difficultyTier,
        tutorialsCompleted: safeTutorials,
        unlockedAchievements: safeAchievements,
        activeTheme: progress.activeTheme,
        unlockedThemes: safeThemes,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, playerPath);
  }

  try {
    const leaderRef = doc(db, 'leaderboard', uid);
    const existingLeader = await getDoc(leaderRef);
    if (!existingLeader.exists()) {
      await setDoc(leaderRef, {
        uid,
        displayName: safeName,
        avatarColor: safeColor,
        xp: safeXp,
        level: safeLevel,
        bestStreak: safeStreak,
        accuracy,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(leaderRef, {
        displayName: safeName,
        avatarColor: safeColor,
        xp: safeXp,
        level: safeLevel,
        bestStreak: safeStreak,
        accuracy,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, leaderPath);
  }
}

export function subscribeLeaderboard(
  onData: (entries: LeaderboardEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'leaderboard';
  const q = query(
    collection(db, path),
    where('xp', '>=', 0),
    orderBy('xp', 'desc'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: LeaderboardEntry[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          uid: typeof d.uid === 'string' ? d.uid : docSnap.id,
          displayName: typeof d.displayName === 'string' ? d.displayName : 'Estudante',
          avatarColor: typeof d.avatarColor === 'string' ? d.avatarColor : '#2563EB',
          xp: typeof d.xp === 'number' ? d.xp : 0,
          level: typeof d.level === 'number' ? d.level : 1,
          bestStreak: typeof d.bestStreak === 'number' ? d.bestStreak : 0,
          accuracy: typeof d.accuracy === 'number' ? d.accuracy : 100,
          isPublic: Boolean(d.isPublic),
        });
      });
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function mapDocToDuel(id: string, d: Record<string, unknown>): DuelMatch {
  return {
    duelId: typeof d.duelId === 'string' ? d.duelId : id,
    code: typeof d.code === 'string' ? d.code : id,
    difficultyTier:
      d.difficultyTier === 'facil' ||
      d.difficultyTier === 'medio' ||
      d.difficultyTier === 'desafio'
        ? d.difficultyTier
        : 'facil',
    status:
      d.status === 'waiting' || d.status === 'playing' || d.status === 'finished'
        ? d.status
        : 'waiting',
    hostUid: typeof d.hostUid === 'string' ? d.hostUid : '',
    hostName: typeof d.hostName === 'string' ? d.hostName : 'Anfitrião',
    hostColor: typeof d.hostColor === 'string' ? d.hostColor : '#2563EB',
    hostScore: typeof d.hostScore === 'number' ? d.hostScore : 0,
    guestUid: typeof d.guestUid === 'string' ? d.guestUid : '',
    guestName: typeof d.guestName === 'string' ? d.guestName : '',
    guestColor: typeof d.guestColor === 'string' ? d.guestColor : '#0D9488',
    guestScore: typeof d.guestScore === 'number' ? d.guestScore : 0,
    currentRound: typeof d.currentRound === 'number' ? d.currentRound : 0,
    totalRounds: typeof d.totalRounds === 'number' ? d.totalRounds : 5,
    roundWinnerUid: typeof d.roundWinnerUid === 'string' ? d.roundWinnerUid : '',
    winnerUid: typeof d.winnerUid === 'string' ? d.winnerUid : '',
    seed: typeof d.seed === 'number' ? d.seed : 1001,
  };
}

export async function createOnlineDuel(
  uid: string,
  displayName: string,
  avatarColor: string,
  difficultyTier: DifficultyTier
): Promise<{ duelId: string; code: string }> {
  const code = generateRoomCode();
  const duelId = `duel_${code}`;
  const path = `duels/${duelId}`;
  const seed = Math.floor(1 + Math.random() * 999990);

  try {
    await setDoc(doc(db, 'duels', duelId), {
      duelId,
      code,
      difficultyTier,
      status: 'waiting',
      hostUid: uid,
      hostName: sanitizeDisplayName(displayName),
      hostColor: sanitizeHexColor(avatarColor),
      hostScore: 0,
      guestUid: '',
      guestName: '',
      guestColor: '#0D9488',
      guestScore: 0,
      currentRound: 0,
      totalRounds: 5,
      roundWinnerUid: '',
      winnerUid: '',
      seed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { duelId, code };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeWaitingDuels(
  onData: (duels: DuelMatch[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'duels';
  const q = query(collection(db, path), where('status', '==', 'waiting'), limit(12));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: DuelMatch[] = [];
      snapshot.forEach((docSnap) => {
        list.push(mapDocToDuel(docSnap.id, docSnap.data() as Record<string, unknown>));
      });
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function joinOnlineDuelByCode(
  rawCode: string,
  uid: string,
  displayName: string,
  avatarColor: string
): Promise<{ duelId: string }> {
  const normalized = rawCode
    .trim()
    .toUpperCase()
    .replace(/^DUEL_/, '')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
  if (normalized.length < 4) {
    throw new Error('Digite um código de sala válido.');
  }
  const duelId = `duel_${normalized}`;
  const path = `duels/${duelId}`;
  const ref = doc(db, 'duels', duelId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error('Sala não encontrada. Verifique o código digitado.');
      }
      const d = snap.data();
      if (d.status !== 'waiting' || d.guestUid !== '') {
        throw new Error('Esta sala já começou ou foi encerrada.');
      }
      if (d.hostUid === uid) {
        throw new Error('Você já é o anfitrião desta sala!');
      }
      tx.update(ref, {
        guestUid: uid,
        guestName: sanitizeDisplayName(displayName),
        guestColor: sanitizeHexColor(avatarColor),
        status: 'playing',
        updatedAt: serverTimestamp(),
      });
    });
    return { duelId };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Sala não encontrada') ||
        error.message.includes('Esta sala já começou') ||
        error.message.includes('Você já é o anfitrião'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeDuelMatch(
  duelId: string,
  onData: (match: DuelMatch | null) => void,
  onError: (err: Error) => void
): () => void {
  const path = `duels/${duelId}`;
  return onSnapshot(
    doc(db, 'duels', duelId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapDocToDuel(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function claimOnlineRoundWin(
  duelId: string,
  expectedRound: number,
  winnerUid: string
): Promise<boolean> {
  const path = `duels/${duelId}`;
  const ref = doc(db, 'duels', duelId);
  try {
    let won = false;
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const d = snap.data();
      if (d.status !== 'playing' || d.currentRound !== expectedRound) return;

      const isHost = d.hostUid === winnerUid;
      const isGuest = d.guestUid === winnerUid;
      if (!isHost && !isGuest) return;

      const nextHostScore = isHost ? (d.hostScore as number) + 1 : (d.hostScore as number);
      const nextGuestScore = isGuest ? (d.guestScore as number) + 1 : (d.guestScore as number);
      const nextRound = expectedRound + 1;
      const totalRounds = (d.totalRounds as number) || 5;
      const finished = nextRound >= totalRounds;
      const finalWinner = finished
        ? nextHostScore > nextGuestScore
          ? (d.hostUid as string)
          : nextGuestScore > nextHostScore
            ? (d.guestUid as string)
            : 'empate'
        : '';

      tx.update(ref, {
        hostScore: nextHostScore,
        guestScore: nextGuestScore,
        currentRound: nextRound,
        roundWinnerUid: winnerUid,
        status: finished ? 'finished' : 'playing',
        winnerUid: finalWinner,
        updatedAt: serverTimestamp(),
      });
      won = true;
    });
    return won;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function advanceOnlineRoundTimeout(
  duelId: string,
  expectedRound: number
): Promise<void> {
  const path = `duels/${duelId}`;
  const ref = doc(db, 'duels', duelId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const d = snap.data();
      if (d.status !== 'playing' || d.currentRound !== expectedRound) return;

      const nextRound = expectedRound + 1;
      const totalRounds = (d.totalRounds as number) || 5;
      const finished = nextRound >= totalRounds;
      const hostScore = d.hostScore as number;
      const guestScore = d.guestScore as number;
      const finalWinner = finished
        ? hostScore > guestScore
          ? (d.hostUid as string)
          : guestScore > hostScore
            ? (d.guestUid as string)
            : 'empate'
        : '';

      tx.update(ref, {
        hostScore,
        guestScore,
        currentRound: nextRound,
        roundWinnerUid: 'timeout',
        status: finished ? 'finished' : 'playing',
        winnerUid: finalWinner,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelWaitingDuel(duelId: string): Promise<void> {
  const path = `duels/${duelId}`;
  try {
    await updateDoc(doc(db, 'duels', duelId), {
      status: 'finished',
      winnerUid: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
