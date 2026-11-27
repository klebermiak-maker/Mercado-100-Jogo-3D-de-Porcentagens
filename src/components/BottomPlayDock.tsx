import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  GripVertical,
  HelpCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { DIFFICULTY_META } from '../data/gameContent';
import { Challenge, ChoiceTag, DifficultyTier } from '../types/game';
import { sfx } from '../utils/soundEffects';

interface BottomPlayDockProps {
  challenge: Challenge;
  difficultyTier: DifficultyTier;
  onChangeDifficulty: (tier: DifficultyTier) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  showVisualHint: boolean;
  onToggleVisualHint: () => void;
  feedbackState: {
    status: 'idle' | 'correct' | 'wrong';
    selectedLabel: string | null;
    xpEarned: number;
    coinsEarned: number;
    adaptiveMessage: string | null;
    suggestTutorial: boolean;
  };
  registerBounds: { x: number; y: number; radius: number } | null;
  onSubmitChoice: (tag: ChoiceTag) => void;
  onNextChallenge: () => void;
  onRetryChallenge: () => void;
  onOpenTutorial: (tutorialId: string) => void;
  onDragPreviewChange: (label: string | null, overRegister: boolean) => void;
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

export const BottomPlayDock: React.FC<BottomPlayDockProps> = ({
  challenge,
  difficultyTier,
  onChangeDifficulty,
  collapsed,
  onToggleCollapsed,
  showVisualHint,
  onToggleVisualHint,
  feedbackState,
  registerBounds,
  onSubmitChoice,
  onNextChallenge,
  onRetryChallenge,
  onOpenTutorial,
  onDragPreviewChange,
}) => {
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;

  const isPointInDropTarget = useCallback(
    (clientX: number, clientY: number): boolean => {
      // 1. Check dock drop zone rectangle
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
      // 2. Also allow dropping directly onto the 3D Cash Register!
      if (registerBounds) {
        const dx = clientX - registerBounds.x;
        const dy = clientY - registerBounds.y;
        if (Math.hypot(dx, dy) <= registerBounds.radius) {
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

      if (!cur.moved && moved) {
        sfx.playDragStart();
      }
      if (!cur.overDropZone && overDropZone && moved) {
        sfx.playDropZoneEnter();
      }

      setDrag({
        ...cur,
        currentX: e.clientX,
        currentY: e.clientY,
        moved,
        overDropZone,
      });

      onDragPreviewChange(overDropZone ? cur.tag.label : null, overDropZone);
    };

    const handleUp = (e: PointerEvent) => {
      const cur = dragRef.current;
      setDrag(null);
      onDragPreviewChange(null, false);
      if (!cur) return;

      const over = isPointInDropTarget(e.clientX, e.clientY);
      // Either dragged onto the drop zone / 3D register OR clicked cleanly without dragging
      if (over || !cur.moved) {
        if (!cur.moved) {
          sfx.playChoiceClick();
        }
        onSubmitChoice(cur.tag);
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
  }, [drag !== null, isPointInDropTarget, onDragPreviewChange, onSubmitChoice]);

  const startDrag = (e: React.PointerEvent, tag: ChoiceTag) => {
    if (feedbackState.status === 'correct') return;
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

  return (
    <>
      {/* Floating Dragged Price Tag Ghost */}
      {drag && drag.moved && (
        <div
          className={`pointer-events-none fixed z-50 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-xl border-2 px-5 py-3 shadow-lg transition-transform duration-75 ${drag.tag.colorClass} ${
            drag.overDropZone ? 'scale-110 ring-4 ring-sky-400/50' : 'scale-105'
          }`}
          style={{ left: drag.currentX, top: drag.currentY }}
        >
          <span className="font-mono-num text-lg font-extrabold">{drag.tag.label}</span>
        </div>
      )}

      {/* Unified Collapsible Bottom Control & Challenge Dock */}
      <div
        className={`pointer-events-auto fixed bottom-4 left-1/2 z-20 w-[94vw] max-w-[920px] -translate-x-1/2 transition-transform duration-300 ease-out ${
          collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="flex items-center gap-1.5 rounded-t-xl border border-b-0 border-slate-200 bg-white/95 px-4 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
          >
            {collapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Mostrar Desafio</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Ocultar Painel (Ver Loja 3D)</span>
              </>
            )}
          </button>
        </div>

        {/* Solid rgba Dock Body (No backdrop-filter over WebGL) */}
        <div
          className={`rounded-2xl border border-slate-200 bg-white/96 p-4 shadow-lg sm:p-5 ${
            feedbackState.status === 'wrong' ? 'animate-gentle-shake' : ''
          }`}
        >
          {/* Top Row: Adaptive Tier Selector & Promo Info */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-[#EA580C]">{challenge.promoBanner}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{DIFFICULTY_META[difficultyTier].label}</span>
            </div>

            <div className="flex items-center gap-2">
              {/* Interactive Segmented Control for Difficulty */}
              <div
                className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5"
                role="group"
                aria-label="Selecionar nível de dificuldade"
              >
                {(['facil', 'medio', 'desafio'] as DifficultyTier[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => onChangeDifficulty(tier)}
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      difficultyTier === tier
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tier === 'facil' ? 'Fácil' : tier === 'medio' ? 'Médio' : 'Desafio'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onToggleVisualHint}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  showVisualHint
                    ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Dica 100 Blocos</span>
              </button>
            </div>
          </div>

          {/* Challenge Question */}
          <div className="mt-3">
            <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
              {challenge.prompt}
            </h2>
            {showVisualHint && feedbackState.status === 'idle' && (
              <p className="mt-1.5 text-xs font-medium text-[#0369A1]">
                {challenge.hint} (Veja os {challenge.discountPercent} blocos laranja no painel 3D à esquerda!)
              </p>
            )}
          </div>

          {/* Feedback Area OR Drag-and-Drop Tags + Drop Zone */}
          {feedbackState.status === 'correct' ? (
            <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span className="font-display text-base font-bold">
                    Excelente! Conta exata: {feedbackState.selectedLabel}
                  </span>
                </div>
                <div className="text-xs text-emerald-900/90">
                  {challenge.steps.map((s, i) => (
                    <p key={i}>{s}</p>
                  ))}
                </div>
                <p className="font-mono-num text-xs font-bold text-emerald-700">
                  +{feedbackState.xpEarned} XP · +{feedbackState.coinsEarned} moedas
                  {feedbackState.adaptiveMessage ? ` · ${feedbackState.adaptiveMessage}` : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={onNextChallenge}
                className="flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                <span>Próximo Desafio</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {feedbackState.status === 'wrong' && (
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-2.5 text-amber-950">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div className="text-xs">
                      <p className="font-bold">
                        Quase lá! {feedbackState.selectedLabel} não fechou a conta.
                      </p>
                      <p className="mt-0.5 text-amber-900">{challenge.hint}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenTutorial(challenge.recommendedTutorialId)}
                      className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0284C7] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1]"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>
                        {feedbackState.suggestTutorial ? 'Tutorial Guiado' : 'Ver Explicação'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={onRetryChallenge}
                      aria-label="Limpar aviso"
                      className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Tentar</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Drag-and-Drop Row: 4 Tactile Price Tags + Dedicated Drop Zone */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-8">
                  {challenge.choices.map((tag) => {
                    const isBeingDragged = drag?.tag.id === tag.id && drag.moved;
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onPointerDown={(e) => startDrag(e, tag)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            sfx.playChoiceClick();
                            onSubmitChoice(tag);
                          }
                        }}
                        className={`group flex min-h-[54px] cursor-grab items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2.5 font-bold shadow-xs transition-transform active:cursor-grabbing hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${tag.colorClass} ${
                          isBeingDragged ? 'opacity-35' : 'opacity-100'
                        }`}
                      >
                        <GripVertical className="h-4 w-4 opacity-50" aria-hidden="true" />
                        <span className="font-mono-num text-base sm:text-lg">{tag.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tactile Drop Target (Synced with 3D Cash Register) */}
                <div
                  ref={dropZoneRef}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-3 py-2 text-center transition-colors md:col-span-4 ${
                    drag?.overDropZone
                      ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                      : drag
                        ? 'border-[#EA580C] bg-[#FFF7ED] text-[#9A3412]'
                        : 'border-slate-300 bg-slate-50 text-slate-600'
                  }`}
                >
                  <span className="text-xs font-bold">
                    {drag?.overDropZone
                      ? 'Solte agora para conferir!'
                      : 'Arraste a etiqueta aqui ou no Caixa 3D'}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    <HelpCircle className="h-3 w-3" />
                    Ou clique direto na etiqueta
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
