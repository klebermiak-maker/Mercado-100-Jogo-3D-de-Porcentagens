import React, { useState } from 'react';
import { Award, Check, Lock, Palette, X } from 'lucide-react';
import { ACHIEVEMENTS, SHOP_THEMES } from '../data/gameContent';
import { PlayerProgress, ShopThemeId } from '../types/game';

interface AchievementsModalProps {
  progress: PlayerProgress;
  onUnlockOrSelectTheme: (themeId: ShopThemeId) => void;
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  progress,
  onUnlockOrSelectTheme,
  onClose,
}) => {
  const [tab, setTab] = useState<'conquistas' | 'temas'>('conquistas');

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewards-modal-title"
    >
      <div className="flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="rewards-modal-title" className="font-display text-xl font-bold text-slate-900">
              Conquistas e Loja de Temas 3D
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Saldo atual: <span className="font-mono-num font-bold text-[#D97706]">{progress.coins} moedas</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span>
                {progress.unlockedAchievements.length} de {ACHIEVEMENTS.length} conquistas
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="flex gap-1 border-b border-slate-100 bg-slate-50 px-6 py-2.5">
          <button
            type="button"
            onClick={() => setTab('conquistas')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'conquistas'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Conquistas</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('temas')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'temas'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Temas da Loja 3D</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-6">
          {tab === 'conquistas' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ACHIEVEMENTS.map((ach) => {
                const status = ach.check(progress);
                const isDone =
                  status.unlocked || progress.unlockedAchievements.includes(ach.id);
                const pct = Math.min(100, Math.round((status.progress / status.target) * 100));
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-4 ${
                      isDone
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {ach.title}
                      </h3>
                      <span
                        className={`font-mono-num shrink-0 text-xs font-bold ${
                          isDone ? 'text-emerald-700' : 'text-[#D97706]'
                        }`}
                      >
                        {isDone ? 'Conquistada' : `+${ach.rewardCoins} moedas`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{ach.description}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full ${isDone ? 'bg-emerald-500' : 'bg-[#EA580C]'}`}
                          style={{ width: `${isDone ? 100 : pct}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-[11px] font-semibold text-slate-500">
                        {isDone ? status.target : status.progress}/{status.target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SHOP_THEMES.map((theme) => {
                const isOwned = progress.unlockedThemes.includes(theme.id);
                const isActive = progress.activeTheme === theme.id;
                const canAfford = progress.coins >= theme.costCoins;

                return (
                  <div
                    key={theme.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      isActive ? 'border-[#EA580C] bg-[#FFF7ED]/60' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      {/* Swatch preview */}
                      <div className="flex h-10 overflow-hidden rounded-lg border border-slate-200">
                        <div className="flex-1" style={{ backgroundColor: theme.skyHex }} />
                        <div className="flex-1" style={{ backgroundColor: theme.awningA }} />
                        <div className="flex-1" style={{ backgroundColor: theme.awningB }} />
                        <div className="flex-1" style={{ backgroundColor: theme.accentHex }} />
                      </div>
                      <h3 className="font-display mt-3 text-sm font-bold text-slate-900">
                        {theme.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">{theme.description}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!isOwned && !canAfford}
                      onClick={() => onUnlockOrSelectTheme(theme.id)}
                      className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : isOwned
                            ? 'bg-slate-900 text-white hover:bg-slate-800'
                            : canAfford
                              ? 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
                              : 'cursor-not-allowed bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Tema Ativo</span>
                        </>
                      ) : isOwned ? (
                        <span>Aplicar na Loja 3D</span>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Desbloquear ({theme.costCoins} moedas)</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
