import React, { useState } from 'react';
import { LogIn, Save, Trophy, X } from 'lucide-react';
import { AVATAR_COLORS } from '../data/gameContent';
import { LeaderboardEntry, PlayerProgress } from '../types/game';

interface RankingModalProps {
  entries: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
  currentUid: string | null;
  progress: PlayerProgress;
  isAuthLoading: boolean;
  onSignIn: () => void;
  onUpdateProfile: (displayName: string, avatarColor: string) => void;
  onClose: () => void;
}

export const RankingModal: React.FC<RankingModalProps> = ({
  entries,
  loading,
  error,
  currentUid,
  progress,
  isAuthLoading,
  onSignIn,
  onUpdateProfile,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(progress.displayName);
  const [colorInput, setColorInput] = useState(progress.avatarColor);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 40);
    if (!cleaned) return;
    onUpdateProfile(cleaned, colorInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ranking-modal-title"
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-[#D97706]" />
            <div>
              <h2 id="ranking-modal-title" className="font-display text-xl font-bold text-slate-900">
                Ranking Global — Mercado 100%
              </h2>
              <p className="text-xs text-slate-500">
                Os maiores mestres das porcentagens em tempo real
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar ranking"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Profile / Sign-In Strip */}
        <div className="border-b border-slate-100 bg-slate-50 px-6 py-3.5">
          {currentUid ? (
            <form
              onSubmit={handleSaveProfile}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                <label htmlFor="nickname-input" className="text-xs font-semibold text-slate-700">
                  Seu apelido:
                </label>
                <input
                  id="nickname-input"
                  type="text"
                  maxLength={40}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-40 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-[#EA580C] focus:outline-none"
                />
                <div className="flex items-center gap-1">
                  {AVATAR_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColorInput(hex)}
                      aria-label={`Cor ${hex}`}
                      className={`h-5 w-5 rounded-md border-2 transition-transform ${
                        colorInput === hex
                          ? 'scale-110 border-slate-900'
                          : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savedNotice ? 'Salvo!' : 'Atualizar'}</span>
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <p className="font-bold text-slate-900">
                  Quer aparecer no Ranking Global e salvar suas conquistas?
                </p>
                <p className="mt-0.5 text-slate-600">
                  Entre com sua conta Google para publicar seus{' '}
                  <span className="font-mono-num font-bold text-[#0284C7]">{progress.xp} XP</span>{' '}
                  agora mesmo!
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
          )}
        </div>

        {/* Leaderboard Table */}
        <div className="overflow-y-auto p-6">
          {error ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              Não foi possível carregar o ranking agora. Tente novamente em instantes.
            </div>
          ) : loading ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Carregando ranking global...
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="font-display text-base font-bold text-slate-900">
                O pódio está esperando o primeiro campeão!
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Entre com Google e acerte seu primeiro desafio de desconto para estrear o Ranking Global.
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Estudante</th>
                  <th className="py-2 pr-3 text-right">Nível</th>
                  <th className="py-2 pr-3 text-right">Precisão</th>
                  <th className="py-2 pr-3 text-right">Sequência</th>
                  <th className="py-2 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry, idx) => {
                  const isMe = currentUid === entry.uid;
                  const rank = idx + 1;
                  return (
                    <tr
                      key={entry.uid}
                      className={isMe ? 'bg-[#FFF7ED] font-semibold' : 'hover:bg-slate-50'}
                    >
                      <td className="font-mono-num py-2.5 pr-3 font-bold text-slate-700">
                        {rank}º
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white"
                            style={{ backgroundColor: entry.avatarColor }}
                          >
                            {entry.displayName.charAt(0).toUpperCase()}
                          </span>
                          <span className="max-w-[160px] truncate text-slate-900">
                            {entry.displayName}
                            {isMe ? ' (Você)' : ''}
                          </span>
                        </div>
                      </td>
                      <td className="font-mono-num py-2.5 pr-3 text-right text-slate-700">
                        Nv. {entry.level}
                      </td>
                      <td className="font-mono-num py-2.5 pr-3 text-right text-slate-700">
                        {entry.accuracy}%
                      </td>
                      <td className="font-mono-num py-2.5 pr-3 text-right text-slate-700">
                        {entry.bestStreak}
                      </td>
                      <td className="font-mono-num py-2.5 text-right font-bold text-[#0284C7]">
                        {entry.xp}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
