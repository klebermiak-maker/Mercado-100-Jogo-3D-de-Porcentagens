import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Award } from 'lucide-react';
import { AchievementsModal } from './components/AchievementsModal';
import { BottomPlayDock } from './components/BottomPlayDock';
import { MarketScene3D } from './components/MarketScene3D';
import { RankingModal } from './components/RankingModal';
import { SpeedDuelOverlay } from './components/SpeedDuelOverlay';
import { TopBar } from './components/TopBar';
import { TutorialDrawer } from './components/TutorialDrawer';
import {
  ACHIEVEMENTS,
  AVATAR_COLORS,
  computeLevel,
  DIFFICULTY_META,
  generateChallenge,
  SHOP_THEMES,
} from './data/gameContent';
import {
  auth,
  loadPlayerProgress,
  signInWithGoogle,
  signOutPlayer,
  subscribeLeaderboard,
  syncPlayerAndLeaderboard,
} from './firebase';
import {
  ActiveView,
  Challenge,
  ChoiceTag,
  DifficultyTier,
  LeaderboardEntry,
  PlayerProgress,
  SceneVisualState,
  ShopThemeId,
} from './types/game';
import { sfx } from './utils/soundEffects';

const LOCAL_STORAGE_KEY = 'mercado100_progress_v1';

const DEFAULT_PROGRESS: PlayerProgress = {
  displayName: 'Estudante',
  avatarColor: AVATAR_COLORS[0],
  xp: 0,
  coins: 30,
  level: 1,
  totalCorrect: 0,
  totalAttempts: 0,
  currentStreak: 0,
  bestStreak: 0,
  tenPercentMastery: 0,
  difficultyTier: 'facil',
  tutorialsCompleted: 0,
  unlockedAchievements: [],
  activeTheme: 'classica',
  unlockedThemes: ['classica'],
  publishedToLeaderboard: false,
};

function loadLocalProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      unlockedThemes:
        Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
          ? parsed.unlockedThemes
          : ['classica'],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(loadLocalProgress);
  const [activeView, setActiveView] = useState<ActiveView>('jogar');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => sfx.muted);

  // Firebase Auth & Global Ranking State
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

  // Active Challenge & Adaptive Tracking
  const [challenge, setChallenge] = useState<Challenge>(() =>
    generateChallenge(loadLocalProgress().difficultyTier, null)
  );
  const [showVisualHint, setShowVisualHint] = useState(false);
  const [activeTutorialId, setActiveTutorialId] = useState<string>('blocos_100');
  const [tutorialVisual, setTutorialVisual] = useState<{ percent: number; price: number }>({
    percent: 25,
    price: 100,
  });

  const [adaptiveUpCount, setAdaptiveUpCount] = useState(0);
  const [mistakeCountOnChallenge, setMistakeCountOnChallenge] = useState(0);

  const [feedbackState, setFeedbackState] = useState<{
    status: 'idle' | 'correct' | 'wrong';
    selectedLabel: string | null;
    xpEarned: number;
    coinsEarned: number;
    adaptiveMessage: string | null;
    suggestTutorial: boolean;
  }>({
    status: 'idle',
    selectedLabel: null,
    xpEarned: 0,
    coinsEarned: 0,
    adaptiveMessage: null,
    suggestTutorial: false,
  });

  // 3D Scene Interaction & Toast Banner
  const [dragPreview, setDragPreview] = useState<{ label: string | null; over: boolean }>({
    label: null,
    over: false,
  });
  const [duelSceneState, setDuelSceneState] = useState<{
    challenge: Challenge | null;
    previewLabel: string | null;
    overRegister: boolean;
  }>({
    challenge: null,
    previewLabel: null,
    overRegister: false,
  });
  const [registerBounds, setRegisterBounds] = useState<{
    x: number;
    y: number;
    radius: number;
  } | null>(null);
  const [feedbackPulse, setFeedbackPulse] = useState<{
    id: number;
    type: 'correct' | 'wrong' | 'levelup' | 'none';
  }>({ id: 0, type: 'none' });
  const [toastBanner, setToastBanner] = useState<string | null>(null);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastBanner(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastBanner(null), 3600);
  }, []);

  // Save locally whenever progress updates
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore quota errors
    }
  }, [progress]);

  // Keyboard shortcut 'H' to toggle bottom dock Zen mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        activeView === 'jogar' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView]);

  // Helper to evaluate newly unlocked achievements
  const evaluateAchievements = useCallback(
    (draft: PlayerProgress): { updated: PlayerProgress; newlyUnlocked: string[] } => {
      const newlyUnlocked: string[] = [];
      let bonusCoins = 0;
      const unlockedSet = new Set(draft.unlockedAchievements);

      for (const ach of ACHIEVEMENTS) {
        if (!unlockedSet.has(ach.id) && ach.check(draft).unlocked) {
          unlockedSet.add(ach.id);
          newlyUnlocked.push(ach.title);
          bonusCoins += ach.rewardCoins;
        }
      }

      if (newlyUnlocked.length === 0) {
        return { updated: draft, newlyUnlocked: [] };
      }

      return {
        updated: {
          ...draft,
          coins: draft.coins + bonusCoins,
          unlockedAchievements: Array.from(unlockedSet),
        },
        newlyUnlocked,
      };
    },
    []
  );

  // Sync to Firestore safely when signed in
  const persistToCloud = useCallback(async (uid: string, nextProgress: PlayerProgress) => {
    try {
      await syncPlayerAndLeaderboard(uid, nextProgress);
    } catch (err) {
      console.error('Erro ao sincronizar progresso com Firebase:', err);
    }
  }, []);

  // Firebase Auth Subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (authUser) => {
      setUser(authUser);
      if (!authUser) return;

      try {
        const cloud = await loadPlayerProgress(authUser.uid);
        const local = progressRef.current;

        let merged: PlayerProgress;
        if (cloud) {
          const mergedAchievements = Array.from(
            new Set([...local.unlockedAchievements, ...(cloud.unlockedAchievements || [])])
          );
          const mergedThemes = Array.from(
            new Set([...local.unlockedThemes, ...(cloud.unlockedThemes || ['classica'])])
          ) as ShopThemeId[];
          const bestXp = Math.max(local.xp, cloud.xp || 0);
          merged = {
            ...local,
            displayName: cloud.displayName || authUser.displayName?.split(' ')[0] || local.displayName,
            avatarColor: cloud.avatarColor || local.avatarColor,
            xp: bestXp,
            coins: Math.max(local.coins, cloud.coins || 0),
            level: computeLevel(bestXp).level,
            totalCorrect: Math.max(local.totalCorrect, cloud.totalCorrect || 0),
            totalAttempts: Math.max(local.totalAttempts, cloud.totalAttempts || 0),
            bestStreak: Math.max(local.bestStreak, cloud.bestStreak || 0),
            difficultyTier: cloud.difficultyTier || local.difficultyTier,
            tutorialsCompleted: Math.max(local.tutorialsCompleted, cloud.tutorialsCompleted || 0),
            unlockedAchievements: mergedAchievements,
            activeTheme: cloud.activeTheme || local.activeTheme,
            unlockedThemes: mergedThemes,
            publishedToLeaderboard: true,
          };
        } else {
          const fallbackName = authUser.displayName?.trim().split(' ')[0] || 'Estudante';
          merged = {
            ...local,
            displayName: local.displayName === 'Estudante' ? fallbackName : local.displayName,
            publishedToLeaderboard: true,
          };
        }

        const { updated, newlyUnlocked } = evaluateAchievements(merged);
        setProgress(updated);
        if (newlyUnlocked.length > 0) {
          showToast(`Conquista desbloqueada: ${newlyUnlocked[0]}!`);
        }
        await persistToCloud(authUser.uid, updated);
      } catch (err) {
        console.error('Erro ao carregar perfil da nuvem:', err);
      }
    });
    return () => unsub();
  }, [evaluateAchievements, persistToCloud, showToast]);

  // Global Leaderboard Real-Time Subscription
  useEffect(() => {
    setLeaderboardLoading(true);
    const unsub = subscribeLeaderboard(
      (entries) => {
        setLeaderboard(entries);
        setLeaderboardLoading(false);
        setLeaderboardError(null);
      },
      (err) => {
        setLeaderboardError(err.message);
        setLeaderboardLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const handleSignIn = useCallback(async () => {
    setIsAuthLoading(true);
    try {
      await signInWithGoogle();
      showToast('Conta conectada! Seu progresso agora entra no Ranking Global.');
    } catch (err) {
      console.error('Login cancelado ou falhou:', err);
    } finally {
      setIsAuthLoading(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    await signOutPlayer();
    showToast('Você saiu da conta. Seu progresso local continua salvo!');
  }, [showToast]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sfx.muted = next;
      return next;
    });
  }, []);

  const handleChangeDifficulty = useCallback((tier: DifficultyTier) => {
    setProgress((prev) => {
      const next = { ...prev, difficultyTier: tier };
      if (auth.currentUser) persistToCloud(auth.currentUser.uid, next);
      return next;
    });
    setAdaptiveUpCount(0);
    setMistakeCountOnChallenge(0);
    setShowVisualHint(false);
    setFeedbackState({
      status: 'idle',
      selectedLabel: null,
      xpEarned: 0,
      coinsEarned: 0,
      adaptiveMessage: null,
      suggestTutorial: false,
    });
    setChallenge((prev) => generateChallenge(tier, prev.productId));
  }, [persistToCloud]);

  const handleSubmitChoice = useCallback(
    (tag: ChoiceTag) => {
      if (feedbackState.status === 'correct') return;

      if (tag.isCorrect) {
        const meta = DIFFICULTY_META[challenge.tier];
        const prevProgress = progressRef.current;
        const nextStreak = prevProgress.currentStreak + 1;
        const streakBonus = nextStreak >= 3 ? 10 : 0;
        const xpEarned = meta.xpReward + streakBonus;
        const coinsEarned = meta.coinReward + (nextStreak >= 3 ? 5 : 0);

        const nextXp = prevProgress.xp + xpEarned;
        const prevLevel = computeLevel(prevProgress.xp).level;
        const nextLevel = computeLevel(nextXp).level;
        const leveledUp = nextLevel > prevLevel;

        // Adaptive progression: 3 consecutive right answers promotes tier
        let nextTier = prevProgress.difficultyTier;
        let adaptiveMessage: string | null = null;
        const nextUpCount = adaptiveUpCount + 1;
        if (nextUpCount >= 3 && prevProgress.difficultyTier === 'facil') {
          nextTier = 'medio';
          adaptiveMessage = 'Dificuldade adaptada para Médio!';
          setAdaptiveUpCount(0);
        } else if (nextUpCount >= 3 && prevProgress.difficultyTier === 'medio') {
          nextTier = 'desafio';
          adaptiveMessage = 'Dificuldade adaptada para Desafio!';
          setAdaptiveUpCount(0);
        } else {
          setAdaptiveUpCount(nextUpCount);
        }

        const isTenPct = challenge.discountPercent === 10 || challenge.discountPercent === 20;

        const draft: PlayerProgress = {
          ...prevProgress,
          xp: nextXp,
          coins: prevProgress.coins + coinsEarned,
          level: nextLevel,
          totalCorrect: prevProgress.totalCorrect + 1,
          totalAttempts: prevProgress.totalAttempts + 1,
          currentStreak: nextStreak,
          bestStreak: Math.max(prevProgress.bestStreak, nextStreak),
          tenPercentMastery: prevProgress.tenPercentMastery + (isTenPct ? 1 : 0),
          difficultyTier: nextTier,
        };

        const { updated, newlyUnlocked } = evaluateAchievements(draft);
        setProgress(updated);

        if (leveledUp) {
          sfx.playLevelUp();
          setFeedbackPulse({ id: Date.now(), type: 'levelup' });
          showToast(`Parabéns! Você alcançou o Nível ${nextLevel}!`);
        } else {
          sfx.playCelebration(nextStreak);
          setFeedbackPulse({ id: Date.now(), type: 'correct' });
          if (newlyUnlocked.length > 0) {
            showToast(`Nova conquista: ${newlyUnlocked[0]}!`);
          }
        }

        setFeedbackState({
          status: 'correct',
          selectedLabel: tag.label,
          xpEarned,
          coinsEarned,
          adaptiveMessage,
          suggestTutorial: false,
        });

        if (auth.currentUser) {
          persistToCloud(auth.currentUser.uid, updated);
        }
      } else {
        sfx.playDropWrong();
        setFeedbackPulse({ id: Date.now(), type: 'wrong' });
        const nextMistakes = mistakeCountOnChallenge + 1;
        setMistakeCountOnChallenge(nextMistakes);
        setAdaptiveUpCount(0);
        setShowVisualHint(true);

        const prevProgress = progressRef.current;
        const updated: PlayerProgress = {
          ...prevProgress,
          totalAttempts: prevProgress.totalAttempts + 1,
          currentStreak: 0,
        };
        setProgress(updated);

        setFeedbackState({
          status: 'wrong',
          selectedLabel: tag.label,
          xpEarned: 0,
          coinsEarned: 0,
          adaptiveMessage: null,
          suggestTutorial: nextMistakes >= 2,
        });

        if (auth.currentUser) {
          persistToCloud(auth.currentUser.uid, updated);
        }
      }
    },
    [
      adaptiveUpCount,
      challenge,
      evaluateAchievements,
      feedbackState.status,
      mistakeCountOnChallenge,
      persistToCloud,
      showToast,
    ]
  );

  const handleNextChallenge = useCallback(() => {
    sfx.playTick(1.1);
    setMistakeCountOnChallenge(0);
    setShowVisualHint(false);
    setFeedbackState({
      status: 'idle',
      selectedLabel: null,
      xpEarned: 0,
      coinsEarned: 0,
      adaptiveMessage: null,
      suggestTutorial: false,
    });
    setChallenge((prev) => generateChallenge(progressRef.current.difficultyTier, prev.productId));
  }, []);

  const handleRetryChallenge = useCallback(() => {
    setFeedbackState({
      status: 'idle',
      selectedLabel: null,
      xpEarned: 0,
      coinsEarned: 0,
      adaptiveMessage: null,
      suggestTutorial: false,
    });
  }, []);

  const handleOpenTutorial = useCallback((tutorialId: string) => {
    setActiveTutorialId(tutorialId);
    setActiveView('tutorial');
  }, []);

  const handleSyncTutorialBlocks = useCallback((percent: number, price: number) => {
    setTutorialVisual({ percent, price });
  }, []);

  const handleCompleteTutorial = useCallback(() => {
    const prev = progressRef.current;
    const nextXp = prev.xp + 30;
    const draft: PlayerProgress = {
      ...prev,
      xp: nextXp,
      coins: prev.coins + 20,
      level: computeLevel(nextXp).level,
      tutorialsCompleted: prev.tutorialsCompleted + 1,
    };
    const { updated, newlyUnlocked } = evaluateAchievements(draft);
    setProgress(updated);
    setFeedbackPulse({ id: Date.now(), type: 'correct' });
    if (newlyUnlocked.length > 0) {
      showToast(`Conquista desbloqueada: ${newlyUnlocked[0]}!`);
    } else {
      showToast('Tutorial concluído! +30 XP e +20 moedas!');
    }
    if (auth.currentUser) {
      persistToCloud(auth.currentUser.uid, updated);
    }
  }, [evaluateAchievements, persistToCloud, showToast]);

  const handleUnlockOrSelectTheme = useCallback(
    (themeId: ShopThemeId) => {
      const theme = SHOP_THEMES.find((t) => t.id === themeId);
      if (!theme) return;
      const prev = progressRef.current;
      const alreadyOwned = prev.unlockedThemes.includes(themeId);
      if (!alreadyOwned && prev.coins < theme.costCoins) return;

      const updated: PlayerProgress = {
        ...prev,
        coins: alreadyOwned ? prev.coins : prev.coins - theme.costCoins,
        activeTheme: themeId,
        unlockedThemes: alreadyOwned
          ? prev.unlockedThemes
          : [...prev.unlockedThemes, themeId],
      };
      setProgress(updated);
      sfx.playLevelUp();
      showToast(`Tema "${theme.name}" aplicado na loja 3D!`);
      if (auth.currentUser) {
        persistToCloud(auth.currentUser.uid, updated);
      }
    },
    [persistToCloud, showToast]
  );

  const handleUpdateProfile = useCallback(
    (displayName: string, avatarColor: string) => {
      const updated: PlayerProgress = {
        ...progressRef.current,
        displayName: displayName.slice(0, 40),
        avatarColor,
      };
      setProgress(updated);
      if (auth.currentUser) {
        persistToCloud(auth.currentUser.uid, updated);
      }
    },
    [persistToCloud]
  );

  const handleDragPreviewChange = useCallback((label: string | null, over: boolean) => {
    setDragPreview({ label, over });
  }, []);

  const handleSyncDuelScene = useCallback(
    (payload: {
      challenge: Challenge | null;
      previewLabel: string | null;
      overRegister: boolean;
      pulse: 'correct' | 'wrong' | 'levelup' | null;
    }) => {
      setDuelSceneState({
        challenge: payload.challenge,
        previewLabel: payload.previewLabel,
        overRegister: payload.overRegister,
      });
      if (payload.pulse) {
        setFeedbackPulse({ id: Date.now(), type: payload.pulse });
      }
    },
    []
  );

  const handleCompleteDuelRewards = useCallback(
    (result: {
      won: boolean;
      tie: boolean;
      playerScore: number;
      correctAnswers: number;
      xpEarned: number;
      coinsEarned: number;
    }) => {
      const prev = progressRef.current;
      const nextXp = prev.xp + result.xpEarned;
      const nextLevel = computeLevel(nextXp).level;
      const draft: PlayerProgress = {
        ...prev,
        xp: nextXp,
        coins: prev.coins + result.coinsEarned,
        level: nextLevel,
        totalCorrect: prev.totalCorrect + result.correctAnswers,
        totalAttempts: prev.totalAttempts + 5,
        bestStreak: Math.max(prev.bestStreak, result.playerScore),
      };
      const { updated, newlyUnlocked } = evaluateAchievements(draft);
      setProgress(updated);
      if (newlyUnlocked.length > 0) {
        showToast(`Conquista desbloqueada: ${newlyUnlocked[0]}!`);
      } else {
        showToast(
          `Duelo concluído! +${result.xpEarned} XP e +${result.coinsEarned} moedas!`
        );
      }
      if (auth.currentUser) {
        persistToCloud(auth.currentUser.uid, updated);
      }
    },
    [evaluateAchievements, persistToCloud, showToast]
  );

  const sceneState = useMemo<SceneVisualState>(() => {
    const isTutorial = activeView === 'tutorial';
    const isDuel = activeView === 'duelo' && duelSceneState.challenge !== null;
    const activeCh = isDuel && duelSceneState.challenge ? duelSceneState.challenge : challenge;
    const blocks = isTutorial
      ? tutorialVisual.percent
      : activeCh.type === 'taxa_percentual' && !showVisualHint && feedbackState.status !== 'correct'
        ? 0
        : activeCh.discountPercent;

    return {
      productId: activeCh.productId,
      productName: isTutorial ? 'Modo Tutorial' : activeCh.productName,
      originalPrice: isTutorial ? tutorialVisual.price : activeCh.originalPrice,
      discountPercent: isTutorial ? tutorialVisual.percent : activeCh.discountPercent,
      highlightBlocks: blocks,
      showVisualHint: isDuel ? false : showVisualHint,
      cameraMode: isTutorial
        ? 'tutorial'
        : !isDuel && feedbackState.status === 'correct'
          ? 'celebrate'
          : 'play',
      theme: progress.activeTheme,
      registerPreview: isDuel
        ? duelSceneState.previewLabel
        : feedbackState.status !== 'idle'
          ? feedbackState.selectedLabel
          : dragPreview.label,
      feedbackPulse,
      isDraggingOverRegister: isDuel ? duelSceneState.overRegister : dragPreview.over,
    };
  }, [
    activeView,
    challenge,
    dragPreview,
    duelSceneState,
    feedbackPulse,
    feedbackState.selectedLabel,
    feedbackState.status,
    progress.activeTheme,
    showVisualHint,
    tutorialVisual,
  ]);

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Full-Bleed 3D Boutique Canvas (Isolated Ref Container) */}
      <MarketScene3D
        sceneState={sceneState}
        onRegisterScreenBounds={setRegisterBounds}
      />

      {/* Semantic DOM UI Overlay Layer */}
      <div className="pointer-events-none fixed inset-0 z-10">
        <TopBar
          activeView={activeView}
          onSelectView={(view) => {
            if (view === 'tutorial') {
              setActiveTutorialId(challenge.recommendedTutorialId);
            }
            setActiveView(view);
          }}
          progress={progress}
          isSignedIn={Boolean(user)}
          isAuthLoading={isAuthLoading}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          muted={muted}
          onToggleMute={handleToggleMute}
        />

        {/* Achievement / Level-Up Notification Toast */}
        {toastBanner && (
          <div className="pointer-events-auto fixed top-[102px] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md">
            <Award className="h-4 w-4 shrink-0" />
            <span>{toastBanner}</span>
          </div>
        )}

        {/* Active View Overlay */}
        {activeView === 'jogar' && (
          <BottomPlayDock
            challenge={challenge}
            difficultyTier={progress.difficultyTier}
            onChangeDifficulty={handleChangeDifficulty}
            collapsed={dockCollapsed}
            onToggleCollapsed={() => setDockCollapsed((c) => !c)}
            showVisualHint={showVisualHint}
            onToggleVisualHint={() => setShowVisualHint((v) => !v)}
            feedbackState={feedbackState}
            registerBounds={registerBounds}
            onSubmitChoice={handleSubmitChoice}
            onNextChallenge={handleNextChallenge}
            onRetryChallenge={handleRetryChallenge}
            onOpenTutorial={handleOpenTutorial}
            onDragPreviewChange={handleDragPreviewChange}
          />
        )}

        {activeView === 'duelo' && (
          <SpeedDuelOverlay
            progress={progress}
            currentUid={user?.uid || null}
            isAuthLoading={isAuthLoading}
            onSignIn={handleSignIn}
            registerBounds={registerBounds}
            onSyncDuelScene={handleSyncDuelScene}
            onCompleteDuelRewards={handleCompleteDuelRewards}
            onCloseToSolo={() => setActiveView('jogar')}
          />
        )}

        {activeView === 'tutorial' && (
          <TutorialDrawer
            initialLessonId={activeTutorialId}
            onSyncVisualBlocks={handleSyncTutorialBlocks}
            onCompleteLesson={handleCompleteTutorial}
            onClose={() => setActiveView('jogar')}
          />
        )}

        {activeView === 'conquistas' && (
          <AchievementsModal
            progress={progress}
            onUnlockOrSelectTheme={handleUnlockOrSelectTheme}
            onClose={() => setActiveView('jogar')}
          />
        )}

        {activeView === 'ranking' && (
          <RankingModal
            entries={leaderboard}
            loading={leaderboardLoading}
            error={leaderboardError}
            currentUid={user?.uid || null}
            progress={progress}
            isAuthLoading={isAuthLoading}
            onSignIn={handleSignIn}
            onUpdateProfile={handleUpdateProfile}
            onClose={() => setActiveView('jogar')}
          />
        )}
      </div>
    </div>
  );
}
