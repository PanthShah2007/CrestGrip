import { useState, type FormEvent } from 'react';
import { Check, Github, Linkedin, Mail } from 'lucide-react';
import { EMAIL_ADDRESS, Footer, GITHUB_URL, LINKEDIN_URL } from '../components/Footer.tsx';
import { soundEngine } from '../game/audio.ts';
import { AVATAR_LIST, AVATARS } from '../game/avatars.ts';
import { VEHICLE_LIST } from '../game/vehicles.ts';
import type { AvatarId, PageId, PlayerProgress } from '../types/game.ts';

interface ProfilePageProps {
  progress: PlayerProgress;
  onUpdateProgress: (updater: (prev: PlayerProgress) => PlayerProgress) => void;
  onNavigate: (page: PageId) => void;
}

export function ProfilePage({ progress, onUpdateProgress, onNavigate }: ProfilePageProps) {
  const [name, setName] = useState(progress.playerName);
  const [handle, setHandle] = useState(progress.handle);
  const [bio, setBio] = useState(progress.bio);
  const [avatarId, setAvatarId] = useState<AvatarId>(progress.avatarId);
  const [savedToast, setSavedToast] = useState(false);

  const selectedAvatar = AVATARS[avatarId];
  const bestDistanceOverall = Math.max(0, ...Object.values(progress.bestDistances));

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, 28) || 'Panth Shah';
    const cleanHandle = handle.trim().slice(0, 24) || '@panthshah';
    const cleanBio = bio.trim().slice(0, 220);

    soundEngine.playUpgrade();
    onUpdateProgress((prev) => ({
      ...prev,
      playerName: cleanName,
      handle: cleanHandle,
      bio: cleanBio,
      avatarId,
    }));
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2400);
  };

  return (
    <div className="w-full">
      <main className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
        <div className="mb-10">
          <p className="text-sm font-medium text-orange-600 dark:text-orange-400 mb-2">
            Profile & Creator
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-stone-900 dark:text-slate-100">
            Driver avatar, bio & creator
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Edit Profile Form */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6 space-y-6"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                Customize your driver profile
              </h2>
              <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                Your avatar, name, and bio appear in your personal score history and header.
              </p>
            </div>

            {/* Avatar Selector */}
            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-slate-300 mb-3">
                Choose Driver Avatar ({AVATAR_LIST.length} available)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {AVATAR_LIST.map((av) => {
                  const active = av.id === avatarId;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAvatarId(av.id);
                      }}
                      className={`group rounded-xl border p-2 text-left transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-500/10'
                          : 'border-stone-200 dark:border-slate-800 bg-stone-50 dark:bg-slate-950 hover:border-stone-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <img
                        src={av.image}
                        alt={av.name}
                        referrerPolicy="no-referrer"
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                      <p className="mt-2 font-display text-xs font-bold text-stone-900 dark:text-slate-100 truncate">
                        {av.name}
                      </p>
                      <p className="text-[10px] text-stone-500 dark:text-slate-400 truncate">
                        {av.role}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-stone-600 dark:text-slate-300 mb-1.5"
                >
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  maxLength={28}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-handle"
                  className="block text-xs font-semibold text-stone-600 dark:text-slate-300 mb-1.5"
                >
                  Handle
                </label>
                <input
                  id="profile-handle"
                  type="text"
                  maxLength={24}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="h-10 w-full rounded-lg border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-bio"
                className="block text-xs font-semibold text-stone-600 dark:text-slate-300 mb-1.5"
              >
                Driver Bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={220}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-stone-300 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              />
            </div>

            <div className="flex items-center gap-4">
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-orange-600 px-6 text-sm font-semibold text-white hover:bg-orange-500 transition-colors"
              >
                Save Profile
              </button>
              {savedToast && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Check className="w-4 h-4" />
                  Profile saved
                </span>
              )}
            </div>
          </form>

          {/* Live Preview & Creator Card */}
          <div className="lg:col-span-5 space-y-6">
            {/* Driver Card Preview */}
            <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6">
              <div className="flex items-center gap-4">
                <img
                  src={selectedAvatar.image}
                  alt={name}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full object-cover border-2 border-orange-500 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display text-xl font-bold text-stone-900 dark:text-slate-100 truncate">
                    {name || 'Driver'}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-slate-400 truncate">
                    {handle || '@driver'} · {selectedAvatar.role}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-stone-600 dark:text-slate-300">
                {bio || 'Add your bio to personalize your racing card.'}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-stone-200 dark:border-slate-800 pt-4 text-center font-mono-nums">
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Best</p>
                  <p className="text-base font-bold">{bestDistanceOverall}m</p>
                </div>
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Runs</p>
                  <p className="text-base font-bold">{progress.runHistory.length}</p>
                </div>
                <div>
                  <p className="text-[11px] font-sans text-stone-500 dark:text-slate-400">Cars</p>
                  <p className="text-base font-bold">
                    {progress.unlockedVehicles.length}/{VEHICLE_LIST.length}
                  </p>
                </div>
              </div>
            </div>

            {/* Creator Spotlight */}
            <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6">
              <p className="text-xs font-medium text-orange-600 dark:text-orange-400 mb-1">
                About the Creator
              </p>
              <h3 className="font-display text-xl font-bold text-stone-900 dark:text-slate-100">
                Panth Shah
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-slate-300">
                Creator of CrestGrip — combining real-time browser hand tracking, 2D rigid-body
                spring physics, Web Audio synthesis, and a full-stack Express + MongoDB backend.
              </p>

              <div className="mt-5 flex flex-col gap-2.5 text-sm font-medium">
                <a
                  href={LINKEDIN_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-between rounded-lg border border-stone-300 dark:border-slate-700 px-4 hover:border-orange-500 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Linkedin className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    LinkedIn
                  </span>
                  <span className="text-xs text-stone-500 dark:text-slate-400">panth-shah</span>
                </a>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-between rounded-lg border border-stone-300 dark:border-slate-700 px-4 hover:border-orange-500 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Github className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    GitHub
                  </span>
                  <span className="text-xs text-stone-500 dark:text-slate-400">PanthShah2007</span>
                </a>
                <a
                  href={`mailto:${EMAIL_ADDRESS}`}
                  className="inline-flex h-10 items-center justify-between rounded-lg border border-stone-300 dark:border-slate-700 px-4 hover:border-orange-500 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Mail className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    Email
                  </span>
                  <span className="text-xs text-stone-500 dark:text-slate-400 truncate max-w-[170px]">
                    {EMAIL_ADDRESS}
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
}
