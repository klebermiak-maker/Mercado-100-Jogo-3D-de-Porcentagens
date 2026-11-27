import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { formatBRL, TUTORIALS } from '../data/gameContent';
import { TutorialLesson } from '../types/game';
import { sfx } from '../utils/soundEffects';

interface TutorialDrawerProps {
  initialLessonId: string;
  onSyncVisualBlocks: (percent: number, price: number) => void;
  onCompleteLesson: (lessonId: string) => void;
  onClose: () => void;
}

const PRICE_PRESETS = [40, 60, 80, 100, 200];

export const TutorialDrawer: React.FC<TutorialDrawerProps> = ({
  initialLessonId,
  onSyncVisualBlocks,
  onCompleteLesson,
  onClose,
}) => {
  const initial = TUTORIALS.find((t) => t.id === initialLessonId) || TUTORIALS[0];
  const [activeLesson, setActiveLesson] = useState<TutorialLesson>(initial);
  const [sliderPercent, setSliderPercent] = useState<number>(initial.defaultPercent);
  const [basePrice, setBasePrice] = useState<number>(initial.defaultPrice);
  const [practiceStatus, setPracticeStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');

  useEffect(() => {
    const found = TUTORIALS.find((t) => t.id === initialLessonId);
    if (found) {
      setActiveLesson(found);
      setSliderPercent(found.defaultPercent);
      setBasePrice(found.defaultPrice);
      setPracticeStatus('idle');
    }
  }, [initialLessonId]);

  useEffect(() => {
    onSyncVisualBlocks(sliderPercent, basePrice);
  }, [sliderPercent, basePrice, onSyncVisualBlocks]);

  const discountReais = (basePrice * sliderPercent) / 100;
  const finalReais = basePrice - discountReais;

  const selectLesson = (lesson: TutorialLesson) => {
    setActiveLesson(lesson);
    setSliderPercent(lesson.defaultPercent);
    setBasePrice(lesson.defaultPrice);
    setPracticeStatus('idle');
    sfx.playTick(0.6);
  };

  const handlePracticeClick = (opt: number) => {
    sfx.playChoiceClick();
    if (opt === activeLesson.practiceAnswer) {
      setPracticeStatus('correct');
      sfx.playCelebration(1);
      onCompleteLesson(activeLesson.id);
    } else {
      setPracticeStatus('wrong');
      sfx.playDropWrong();
    }
  };

  return (
    <div className="pointer-events-auto fixed bottom-4 left-1/2 z-30 w-[94vw] max-w-[920px] -translate-x-1/2">
      <div className="rounded-2xl border border-slate-200 bg-white/97 p-4 shadow-xl sm:p-5">
        {/* Header & Lesson Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Laboratório Visual de Porcentagens
            </h2>
            <p className="text-xs text-slate-600">
              Mova o controle abaixo e observe os 100 blocos 3D na bancada mudarem ao vivo!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar ao Jogo</span>
          </button>
        </div>

        {/* Lesson Selector Strip */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {TUTORIALS.map((lesson, index) => {
            const selected = lesson.id === activeLesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => selectLesson(lesson)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selected
                    ? 'bg-[#0284C7] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {index + 1}. {lesson.title}
              </button>
            );
          })}
        </div>

        {/* Interactive Split: Live 3D Simulator Controls + Quick Practice */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          {/* Left: Interactive Explorer */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 md:col-span-7">
            <p className="text-xs leading-relaxed text-slate-700">{activeLesson.explanation}</p>

            {/* Price Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">Preço do produto:</span>
              <div className="flex flex-wrap gap-1">
                {PRICE_PRESETS.map((price) => (
                  <button
                    key={price}
                    type="button"
                    onClick={() => {
                      setBasePrice(price);
                      sfx.playTick(price / 200);
                    }}
                    className={`font-mono-num rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                      basePrice === price
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    R$ {price}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Slider synced to 3D 100-Block Matrix */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="tutorial-percent-slider" className="text-slate-700">
                  Desconto nos 100 blocos 3D:
                </label>
                <span className="font-mono-num text-sm font-bold text-[#EA580C]">
                  {sliderPercent}% ({sliderPercent} de 100 blocos)
                </span>
              </div>
              <input
                id="tutorial-percent-slider"
                type="range"
                min={5}
                max={95}
                step={5}
                value={sliderPercent}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSliderPercent(v);
                  sfx.playTick(v / 100);
                }}
                className="mt-1.5 h-2 w-full cursor-pointer accent-[#EA580C]"
              />
              <div className="mt-1 flex justify-between font-mono-num text-[10px] text-slate-500">
                <span>5%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>95%</span>
              </div>
            </div>

            {/* Live Math Readout */}
            <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-2.5 text-xs">
              <div className="rounded-lg bg-white p-2 border border-orange-200">
                <span className="block text-[11px] font-medium text-slate-500">
                  Blocos Laranja (Desconto)
                </span>
                <span className="font-mono-num text-base font-bold text-[#EA580C]">
                  {formatBRL(discountReais)}
                </span>
              </div>
              <div className="rounded-lg bg-white p-2 border border-emerald-200">
                <span className="block text-[11px] font-medium text-slate-500">
                  Blocos Verdes (Você Paga)
                </span>
                <span className="font-mono-num text-base font-bold text-[#059669]">
                  {formatBRL(finalReais)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Mini Practice Challenge to Complete Tutorial */}
          <div className="flex flex-col justify-between rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 md:col-span-5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0369A1]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Teste Rápido (+30 XP)</span>
              </div>
              <p className="mt-1.5 text-xs font-semibold leading-relaxed text-slate-900">
                {activeLesson.practiceQuestion}
              </p>
              <p className="mt-1 font-mono-num text-[11px] text-slate-600">
                Regra: {activeLesson.tipFormula}
              </p>
            </div>

            {practiceStatus === 'correct' ? (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <div className="flex items-center gap-1.5 font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Tutorial dominado! +30 XP</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2.5 w-full rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Praticar no Caixa 3D
                </button>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {activeLesson.practiceOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handlePracticeClick(opt)}
                      className="font-mono-num rounded-lg border border-sky-300 bg-white py-2 text-sm font-bold text-slate-900 transition-colors hover:border-[#0284C7] hover:bg-sky-100"
                    >
                      {formatBRL(opt)}
                    </button>
                  ))}
                </div>
                {practiceStatus === 'wrong' && (
                  <p className="text-[11px] font-semibold text-amber-800">
                    Experimente ajustar o preço para R$ {activeLesson.practicePrice} e o slider para{' '}
                    {activeLesson.practicePercent}% ao lado!
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
