export type DifficultyTier = 'facil' | 'medio' | 'desafio';

export type ChallengeType =
  | 'desconto_valor'
  | 'preco_final'
  | 'taxa_percentual'
  | 'comparar_ofertas';

export type ProductId =
  | 'skate'
  | 'mochila'
  | 'fone'
  | 'tenis'
  | 'robo'
  | 'bola'
  | 'violao'
  | 'camera';

export type ShopThemeId = 'classica' | 'padaria' | 'parque' | 'espacial';

export type ActiveView = 'jogar' | 'duelo' | 'tutorial' | 'conquistas' | 'ranking';

export interface BotOpponent {
  id: string;
  name: string;
  tier: DifficultyTier;
  avatarColor: string;
  minMs: number;
  maxMs: number;
  accuracy: number;
  description: string;
}

export interface DuelMatch {
  duelId: string;
  code: string;
  difficultyTier: DifficultyTier;
  status: 'waiting' | 'playing' | 'finished';
  hostUid: string;
  hostName: string;
  hostColor: string;
  hostScore: number;
  guestUid: string;
  guestName: string;
  guestColor: string;
  guestScore: number;
  currentRound: number;
  totalRounds: number;
  roundWinnerUid: string;
  winnerUid: string;
  seed: number;
}

export interface ProductDef {
  id: ProductId;
  name: string;
  category: string;
  accentHex: string;
}

export interface ChoiceTag {
  id: string;
  label: string;
  numericValue: number;
  isCorrect: boolean;
  colorClass: string;
}

export interface Challenge {
  id: string;
  tier: DifficultyTier;
  type: ChallengeType;
  productId: ProductId;
  productName: string;
  originalPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
  prompt: string;
  promoBanner: string;
  answerUnit: 'reais' | 'percentual';
  correctValue: number;
  choices: ChoiceTag[];
  hint: string;
  steps: string[];
  recommendedTutorialId: string;
}

export interface PlayerProgress {
  displayName: string;
  avatarColor: string;
  xp: number;
  coins: number;
  level: number;
  totalCorrect: number;
  totalAttempts: number;
  currentStreak: number;
  bestStreak: number;
  tenPercentMastery: number;
  difficultyTier: DifficultyTier;
  tutorialsCompleted: number;
  unlockedAchievements: string[];
  activeTheme: ShopThemeId;
  unlockedThemes: ShopThemeId[];
  publishedToLeaderboard: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  check: (p: PlayerProgress) => { unlocked: boolean; progress: number; target: number };
}

export interface ShopThemeDef {
  id: ShopThemeId;
  name: string;
  description: string;
  costCoins: number;
  skyHex: string;
  wallHex: string;
  awningA: string;
  awningB: string;
  accentHex: string;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  avatarColor: string;
  xp: number;
  level: number;
  bestStreak: number;
  accuracy: number;
  isPublic: boolean;
}

export interface TutorialLesson {
  id: string;
  title: string;
  subtitle: string;
  recommendedFor: DifficultyTier;
  defaultPrice: number;
  defaultPercent: number;
  explanation: string;
  tipFormula: string;
  practiceQuestion: string;
  practicePrice: number;
  practicePercent: number;
  practiceType: 'desconto_valor' | 'preco_final';
  practiceAnswer: number;
  practiceOptions: number[];
}

export interface SceneVisualState {
  productId: ProductId;
  productName: string;
  originalPrice: number;
  discountPercent: number;
  highlightBlocks: number;
  showVisualHint: boolean;
  cameraMode: 'play' | 'tutorial' | 'celebrate';
  theme: ShopThemeId;
  registerPreview: string | null;
  feedbackPulse: {
    id: number;
    type: 'correct' | 'wrong' | 'levelup' | 'none';
  };
  isDraggingOverRegister: boolean;
}
