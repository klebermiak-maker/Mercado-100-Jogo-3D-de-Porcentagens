import React from 'react';
import { Volume2, VolumeX, LogIn, LogOut } from 'lucide-react';
import { ActiveView, PlayerProgress } from '../types/game';
import { computeLevel } from '../data/gameContent';

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  progress: PlayerProgress;
  isSignedIn: boolean;
  isAuthLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'jogar', label: 'Jogar' },
  { id: 'duelo', label: 'Duelo' },
  { id: 'tutorial', label: 'Tutorial' },
  { id: 'conquistas', label: 'Conquistas' },
  { id: 'ranking', label: 'Ranking' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  progress,
  isSignedIn,
  isAuthLoading,
  onSignIn,
  onSignOut,
  muted,
  onToggleMute,
}) => {
  const levelInfo = computeLevel(progress.xp);

  return (
    <header className="pointer-events-auto fixed top-0 left-0 right-0 z-20">
      {/* Strict 3-Zone Top Bar Contract (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="flex items-center justify-between gap-8 border-b border-slate-200/90 bg-white/95 px-5 py-3 shadow-xs">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('jogar')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-extrabold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
        >
          Mercado 100%
        </button>

        {/* Zone 2: 4 Clean Single-Line Navigation Links */}
        <nav className="flex items-center gap-5 sm:gap-7" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`shrink-0 whitespace-nowrap border-b-2 pb-0.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] ${
                  isActive
                    ? 'border-[#EA580C] text-[#EA580C]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            title={muted ? 'Ativar som' : 'Silenciar som'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {isSignedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              title="Sair da conta Google"
              className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: progress.avatarColor }}
                aria-hidden="true"
              />
              <span className="max-w-[110px] truncate">{progress.displayName}</span>
              <LogOut className="h-3.5 w-3.5 opacity-80" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={isAuthLoading}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C2410C] disabled:opacity-60"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{isAuthLoading ? 'Entrando...' : 'Entrar'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Quiet unboxed inline progress metadata bar (Zero-Pill Discipline) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 bg-[#F8FAFC]/95 px-5 py-1.5 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2 font-medium">
          <span className="font-semibold text-slate-900">
            Nível {levelInfo.level}: {levelInfo.title}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono-num font-semibold text-[#0284C7]">
            {progress.xp} XP
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono-num font-semibold text-[#D97706]">
            {progress.coins} moedas
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono-num text-slate-700">
            Sequência: {progress.currentStreak}
          </span>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="text-[11px] text-slate-500">Progresso do nível</span>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-[#EA580C] transition-transform duration-300"
              style={{
                width: '100%',
                transform: `scaleX(${Math.max(0.04, levelInfo.progressPct / 100)})`,
                transformOrigin: 'left',
              }}
            />
          </div>
          <span className="font-mono-num text-[11px] text-slate-500">
            {levelInfo.progressPct}%
          </span>
        </div>
      </div>
    </header>
  );
};
