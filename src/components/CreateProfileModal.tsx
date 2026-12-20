import { useState } from 'react';
import { Check, Sparkles, User } from 'lucide-react';
import { AVATAR_LIST } from '../game/avatars.ts';
import type { AvatarId } from '../types/game.ts';

interface CreateProfileModalProps {
  initialName: string;
  initialHandle: string;
  initialBio: string;
  initialAvatarId: AvatarId;
  onComplete: (profile: {
    playerName: string;
    handle: string;
    bio: string;
    avatarId: AvatarId;
  }) => void;
}

export function CreateProfileModal({
  initialName,
  initialHandle,
  initialBio,
  initialAvatarId,
  onComplete,
}: CreateProfileModalProps) {
  const [name, setName] = useState(initialName === 'Racer' ? '' : initialName);
  const [handle, setHandle] = useState(initialHandle === '@racer' ? '' : initialHandle.replace(/^@+/, ''));
  const [bio, setBio] = useState(initialBio);
  const [avatarId, setAvatarId] = useState<AvatarId>(initialAvatarId);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('Please enter a driver name (at least 2 characters).');
      return;
    }
    const cleanHandleRaw = handle
      .trim()
      .replace(/^@+/, '')
      .replace(/[^a-zA-Z0-9_.-]/g, '')
      .slice(0, 22);
    const fallbackSlug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 14) || 'driver';
    const finalHandle = `@${cleanHandleRaw || fallbackSlug}`;

    onComplete({
      playerName: trimmedName.slice(0, 28),
      handle: finalHandle,
      bio: bio.trim().slice(0, 160) || 'Chasing steep hills, clean flips, and high scores.',
      avatarId,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-profile-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-stone-200 dark:border-slate-800 bg-[#F7F6F2] dark:bg-[#0F141A] p-6 sm:p-7 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
              <Sparkles className="w-3.5 h-3.5" />
              Welcome to CrestGrip
            </p>
            <h1
              id="create-profile-title"
              className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-slate-100"
            >
              Create Your Driver Profile
            </h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-slate-400">
              Pick an avatar and set your name before hitting the hills. Saved privately in your
              browser.
            </p>
          </div>
          <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/20">
            <User className="w-5 h-5" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Avatar Selection */}
          <div>
            <p className="text-xs font-semibold text-stone-700 dark:text-slate-300 mb-2.5">
              Choose Your Avatar ({AVATAR_LIST.length} drivers)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {AVATAR_LIST.map((av) => {
                const selected = av.id === avatarId;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`group relative flex flex-col items-center rounded-xl border-2 p-2 text-center transition-all cursor-pointer ${
                      selected
                        ? 'border-orange-500 bg-orange-500/10 shadow-sm'
                        : 'border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-stone-400 dark:hover:border-slate-600'
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-orange-600 text-white">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                    <img
                      src={av.image}
                      alt={av.name}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-full object-cover border border-stone-200 dark:border-slate-700"
                    />
                    <span className="mt-1.5 font-display text-[11px] font-bold text-stone-900 dark:text-slate-100 leading-tight truncate w-full">
                      {av.name}
                    </span>
                    <span className="text-[9px] text-stone-500 dark:text-slate-400 leading-tight truncate w-full">
                      {av.role}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Name & Handle */}
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                Driver Name *
              </span>
              <input
                type="text"
                value={name}
                maxLength={28}
                placeholder="e.g. Aarav Patel"
                autoFocus
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-1.5 h-11 w-full rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                Handle (optional)
              </span>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400">
                  @
                </span>
                <input
                  type="text"
                  value={handle}
                  maxLength={22}
                  placeholder="speed_king"
                  onChange={(e) => setHandle(e.target.value.replace(/^@+/, ''))}
                  className="h-11 w-full rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-7 pr-3.5 text-sm text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </label>
          </div>

          {/* Bio */}
          <label className="block">
            <span className="text-xs font-semibold text-stone-700 dark:text-slate-300">
              Short Bio (optional)
            </span>
            <textarea
              rows={2}
              value={bio}
              maxLength={160}
              placeholder="Ready to climb every map and land clean flips."
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:border-orange-500 focus:outline-none resize-none"
            />
          </label>

          {error && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-stone-200 dark:border-slate-800">
            <p className="text-[11px] text-stone-500 dark:text-slate-400">
              Developed by{' '}
              <span className="font-semibold text-stone-700 dark:text-slate-200">Panth Shah</span>
            </p>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-orange-600 px-6 text-sm font-semibold text-white hover:bg-orange-500 transition-colors cursor-pointer"
            >
              Create Profile &amp; Enter
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
