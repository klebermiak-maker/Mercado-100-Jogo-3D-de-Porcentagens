import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Clock,
  Copy,
  GripVertical,
  LogIn,
  Play,
  RotateCcw,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { BOT_OPPONENTS, DIFFICULTY_META, generateDuelDeck } from '../data/gameContent';
import {
  advanceOnlineRoundTimeout,
  cancelWaitingDuel,
  claimOnlineRoundWin,
  createOnlineDuel,
  joinOnlineDuelByCode,
  subscribeDuelMatch,
  subscribeWaitingDuels,
} from '../firebase';
import {
  BotOpponent,
  Challenge,
  ChoiceTag,
  DifficultyTier,
  DuelMatch,
  PlayerProgress,
} from '../types/game';
import { sfx } from '../utils/soundEffects';

const ROUND_DURATION_MS = 15000;
const TOTAL_ROUNDS = 5;

interface SpeedDuelOverlayProps {
  progress: PlayerProgress;
  currentUid: string | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
  registerBounds: { x: number; y: number; radius: number } | null;
  onSyncDuelScene: (payload: {
    challenge: Challenge | null;
    previewLabel: string | null;
    overRegister: boolean;
    pulse: 'correct' | 'wrong' | 'levelup' | null;
  }) => void;
  onCompleteDuelRewards: (result: {
    won: boolean;
    tie: boolean;
    playerScore: number;
    correctAnswers: number;
    xpEarned: number;
    coinsEarned: number;
  }) => void;
  onCloseToSolo: () => void;
}

interface DragState {
  tag: ChoiceTag;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  moved: boolean;
  overDropZone: boolean;
}

interface BotMatchState {
  bot: BotOpponent;
  deck: Challenge[];
  roundIndex: number;
  playerScore: number;
  botScore: number;
  phase: 'playing' | 'round_break' | 'finished';
  lastRoundBanner: string | null;
  lastRoundWinner: 'player' | 'bot' | 'timeout' | null;
  reactionTimesMs: number[];
}

export const SpeedDuelOverlay: React.FC<SpeedDuelOverlayProps> = ({
  progress,
  currentUid,
  isAuthLoading,
  onSignIn,
  registerBounds,
  onSyncDuelScene,
  onCompleteDuelRewards,
  onCloseToSolo,
}) => {
  const [lobbyTab, setLobbyTab] = useState<'bot' | 'online'>('bot');
  const [onlineDifficulty, setOnlineDifficulty] = useState<DifficultyTier>(
    progress.difficultyTier
  );
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Open waiting rooms list
  const [waitingDuels, setWaitingDuels] = useState<DuelMatch[]>([]);

  // Active Bot Match
  const [botMatch, setBotMatch] = useState<BotMatchState | null>(null);

  // Active Online Match
  const [activeDuelId, setActiveDuelId] = useState<string | null>(null);
  const [onlineMatch, setOnlineMatch] = useState<DuelMatch | null>(null);
  const [onlineBanner, setOnlineBanner] = useState<string | null>(null);
  const [onlineReactionTimes, setOnlineReactionTimes] = useState<number[]>([]);

  // Shared Round Timer & Wrong Penalty State
  const [timeLeftMs, setTimeLeftMs] = useState<number>(ROUND_DURATION_MS);
  const [wrongLockUntil, setWrongLockUntil] = useState<number>(0);
  const [wrongMessage, setWrongMessage] = useState<string | null>(null);
  const [rewardsClaimed, setRewardsClaimed] = useState(false);

  // Drag & Drop State
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;

  const roundStartRef = useRef<number>(Date.now());
  const lastSecondTickRef = useRef<number>(15);
  const prevOnlineRoundRef = useRef<number>(-1);
  const prevOnlineStatusRef = useRef<string>('waiting');

  const onlineDeck = useMemo(() => {
    if (!onlineMatch) return [];
    return generateDuelDeck(onlineMatch.difficultyTier, onlineMatch.seed, onlineMatch.totalRounds);
  }, [onlineMatch?.difficultyTier, onlineMatch?.seed, onlineMatch?.totalRounds]);

  // Active challenge (either Bot or Online)
  const activeChallenge: Challenge | null = useMemo(() => {
    if (botMatch && botMatch.phase !== 'finished') {
      return botMatch.deck[botMatch.roundIndex] || null;
    }
    if (onlineMatch && onlineMatch.status === 'playing') {
      return onlineDeck[onlineMatch.currentRound] || null;
    }
    return null;
  }, [botMatch, onlineMatch, onlineDeck]);

  const isPlayingActive =
    (botMatch !== null && botMatch.phase === 'playing') ||
    (onlineMatch !== null && onlineMatch.status === 'playing');

  // Sync current duel product/challenge to the 3D Boutique Scene
  useEffect(() => {
    onSyncDuelScene({
      challenge: activeChallenge,
      previewLabel: drag?.overDropZone ? drag.tag.label : null,
      overRegister: Boolean(drag?.overDropZone),
      pulse: null,
    });
  }, [activeChallenge, drag?.overDropZone, drag?.tag.label, onSyncDuelScene]);

  // Subscribe to waiting rooms when signed in on Online Lobby
  useEffect(() => {
    if (!currentUid || lobbyTab !== 'online' || activeDuelId || botMatch) return;
    const unsub = subscribeWaitingDuels(
      (duels) => {
        setWaitingDuels(duels.filter((d) => d.hostUid !== currentUid));
      },
      () => {
        setWaitingDuels([]);
      }
    );
    return () => unsub();
  }, [currentUid, lobbyTab, activeDuelId, botMatch]);

  // Subscribe to active online match document
  useEffect(() => {
    if (!activeDuelId) {
      setOnlineMatch(null);
      return;
    }
    prevOnlineRoundRef.current = -1;
    prevOnlineStatusRef.current = 'waiting';
    const unsub = subscribeDuelMatch(
      activeDuelId,
      (match) => {
        setOnlineMatch(match);
      },
      (err) => {
        setOnlineError(err.message);
      }
    );
    return () => unsub();
  }, [activeDuelId]);

  // React to online match state/round transitions
  useEffect(() => {
    if (!onlineMatch || !currentUid) return;

    const prevStatus = prevOnlineStatusRef.current;
    const prevRound = prevOnlineRoundRef.current;

    if (prevStatus !== 'playing' && onlineMatch.status === 'playing') {
      sfx.playDuelStart();
      roundStartRef.current = Date.now();
      lastSecondTickRef.current = 15;
      setTimeLeftMs(ROUND_DURATION_MS);
      setWrongMessage(null);
      setOnlineBanner('Duelo iniciado! Calcule mais rápido que seu oponente!');
      setTimeout(() => setOnlineBanner(null), 2000);
    }

    if (prevRound !== -1 && onlineMatch.currentRound !== prevRound) {
      roundStartRef.current = Date.now();
      lastSecondTickRef.current = 15;
      setTimeLeftMs(ROUND_DURATION_MS);
      setWrongMessage(null);

      if (onlineMatch.roundWinnerUid === currentUid) {
        sfx.playCelebration(2);
        onSyncDuelScene({
          challenge: onlineDeck[onlineMatch.currentRound] || null,
          previewLabel: null,
          overRegister: false,
          pulse: 'correct',
        });
        setOnlineBanner('Você foi mais rápido nesta rodada! +1 ponto');
      } else if (onlineMatch.roundWinnerUid === 'timeout') {
        sfx.playDropWrong();
        setOnlineBanner('Tempo esgotado na rodada anterior!');
      } else if (onlineMatch.roundWinnerUid) {
        sfx.playDropWrong();
        const oppName =
          onlineMatch.hostUid === currentUid ? onlineMatch.guestName : onlineMatch.hostName;
        setOnlineBanner(`${oppName || 'Oponente'} acertou primeiro!`);
      }
      setTimeout(() => setOnlineBanner(null), 2100);
    }

    if (
      onlineMatch.status === 'finished' &&
      onlineMatch.winnerUid !== 'cancelled' &&
      !rewardsClaimed
    ) {
      setRewardsClaimed(true);
      const isHost = onlineMatch.hostUid === currentUid;
      const myScore = isHost ? onlineMatch.hostScore : onlineMatch.guestScore;
      const won = onlineMatch.winnerUid === currentUid;
      const tie = onlineMatch.winnerUid === 'empate';
      const xpEarned = myScore * 30 + (won ? 80 : tie ? 40 : 20);
      const coinsEarned = myScore * 15 + (won ? 50 : tie ? 25 : 10);
      if (won) sfx.playLevelUp();
      onCompleteDuelRewards({
        won,
        tie,
        playerScore: myScore,
        correctAnswers: myScore,
        xpEarned,
        coinsEarned,
      });
    }

    prevOnlineStatusRef.current = onlineMatch.status;
    prevOnlineRoundRef.current = onlineMatch.currentRound;
  }, [onlineMatch, currentUid, onlineDeck, rewardsClaimed, onCompleteDuelRewards, onSyncDuelScene]);

  // Bot Match AI Timer (schedules bot's solve attempt each round)
  useEffect(() => {
    if (!botMatch || botMatch.phase !== 'playing') return;

    const { bot, roundIndex } = botMatch;
    const botDelayMs =
      bot.minMs + Math.random() * Math.max(500, bot.maxMs - bot.minMs);
    const botWillSucceed = Math.random() <= bot.accuracy;

    const timer = window.setTimeout(() => {
      if (!botWillSucceed) {
        // Bot makes a mistake and tries again 2.5s later
        return;
      }
      setBotMatch((prev) => {
        if (!prev || prev.phase !== 'playing' || prev.roundIndex !== roundIndex) return prev;
        sfx.playDropWrong();
        onSyncDuelScene({
          challenge: prev.deck[prev.roundIndex] || null,
          previewLabel: null,
          overRegister: false,
          pulse: 'wrong',
        });
        return {
          ...prev,
          botScore: prev.botScore + 1,
          phase: 'round_break',
          lastRoundWinner: 'bot',
          lastRoundBanner: `${prev.bot.name} acertou primeiro!`,
        };
      });
    }, botDelayMs);

    return () => window.clearTimeout(timer);
  }, [botMatch?.phase, botMatch?.roundIndex, botMatch?.bot.id, onSyncDuelScene]);

  // Advance Bot Match after brief round-break flash
  useEffect(() => {
    if (!botMatch || botMatch.phase !== 'round_break') return;
    const timer = window.setTimeout(() => {
      setBotMatch((prev) => {
        if (!prev || prev.phase !== 'round_break') return prev;
        const nextRound = prev.roundIndex + 1;
        if (nextRound >= prev.deck.length) {
          return { ...prev, phase: 'finished' };
        }
        roundStartRef.current = Date.now();
        lastSecondTickRef.current = 15;
        setTimeLeftMs(ROUND_DURATION_MS);
        setWrongMessage(null);
        return {
          ...prev,
          roundIndex: nextRound,
          phase: 'playing',
          lastRoundBanner: null,
          lastRoundWinner: null,
        };
      });
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [botMatch?.phase]);

  // Award rewards once when Bot Match finishes
  useEffect(() => {
    if (!botMatch || botMatch.phase !== 'finished' || rewardsClaimed) return;
    setRewardsClaimed(true);
    const won = botMatch.playerScore > botMatch.botScore;
    const tie = botMatch.playerScore === botMatch.botScore;
    const tierMult =
      botMatch.bot.tier === 'desafio' ? 1.5 : botMatch.bot.tier === 'medio' ? 1.25 : 1;
    const xpEarned = Math.round((botMatch.playerScore * 25 + (won ? 60 : tie ? 30 : 15)) * tierMult);
    const coinsEarned = Math.round(
      (botMatch.playerScore * 15 + (won ? 40 : tie ? 20 : 10)) * tierMult
    );
    if (won) {
      sfx.playLevelUp();
      onSyncDuelScene({
        challenge: null,
        previewLabel: null,
        overRegister: false,
        pulse: 'levelup',
      });
    }
    onCompleteDuelRewards({
      won,
      tie,
      playerScore: botMatch.playerScore,
      correctAnswers: botMatch.playerScore,
      xpEarned,
      coinsEarned,
    });
  }, [botMatch, rewardsClaimed, onCompleteDuelRewards, onSyncDuelScene]);

  // Live 15-second Countdown Stopwatch Loop (runs for both Bot & Online matches!)
  useEffect(() => {
    if (!isPlayingActive) return;

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - roundStartRef.current;
      const remaining = Math.max(0, ROUND_DURATION_MS - elapsed);
      setTimeLeftMs(remaining);

      const wholeSec = Math.ceil(remaining / 1000);
      if (wholeSec < lastSecondTickRef.current && wholeSec > 0 && wholeSec <= 4) {
        lastSecondTickRef.current = wholeSec;
        sfx.playCountdownTick(wholeSec <= 2);
      }

      if (remaining <= 0) {
        if (botMatch && botMatch.phase === 'playing') {
          sfx.playDropWrong();
          setBotMatch((prev) => {
            if (!prev || prev.phase !== 'playing') return prev;
            return {
              ...prev,
              phase: 'round_break',
              lastRoundWinner: 'timeout',
              lastRoundBanner: 'Tempo esgotado! Próximo desconto...',
            };
          });
        } else if (onlineMatch && onlineMatch.status === 'playing' && activeDuelId) {
          // Host triggers timeout advance cleanly via transaction
          if (onlineMatch.hostUid === currentUid) {
            advanceOnlineRoundTimeout(activeDuelId, onlineMatch.currentRound).catch(() => {});
          }
        }
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [isPlayingActive, botMatch, onlineMatch, activeDuelId, currentUid]);

  // Start Bot Match
  const startBotDuel = (bot: BotOpponent) => {
    const seed = Math.floor(1 + Math.random() * 999990);
    const deck = generateDuelDeck(bot.tier, seed, TOTAL_ROUNDS);
    sfx.playDuelStart();
    roundStartRef.current = Date.now();
    lastSecondTickRef.current = 15;
    setTimeLeftMs(ROUND_DURATION_MS);
    setWrongMessage(null);
    setRewardsClaimed(false);
    setBotMatch({
      bot,
      deck,
      roundIndex: 0,
      playerScore: 0,
      botScore: 0,
      phase: 'playing',
      lastRoundBanner: null,
      lastRoundWinner: null,
      reactionTimesMs: [],
    });
  };

  // Create Online Duel Room
  const handleCreateRoom = async () => {
    if (!currentUid) return;
    setOnlineBusy(true);
    setOnlineError(null);
    setRewardsClaimed(false);
    setOnlineReactionTimes([]);
    try {
      const { duelId } = await createOnlineDuel(
        currentUid,
        progress.displayName,
        progress.avatarColor,
        onlineDifficulty
      );
      sfx.playTick(1.1);
      setActiveDuelId(duelId);
    } catch (err) {
      setOnlineError(err instanceof Error ? err.message : 'Não foi possível criar a sala.');
    } finally {
      setOnlineBusy(false);
    }
  };

  // Join Online Duel Room
  const handleJoinRoom = async (codeToJoin: string) => {
    if (!currentUid) return;
    setOnlineBusy(true);
    setOnlineError(null);
    setRewardsClaimed(false);
    setOnlineReactionTimes([]);
    try {
      const { duelId } = await joinOnlineDuelByCode(
        codeToJoin,
        currentUid,
        progress.displayName,
        progress.avatarColor
      );
      setActiveDuelId(duelId);
      setRoomCodeInput('');
    } catch (err) {
      setOnlineError(err instanceof Error ? err.message : 'Erro ao entrar na sala.');
    } finally {
      setOnlineBusy(false);
    }
  };

  const handleLeaveDuel = async () => {
    if (onlineMatch && onlineMatch.status === 'waiting' && onlineMatch.hostUid === currentUid) {
      try {
        await cancelWaitingDuel(onlineMatch.duelId);
      } catch {
        // ignore cancel error
      }
    }
    setBotMatch(null);
    setActiveDuelId(null);
    setOnlineMatch(null);
    setWrongMessage(null);
    setOnlineBanner(null);
    setRewardsClaimed(false);
  };

  // Submit Answer in Active Duel (Bot or Online)
  const submitDuelAnswer = useCallback(
    async (tag: ChoiceTag) => {
      if (!activeChallenge || !isPlayingActive) return;
      if (Date.now() < wrongLockUntil) return;

      const reactionMs = Date.now() - roundStartRef.current;

      if (tag.isCorrect) {
        if (botMatch && botMatch.phase === 'playing') {
          sfx.playCelebration(botMatch.playerScore + 1);
          onSyncDuelScene({
            challenge: activeChallenge,
            previewLabel: tag.label,
            overRegister: false,
            pulse: 'correct',
          });
          setBotMatch((prev) => {
            if (!prev || prev.phase !== 'playing') return prev;
            return {
              ...prev,
              playerScore: prev.playerScore + 1,
              phase: 'round_break',
              lastRoundWinner: 'player',
              lastRoundBanner: `Você acertou em ${(reactionMs / 1000).toFixed(1)}s! +1 ponto`,
              reactionTimesMs: [...prev.reactionTimesMs, reactionMs],
            };
          });
        } else if (onlineMatch && onlineMatch.status === 'playing' && activeDuelId && currentUid) {
          setOnlineReactionTimes((prev) => [...prev, reactionMs]);
          try {
            await claimOnlineRoundWin(activeDuelId, onlineMatch.currentRound, currentUid);
          } catch (err) {
            console.error('Erro ao registrar ponto online:', err);
          }
        }
      } else {
        sfx.playDropWrong();
        onSyncDuelScene({
          challenge: activeChallenge,
          previewLabel: tag.label,
          overRegister: false,
          pulse: 'wrong',
        });
        setWrongLockUntil(Date.now() + 900);
        setWrongMessage(`Ops! ${tag.label} não é o valor certo. Tente rápido outra etiqueta!`);
        window.setTimeout(() => setWrongMessage(null), 1300);
      }
    },
    [
      activeChallenge,
      isPlayingActive,
      wrongLockUntil,
      botMatch,
      onlineMatch,
      activeDuelId,
      currentUid,
      onSyncDuelScene,
    ]
  );

  // Drag & Drop Logic (reusing same seamless 3D register + dock target behavior!)
  const isPointInDropTarget = useCallback(
    (clientX: number, clientY: number): boolean => {
      const el = dropZoneRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const pad = 18;
        if (
          clientX >= rect.left - pad &&
          clientX <= rect.right + pad &&
          clientY >= rect.top - pad &&
          clientY <= rect.bottom + pad
        ) {
          return true;
        }
      }
      if (registerBounds) {
        if (Math.hypot(clientX - registerBounds.x, clientY - registerBounds.y) <= registerBounds.radius) {
          return true;
        }
      }
      return false;
    },
    [registerBounds]
  );

  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      const moved = cur.moved || dist > 6;
      const overDropZone = isPointInDropTarget(e.clientX, e.clientY);

      if (!cur.moved && moved) sfx.playDragStart();
      if (!cur.overDropZone && overDropZone && moved) sfx.playDropZoneEnter();

      setDrag({ ...cur, currentX: e.clientX, currentY: e.clientY, moved, overDropZone });
    };

    const handleUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      setDrag(null);
      if (!cur) return;
      const over = isPointInDropTarget(e.clientX, e.clientY);
      if (over || !cur.moved) {
        if (!cur.moved) sfx.playChoiceClick();
        submitDuelAnswer(cur.tag);
      } else {
        sfx.playDragCancel();
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [drag !== null, isPointInDropTarget, submitDuelAnswer]);

  const startTagPointer = (e: React.PointerEvent, tag: ChoiceTag) => {
    if (!isPlayingActive || Date.now() < wrongLockUntil) return;
    e.preventDefault();
    sfx.playPickup();
    setDrag({
      tag,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      moved: false,
      overDropZone: false,
    });
  };

  // Derived HUD metrics for Stopwatch & Scoreboard
  const showHud =
    (botMatch !== null && botMatch.phase !== 'finished') ||
    (onlineMatch !== null && onlineMatch.status === 'playing');

  const hudLeftName = botMatch
    ? progress.displayName
    : onlineMatch?.hostUid === currentUid
      ? onlineMatch.hostName
      : onlineMatch?.guestName || progress.displayName;
  const hudLeftColor = botMatch
    ? progress.avatarColor
    : onlineMatch?.hostUid === currentUid
      ? onlineMatch.hostColor
      : onlineMatch?.guestColor || progress.avatarColor;
  const hudLeftScore = botMatch
    ? botMatch.playerScore
    : onlineMatch?.hostUid === currentUid
      ? onlineMatch.hostScore
      : onlineMatch?.guestScore || 0;

  const hudRightName = botMatch
    ? botMatch.bot.name
    : onlineMatch?.hostUid === currentUid
      ? onlineMatch.guestName || 'Oponente'
      : onlineMatch?.hostName || 'Oponente';
  const hudRightColor = botMatch
    ? botMatch.bot.avatarColor
    : onlineMatch?.hostUid === currentUid
      ? onlineMatch.guestColor
      : onlineMatch?.hostColor || '#0D9488';
  const hudRightScore = botMatch
    ? botMatch.botScore
    : onlineMatch?.hostUid === currentUid
      ? onlineMatch.guestScore
      : onlineMatch?.hostScore || 0;

  const hudRound = botMatch
    ? Math.min(TOTAL_ROUNDS, botMatch.roundIndex + 1)
    : Math.min(TOTAL_ROUNDS, (onlineMatch?.currentRound || 0) + 1);

  const timeRatio = Math.max(0, Math.min(1, timeLeftMs / ROUND_DURATION_MS));
  const timerUrgent = timeLeftMs <= 3800;
  const timerWarning = timeLeftMs <= 7000 && !timerUrgent;

  const avgTimeSec = (times: number[]) =>
    times.length > 0
      ? (times.reduce((a, b) => a + b, 0) / times.length / 1000).toFixed(1)
      : '—';

  return (
    <>
      {/* Dragged Tag Ghost */}
      {drag && drag.moved && (
        <div
          className={`pointer-events-none fixed z-50 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-xl border-2 px-5 py-3 shadow-lg ${drag.tag.colorClass} ${
            drag.overDropZone ? 'scale-110 ring-4 ring-sky-400/50' : 'scale-105'
          }`}
          style={{ left: drag.currentX, top: drag.currentY }}
        >
          <span className="font-mono-num text-lg font-extrabold">{drag.tag.label}</span>
        </div>
      )}

      {/* TOP-CENTER STOPWATCH & LIVE SCOREBOARD HUD (Visible on game screen during duel!) */}
      {showHud && (
        <div className="pointer-events-auto fixed top-[98px] left-1/2 z-20 w-[94vw] max-w-[660px] -translate-x-1/2">
          <div className="rounded-2xl border border-slate-200 bg-white/96 px-4 py-2.5 shadow-md">
            <div className="grid grid-cols-3 items-center gap-2">
              {/* Player Score */}
              <div className="flex items-center gap-2">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: hudLeftColor }}
                >
                  {hudLeftName.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">{hudLeftName}</p>
                  <p className="font-mono-num text-sm font-extrabold text-[#0284C7]">
                    {hudLeftScore} pts
                  </p>
                </div>
              </div>

              {/* Center Live Stopwatch */}
              <div className="flex flex-col items-center">
                <div
                  className={`flex items-center gap-1.5 font-mono-num text-xl font-extrabold sm:text-2xl ${
                    timerUrgent
                      ? 'text-rose-600'
                      : timerWarning
                        ? 'text-amber-600'
                        : 'text-slate-900'
                  }`}
                >
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>{(timeLeftMs / 1000).toFixed(1)}s</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  Rodada {hudRound} de {TOTAL_ROUNDS}
                </span>
              </div>

              {/* Opponent Score */}
              <div className="flex items-center justify-end gap-2 text-right">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">{hudRightName}</p>
                  <p className="font-mono-num text-sm font-extrabold text-[#EA580C]">
                    {hudRightScore} pts
                  </p>
                </div>
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: hudRightColor }}
                >
                  {hudRightName.charAt(0).toUpperCase()}
                </span>
              </div>
            </div>

            {/* Smooth GPU Countdown Bar */}
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full transition-colors duration-150 ${
                  timerUrgent
                    ? 'bg-rose-500'
                    : timerWarning
                      ? 'bg-amber-500'
                      : 'bg-[#0284C7]'
                }`}
                style={{
                  width: '100%',
                  transform: `scaleX(${timeRatio})`,
                  transformOrigin: 'left',
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM DOCK: LOBBY, WAITING ROOM, ACTIVE RACE, OR RESULTS */}
      <div className="pointer-events-auto fixed bottom-4 left-1/2 z-20 w-[94vw] max-w-[920px] -translate-x-1/2">
        <div
          className={`rounded-2xl border border-slate-200 bg-white/96 p-4 shadow-xl sm:p-5 ${
            wrongMessage ? 'animate-gentle-shake' : ''
          }`}
        >
          {/* STATE 1: FINISHED MATCH SUMMARY */}
          {(botMatch?.phase === 'finished' ||
            (onlineMatch?.status === 'finished' && onlineMatch.winnerUid !== 'cancelled')) && (
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Trophy className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-slate-900">
                    {(() => {
                      if (botMatch) {
                        if (botMatch.playerScore > botMatch.botScore)
                          return `Vitória contra ${botMatch.bot.name}!`;
                        if (botMatch.playerScore === botMatch.botScore)
                          return `Empate emocionante com ${botMatch.bot.name}!`;
                        return `${botMatch.bot.name} levou esta por pouco!`;
                      }
                      if (onlineMatch && currentUid) {
                        if (onlineMatch.winnerUid === currentUid) return 'Vitória no Duelo Online!';
                        if (onlineMatch.winnerUid === 'empate') return 'Empate no Duelo Online!';
                        return 'Seu oponente venceu esta corrida!';
                      }
                      return 'Duelo encerrado!';
                    })()}
                  </h2>
                  <p className="mt-1 font-mono-num text-xs font-semibold text-slate-600">
                    Placar final:{' '}
                    <span className="text-slate-900">
                      {botMatch
                        ? `${botMatch.playerScore} × ${botMatch.botScore}`
                        : onlineMatch
                          ? `${
                              onlineMatch.hostUid === currentUid
                                ? onlineMatch.hostScore
                                : onlineMatch.guestScore
                            } × ${
                              onlineMatch.hostUid === currentUid
                                ? onlineMatch.guestScore
                                : onlineMatch.hostScore
                            }`
                          : '0 × 0'}
                    </span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span>
                      Tempo médio:{' '}
                      {avgTimeSec(botMatch ? botMatch.reactionTimesMs : onlineReactionTimes)}s
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {botMatch && (
                  <button
                    type="button"
                    onClick={() => startBotDuel(botMatch.bot)}
                    className="flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Revanche</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLeaveDuel}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  Escolher Oponente
                </button>
              </div>
            </div>
          )}

          {/* STATE 2: ONLINE WAITING ROOM */}
          {onlineMatch && onlineMatch.status === 'waiting' && (
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#0284C7]">
                  Sala Online Aberta · {DIFFICULTY_META[onlineMatch.difficultyTier].label}
                </p>
                <h2 className="font-display mt-0.5 text-lg font-bold text-slate-900">
                  Aguardando outro jogador entrar na sala...
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Compartilhe este código com um colega para correr juntos em tempo real:
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-2">
                  <span className="font-mono-num text-lg font-extrabold tracking-wider text-slate-900">
                    {onlineMatch.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(onlineMatch.code).catch(() => {});
                      sfx.playTick(1.2);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 1800);
                    }}
                    className="flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleLeaveDuel}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Cancelar</span>
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: ACTIVE RACE ROUND (BOT OR ONLINE) */}
          {activeChallenge &&
            ((botMatch && botMatch.phase !== 'finished') ||
              (onlineMatch && onlineMatch.status === 'playing')) && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[#EA580C]">{activeChallenge.promoBanner}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-600">
                      Quem acertar primeiro leva o ponto!
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLeaveDuel}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Sair do Duelo
                  </button>
                </div>

                {/* Round Flash Banner */}
                {(botMatch?.lastRoundBanner || onlineBanner || wrongMessage) && (
                  <div
                    className={`mt-2.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                      botMatch?.lastRoundWinner === 'player' ||
                      onlineBanner?.includes('mais rápido')
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {botMatch?.lastRoundBanner || onlineBanner || wrongMessage}
                  </div>
                )}

                <h2 className="font-display mt-2.5 text-base font-bold text-slate-900 sm:text-lg">
                  {activeChallenge.prompt}
                </h2>

                <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-12">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-8">
                    {activeChallenge.choices.map((tag) => {
                      const isDragged = drag?.tag.id === tag.id && drag.moved;
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          disabled={!isPlayingActive}
                          onPointerDown={(e) => startTagPointer(e, tag)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              sfx.playChoiceClick();
                              submitDuelAnswer(tag);
                            }
                          }}
                          className={`flex min-h-[54px] cursor-grab items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2.5 font-bold shadow-xs transition-transform active:cursor-grabbing hover:-translate-y-0.5 disabled:opacity-55 ${tag.colorClass} ${
                            isDragged ? 'opacity-35' : 'opacity-100'
                          }`}
                        >
                          <GripVertical className="h-4 w-4 opacity-50" aria-hidden="true" />
                          <span className="font-mono-num text-base sm:text-lg">{tag.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    ref={dropZoneRef}
                    className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-3 py-2 text-center transition-colors md:col-span-4 ${
                      drag?.overDropZone
                        ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                        : 'border-slate-300 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span className="text-xs font-bold">
                      {drag?.overDropZone
                        ? 'Solte rápido!'
                        : 'Clique ou arraste no Caixa 3D'}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      5 rodadas · 15s por cálculo
                    </span>
                  </div>
                </div>
              </div>
            )}

          {/* STATE 4: DUEL LOBBY (CHOOSE BOT OR ONLINE) */}
          {!botMatch && !onlineMatch && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Swords className="h-5 w-5 text-[#EA580C]" />
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-slate-900">
                      Duelo de Velocidade
                    </h2>
                    <p className="text-xs text-slate-600">
                      5 rodadas cronometradas de 15 segundos — quem calcular o desconto primeiro marca ponto!
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        sfx.playTick(0.8);
                        setLobbyTab('bot');
                      }}
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        lobbyTab === 'bot'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Bot className="h-3.5 w-3.5" />
                      <span>Contra Bot</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sfx.playTick(1.1);
                        setLobbyTab('online');
                      }}
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        lobbyTab === 'online'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>Online</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onCloseToSolo}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Voltar
                  </button>
                </div>
              </div>

              {lobbyTab === 'bot' ? (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {BOT_OPPONENTS.map((bot) => (
                    <div
                      key={bot.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                            style={{ backgroundColor: bot.avatarColor }}
                          >
                            {bot.name.charAt(0)}
                          </span>
                          <div>
                            <h3 className="font-display text-sm font-bold text-slate-900">
                              {bot.name}
                            </h3>
                            <p className="text-[11px] font-semibold text-slate-500">
                              {DIFFICULTY_META[bot.tier].label}
                            </p>
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-slate-600">{bot.description}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => startBotDuel(bot)}
                        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#EA580C] py-2 text-xs font-bold text-white transition-colors hover:bg-[#C2410C]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Desafiar Bot</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : !currentUid ? (
                <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-4 sm:flex-row">
                  <div className="text-xs text-slate-700">
                    <p className="font-bold text-slate-900">
                      Entre com sua conta Google para duelar ao vivo com colegas!
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Crie uma sala com código ou entre em uma sala aberta em tempo real.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={isAuthLoading}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C] disabled:opacity-60"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>{isAuthLoading ? 'Conectando...' : 'Entrar com Google'}</span>
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
                  {/* Create New Online Room */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 md:col-span-5">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Criar Nova Sala
                    </h3>
                    <div className="mt-2 flex items-center gap-1 rounded-lg bg-white p-0.5 border border-slate-200">
                      {(['facil', 'medio', 'desafio'] as DifficultyTier[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setOnlineDifficulty(t)}
                          className={`flex-1 rounded-md py-1 text-xs font-semibold transition-colors ${
                            onlineDifficulty === t
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t === 'facil' ? 'Fácil' : t === 'medio' ? 'Médio' : 'Desafio'}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={onlineBusy}
                      onClick={handleCreateRoom}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0284C7] py-2 text-xs font-bold text-white hover:bg-[#0369A1] disabled:opacity-60"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{onlineBusy ? 'Criando sala...' : 'Criar Sala Online'}</span>
                    </button>
                  </div>

                  {/* Join by Code or Open Rooms */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 md:col-span-7">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Entrar em uma Sala
                    </h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (roomCodeInput.trim()) handleJoinRoom(roomCodeInput);
                      }}
                      className="mt-2 flex gap-2"
                    >
                      <input
                        type="text"
                        maxLength={12}
                        placeholder="Código (ex: K7P4M2)"
                        value={roomCodeInput}
                        onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                        className="font-mono-num flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold uppercase text-slate-900 focus:border-[#EA580C] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={onlineBusy || !roomCodeInput.trim()}
                        className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        Entrar
                      </button>
                    </form>

                    {onlineError && (
                      <p className="mt-2 text-xs font-semibold text-rose-600">{onlineError}</p>
                    )}

                    {/* Open waiting rooms */}
                    <div className="mt-2.5">
                      {waitingDuels.length === 0 ? (
                        <p className="text-[11px] text-slate-500">
                          Nenhuma sala aberta no momento — crie uma sala ou digite o código de um amigo!
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {waitingDuels.slice(0, 4).map((room) => (
                            <button
                              key={room.duelId}
                              type="button"
                              disabled={onlineBusy}
                              onClick={() => handleJoinRoom(room.code)}
                              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-[#0284C7] hover:bg-sky-50"
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-sm"
                                style={{ backgroundColor: room.hostColor }}
                              />
                              <span className="max-w-[95px] truncate">{room.hostName}</span>
                              <span className="font-mono-num text-[11px] text-[#0284C7]">
                                {room.code}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
