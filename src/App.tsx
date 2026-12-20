import { useCallback, useEffect, useState } from 'react';
import { CookieBanner } from './components/CookieBanner.tsx';
import { CreateProfileModal } from './components/CreateProfileModal.tsx';
import { GameView } from './components/GameView.tsx';
import { LoadingScreen } from './components/LoadingScreen.tsx';
import { Navbar } from './components/Navbar.tsx';
import { soundEngine } from './game/audio.ts';
import { ControlsPage } from './pages/ControlsPage.tsx';
import { GaragePage } from './pages/GaragePage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { ScoresPage } from './pages/ScoresPage.tsx';
import type {
  AvatarId,
  ControlMode,
  CookieChoice,
  MusicVibe,
  PageId,
  PlayerProgress,
  StageId,
  VehicleId,
} from './types/game.ts';
import {
  loadCookieConsent,
  loadProgress,
  loadThemePreference,
  saveCookieConsent,
  saveProgress,
  saveThemePreference,
} from './utils/storage.ts';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [page, setPage] = useState<PageId>('home');
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [booting, setBooting] = useState(true);
  const [cookieChoice, setCookieChoice] = useState<CookieChoice>(() => loadCookieConsent());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  useEffect(() => {
    soundEngine.setEnabled(progress.soundEnabled);
    if (!progress.soundEnabled) {
      soundEngine.stopMusic();
    }
  }, [progress.soundEnabled]);

  useEffect(() => {
    soundEngine.setMusicVibe(progress.musicVibe);
  }, [progress.musicVibe]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (page !== 'game') {
      soundEngine.stopMusic();
      soundEngine.stopEngine();
    }
  }, [page]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleUpdateProgress = useCallback(
    (updater: (prev: PlayerProgress) => PlayerProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        return next;
      });
    },
    []
  );

  const handleToggleSound = useCallback(() => {
    handleUpdateProgress((prev) => {
      const nextEnabled = !prev.soundEnabled;
      soundEngine.setEnabled(nextEnabled);
      if (nextEnabled) soundEngine.playClick();
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, [handleUpdateProgress]);

  const handleChangeMusicVibe = useCallback(
    (vibe: MusicVibe) => {
      handleUpdateProgress((prev) => ({ ...prev, musicVibe: vibe }));
      soundEngine.setMusicVibe(vibe);
    },
    [handleUpdateProgress]
  );

  const handleCookieChoice = useCallback((choice: Exclude<CookieChoice, null>) => {
    soundEngine.playClick();
    saveCookieConsent(choice);
    setCookieChoice(choice);
  }, []);

  const handleCreateProfile = useCallback(
    (profile: { playerName: string; handle: string; bio: string; avatarId: AvatarId }) => {
      soundEngine.playStart();
      handleUpdateProgress((prev) => ({
        ...prev,
        playerName: profile.playerName,
        handle: profile.handle,
        bio: profile.bio,
        avatarId: profile.avatarId,
        profileCreated: true,
      }));
    },
    [handleUpdateProgress]
  );

  const handleDeleteRun = useCallback(
    (runId: string) => {
      handleUpdateProgress((prev) => ({
        ...prev,
        runHistory: prev.runHistory.filter((r) => r.id !== runId),
      }));
    },
    [handleUpdateProgress]
  );

  const handleClearHistory = useCallback(() => {
    handleUpdateProgress((prev) => ({
      ...prev,
      runHistory: [],
    }));
  }, [handleUpdateProgress]);

  const handleSyncScoreToServer = useCallback(
    async (payload: {
      playerName: string;
      stage: StageId;
      vehicle: VehicleId;
      distance: number;
      coins: number;
      flips: number;
      controlMode: ControlMode;
    }): Promise<boolean> => {
      try {
        const res = await fetch('/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    []
  );

  const renderPage = () => {
    switch (page) {
      case 'controls':
        return <ControlsPage onNavigate={setPage} />;
      case 'garage':
        return (
          <GaragePage
            progress={progress}
            onUpdateProgress={handleUpdateProgress}
            onNavigate={setPage}
          />
        );
      case 'scores':
        return (
          <ScoresPage
            progress={progress}
            onDeleteRun={handleDeleteRun}
            onClearHistory={handleClearHistory}
            onNavigate={setPage}
          />
        );
      case 'profile':
        return (
          <ProfilePage
            progress={progress}
            onUpdateProgress={handleUpdateProgress}
            onNavigate={setPage}
          />
        );
      case 'home':
      default:
        return <HomePage progress={progress} onNavigate={setPage} />;
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F6F2] text-[#14171A] dark:bg-[#0B0E11] dark:text-[#F1F5F9] transition-colors duration-200">
      {booting && <LoadingScreen onComplete={() => setBooting(false)} />}

      {page === 'game' ? (
        <GameView
          theme={theme}
          onToggleTheme={handleToggleTheme}
          progress={progress}
          onUpdateProgress={handleUpdateProgress}
          onSyncScoreToServer={handleSyncScoreToServer}
          onNavigate={setPage}
        />
      ) : (
        <>
          <Navbar
            activePage={page}
            onNavigate={setPage}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            soundEnabled={progress.soundEnabled}
            onToggleSound={handleToggleSound}
            musicVibe={progress.musicVibe}
            onChangeMusicVibe={handleChangeMusicVibe}
          />
          {renderPage()}
        </>
      )}

      {!booting && !progress.profileCreated && (
        <CreateProfileModal
          initialName={progress.playerName}
          initialHandle={progress.handle}
          initialBio={progress.bio}
          initialAvatarId={progress.avatarId}
          onComplete={handleCreateProfile}
        />
      )}

      {!booting && progress.profileCreated && cookieChoice === null && (
        <CookieBanner onChoose={handleCookieChoice} />
      )}
    </div>
  );
}
