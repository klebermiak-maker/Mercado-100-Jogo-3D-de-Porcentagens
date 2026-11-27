/**
 * Security Rules Specification & Dirty Dozen Verification Suite for Mercado 100%.
 * Reference test suite matching security_spec.md invariants.
 */

export interface DirtyDozenCase {
  id: string;
  description: string;
  collection: 'players' | 'leaderboard';
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Identity spoofing: userA attempts to create /players/userB',
    collection: 'players',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userB', displayName: 'Impostor' },
  },
  {
    id: 'DD-02',
    description: 'UID mismatch: document id userA with payload uid userB',
    collection: 'players',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userB', displayName: 'Mismatch' },
  },
  {
    id: 'DD-03',
    description: 'Unverified email user attempts to write profile',
    collection: 'players',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Shadow field injection (isAdmin: true)',
    collection: 'players',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', isAdmin: true },
  },
  {
    id: 'DD-05',
    description: 'Resource poisoning: displayName > 40 characters',
    collection: 'players',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', displayName: 'A'.repeat(150) },
  },
  {
    id: 'DD-06',
    description: 'ID poisoning: invalid document ID characters',
    collection: 'players',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Array overflow: unlockedAchievements length > 20',
    collection: 'players',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { unlockedAchievements: Array.from({ length: 25 }, (_, i) => `ach_${i}`) },
  },
  {
    id: 'DD-08',
    description: 'Out-of-range stat poisoning: negative or excessive XP/accuracy',
    collection: 'leaderboard',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { xp: 999999999, accuracy: 150 },
  },
  {
    id: 'DD-09',
    description: 'Client timestamp spoofing on create/update',
    collection: 'players',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'DD-10',
    description: 'Immutable field tampering: changing createdAt or uid on update',
    collection: 'players',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'otherUser' },
  },
  {
    id: 'DD-11',
    description: 'Listing private /players collection or non-public leaderboard entry',
    collection: 'players',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Cross-user leaderboard tampering: userA updates /leaderboard/userB',
    collection: 'leaderboard',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { xp: 0 },
  },
];
