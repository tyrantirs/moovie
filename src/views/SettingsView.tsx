'use client';

import React, { useState } from 'react';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { Button, PinInput } from '@/components/primitives';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/context/ToastContext';
import { useWatchlist } from '@/context/WatchlistContext';
import {
  DEFAULT_PLAYER_CONTROLS,
  THEMES,
  type PlayerControlId,
} from '@/lib/settings';

type SettingsTab = 'account' | 'appearance' | 'playback' | 'watchtogether' | 'anime' | 'region' | 'subtitles' | 'experimental' | 'about';

const TAB_ITEMS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'account', label: 'Account' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'playback', label: 'Playback' },
  { id: 'watchtogether', label: 'Watch Together' },
  { id: 'anime', label: 'Anime' },
  { id: 'region', label: 'Region' },
  { id: 'subtitles', label: 'Subtitles' },
  { id: 'experimental', label: 'Experimental' },
  { id: 'about', label: 'About' },
];

const SUBTITLE_FONT_MAP: Record<string, string> = {
  default: 'var(--font-ui)',
  fraunces: 'var(--font-display)',
  'general-sans': "'General Sans', sans-serif",
  mono: 'var(--font-mono)',
  serif: 'Georgia, serif',
};

function formatSubtitleOffset(seconds: number): string {
  if (seconds === 0) return '0s';
  return `${seconds > 0 ? '+' : '−'}${Math.abs(seconds)}s`;
}

function ControlIcon({ id }: { id: PlayerControlId }) {
  switch (id) {
    case 'play':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path d="M8 5v14l11-7z" />
        </svg>
      );
    case 'rewind':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <path d="M11 19l-7-7 7-7M19 19l-7-7 7-7" />
        </svg>
      );
    case 'forward':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <path d="M13 19l7-7-7-7M5 19l7-7-7-7" />
        </svg>
      );
    case 'next':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path d="M5 4l10 8-10 8V4zm12 0h2v16h-2V4z" />
        </svg>
      );
    case 'volume':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        </svg>
      );
    case 'subtitles':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M7 15h4M13 15h4M7 11h2M11 11h6" />
        </svg>
      );
    case 'episodes':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'cast':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
          <path d="M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" />
          <path d="M2 12a9 9 0 0 1 8 8" />
          <path d="M2 16a5 5 0 0 1 4 4" />
          <line x1="2" x2="2.01" y1="20" y2="20" />
        </svg>
      );
    case 'fullscreen':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
        </svg>
      );
  }
}

export function SettingsView() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const { user, signIn, signOut } = useAuth();
  const { clearWatchlist } = useWatchlist();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [torboxKeyInput, setTorboxKeyInput] = useState(() => (typeof window !== 'undefined' ? window.localStorage.getItem('lm:torbox:key') || '' : ''));

  // Account login state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      await signIn({ username: loginUsername, pin: loginPin });
      setLoginUsername('');
      setLoginPin('');
    } catch {
      // Authentication feedback stays inline instead of opening a popup.
    } finally {
      setLoginLoading(false);
    }
  };

  const togglePlayerControl = (id: PlayerControlId) => {
    updateSettings((prev) => ({
      ...prev,
      playback: {
        ...prev.playback,
        playerControls: prev.playback.playerControls.map((c) =>
          c.id === id ? { ...c, visible: !c.visible } : c
        ),
      },
    }));
  };

  const exportSettings = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'moovie-settings.json';
    a.click();
    URL.revokeObjectURL(url);
    addToast('Settings exported.', 'success');
  };

  const visibleControls = settings.playback.playerControls.filter((c) => c.visible);
  const hiddenControls = settings.playback.playerControls.filter((c) => !c.visible);

  return (
    <>
      <SiteHeader />
      <main id="main" className="container-lm settings-page">
        <header className="settings-page__head">
          <h1 className="settings-page__title">Settings</h1>
        </header>

        <nav className="settings-tabs" aria-label="Settings sections">
          {TAB_ITEMS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`settings-tabs__btn ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <section className="settings-panel">
          {activeTab === 'account' && (
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Account</h2>
                <p>Manage your local profile and connected streaming services.</p>
              </div>

              {user ? (
                <div className="settings-account-card">
                  <div>
                    <p className="settings-account-card__name">{user.name}</p>
                    <p className="settings-account-card__email">PIN-protected account</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      signOut();
                    }}
                  >
                    Sign Out
                  </Button>
                </div>
              ) : (
                <form className="settings-login" onSubmit={handleLoginSubmit}>
                  <label className="settings-field">
                    <span>Username</span>
                    <input
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      maxLength={24}
                      required
                      placeholder="Enter your username"
                      value={loginUsername}
                      onChange={(e) =>
                        setLoginUsername(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z]/g, '')
                            .slice(0, 24)
                        )
                      }
                    />
                  </label>
                  <div className="settings-field">
                    <span>4-digit PIN</span>
                    <PinInput value={loginPin} onChange={setLoginPin} ariaLabel="4-digit PIN" />
                  </div>
                  <Button type="submit" variant="primary" size="md" block loading={loginLoading}>
                    Log In
                  </Button>
                </form>
              )}

            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Appearance</h2>
                <p>Pick an ambient theme for the site&apos;s background and accent color.</p>
              </div>

              <div className="settings-themes">
                {THEMES.map((theme) => {
                  const active = settings.theme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      className={`settings-theme-card ${active ? 'is-active' : ''}`}
                      style={{
                        background: `linear-gradient(135deg, ${theme.surface} 0%, ${theme.bg} 100%)`,
                        borderColor: active ? theme.accent : undefined,
                      }}
                      onClick={() => {
                        updateSettings((prev) => ({ ...prev, theme: theme.id }));
                      }}
                    >
                      <div className="settings-theme-card__preview" aria-hidden="true">
                        <span
                          className="settings-theme-card__dot"
                          style={{ background: theme.accent }}
                        />
                        <span className="settings-theme-card__bar" />
                      </div>
                      <p className="settings-theme-card__name">{theme.name}</p>
                      <p className="settings-theme-card__desc">{theme.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'playback' && (
            <>
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Playback</h2>
                <p>Control how videos play by default.</p>
              </div>

              <div className="settings-list">
                <ToggleRow
                  title="Low Data Mode"
                  description="Use smaller TMDB images and 360p streams. Hover trailer previews are paused while this mode is on."
                  checked={settings.playback.lowDataMode}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, lowDataMode: v },
                    }))
                  }
                />
                <ToggleRow
                  title="Trailer Previews on Hover"
                  description="Play a muted trailer when you hover over a movie or show poster. Previews are off by default and stay off in Low Data Mode."
                  checked={settings.playback.hoverPreviews}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, hoverPreviews: v },
                    }))
                  }
                />
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Default Stream Quality</h3>
                    <p>
                      {settings.playback.lowDataMode
                        ? 'Locked to 360p while Low Data Mode is enabled.'
                        : 'Preferred quality for dedicated streams and supported embeds.'}
                    </p>
                  </div>
                  <div className="settings-segmented">
                    {(['auto', '360p', '480p', '720p', '1080p'] as const).map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={settings.playback.lowDataMode}
                        className={`settings-segmented__btn ${
                          (settings.playback.lowDataMode ? '360p' : settings.playback.defaultQuality) === q
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() =>
                          updateSettings((prev) => ({
                            ...prev,
                            playback: { ...prev.playback, defaultQuality: q },
                          }))
                        }
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
                <ToggleRow
                  title="Remember volume"
                  description="Restore your last volume and mute setting when you open the player."
                  checked={settings.playback.rememberVolume}
                  onChange={(v) => updateSettings((prev) => ({
                    ...prev,
                    playback: { ...prev.playback, rememberVolume: v },
                  }))}
                />
                {(['preferredAudioLanguage', 'preferredSubtitleLanguage'] as const).map((key) => {
                  const isAudio = key === 'preferredAudioLanguage';
                  const value = settings.playback[key];
                  const languageOptions = [
                    ['auto', 'Auto'], ['en', 'English'], ['ja', 'Japanese'], ['es', 'Spanish'],
                    ['fr', 'French'], ['hi', 'Hindi'], ['ko', 'Korean'], ['de', 'German'],
                    ['it', 'Italian'], ['pt', 'Portuguese'], ['zh', 'Chinese'], ['ar', 'Arabic'],
                    ['ru', 'Russian'], ['nl', 'Dutch'], ['pl', 'Polish'],
                  ];
                  return (
                    <div className="settings-row" key={key}>
                      <div className="settings-row__info">
                        <h3>{isAudio ? 'Preferred Audio Language' : 'Preferred Subtitle Language'}</h3>
                        <p>{isAudio ? 'Choose the matching audio track when the stream offers one.' : 'Choose the matching subtitle track when available.'}</p>
                      </div>
                      <select
                        className="settings-select"
                        value={value}
                        onChange={(event) => updateSettings((prev) => ({
                          ...prev,
                          playback: { ...prev.playback, [key]: event.target.value },
                        }))}
                      >
                        {!languageOptions.some(([code]) => code === value) && <option value={value}>{value}</option>}
                        {languageOptions.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                      </select>
                    </div>
                  );
                })}
                <ToggleRow
                  title="Auto Next Episode"
                  description="Automatically play the next episode when one ends."
                  checked={settings.playback.autoNextEpisode}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, autoNextEpisode: v },
                    }))
                  }
                />
                <ToggleRow
                  title="Auto-Enable Subtitles"
                  description="Turn on the first available subtitle track automatically."
                  checked={settings.playback.autoEnableSubtitles}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, autoEnableSubtitles: v },
                    }))
                  }
                />
                <ToggleRow
                  title="Up Next Episode"
                  description="Continue Watching moves to the next episode once you finish one."
                  checked={settings.playback.upNextEpisode}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, upNextEpisode: v },
                    }))
                  }
                />
                <ToggleRow
                  title="Skip Segments"
                  description="Skip buttons for intros, recaps, credits etc."
                  checked={settings.playback.skipSegments}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, skipSegments: v },
                    }))
                  }
                />
                <ToggleRow
                  title="Auto Skip Segments"
                  description="Skip intros, recaps, credits and previews automatically."
                  checked={settings.playback.autoSkipSegments}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, autoSkipSegments: v },
                    }))
                  }
                />

                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Seek Amount</h3>
                    <p>{settings.playback.seekAmount}s per skip</p>
                  </div>
                  <div className="settings-segmented">
                    {([5, 10, 15, 30] as const).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        className={`settings-segmented__btn ${
                          settings.playback.seekAmount === sec ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          updateSettings((prev) => ({
                            ...prev,
                            playback: { ...prev.playback, seekAmount: sec },
                          }))
                        }
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <ToggleRow
                  title="Double tap to seek"
                  description={`Double tap the left or right side of the video to skip ${settings.playback.seekAmount}s back or forward. The middle still goes fullscreen.`}
                  checked={settings.playback.doubleTapToSeek}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, doubleTapToSeek: v },
                    }))
                  }
                />

                <ToggleRow
                  title="Pause on tab switch"
                  description="Automatically pause playback when you switch to another tab or minimize the window."
                  checked={settings.playback.pauseOnTabSwitch}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      playback: { ...prev.playback, pauseOnTabSwitch: v },
                    }))
                  }
                />

              </div>

              {/* Your Player */}
              <div className="settings-block">
                <div className="settings-block__head">
                  <div>
                    <h3>Your Player</h3>
                    <p>Click buttons to toggle visibility in the player bar.</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      updateSettings((prev) => ({
                        ...prev,
                        playback: { ...prev.playback, playerControls: DEFAULT_PLAYER_CONTROLS },
                      }));
                      addToast('Player controls reset.', 'info');
                    }}
                  >
                    Reset
                  </Button>
                </div>

                <div className="settings-player-preview">
                  <div className="settings-player-preview__top">← Sample Title</div>
                  <div className="settings-player-preview__bar">
                    <div className="settings-player-preview__progress">
                      <span className="settings-player-preview__fill" />
                    </div>
                    <div className="settings-player-preview__controls">
                      {visibleControls.map((ctrl) => (
                        <button
                          key={ctrl.id}
                          type="button"
                          className="settings-player-btn"
                          title={`Hide ${ctrl.label}`}
                          onClick={() => togglePlayerControl(ctrl.id)}
                        >
                          <ControlIcon id={ctrl.id} />
                        </button>
                      ))}
                      <span className="settings-player-preview__time">0:00 / 0:00</span>
                    </div>
                  </div>
                </div>

                <div className="settings-hidden-tray">
                  {hiddenControls.length === 0 ? (
                    <span>Nothing hidden</span>
                  ) : (
                    hiddenControls.map((ctrl) => (
                      <button
                        key={ctrl.id}
                        type="button"
                        className="settings-hidden-pill"
                        onClick={() => togglePlayerControl(ctrl.id)}
                      >
                        + {ctrl.label}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            </>
          )}

          {activeTab === 'watchtogether' && (
            <>
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Watch Together</h2>
                <p>Room playback sync and drift tolerance, applied in watch parties.</p>
              </div>
              <div className="settings-list">
                <ToggleRow
                  title="Sync playback in rooms"
                  description="Keep everyone in a Watch Together room at the same moment. When you host, your play, pause and seek are broadcast; as a guest, host actions are applied locally."
                  checked={settings.watchTogether.syncEnabled}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      watchTogether: { ...prev.watchTogether, syncEnabled: v },
                    }))
                  }
                />
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Sync tolerance</h3>
                    <p>How much drift is allowed before your player re-seeks to the host position.</p>
                  </div>
                  <select
                    className="settings-select"
                    value={String(settings.watchTogether.toleranceSec)}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        watchTogether: { ...prev.watchTogether, toleranceSec: Number(e.target.value) },
                      }))
                    }
                    aria-label="Watch Together sync tolerance"
                  >
                    <option value="0.5">Strict (0.5s)</option>
                    <option value="1.5">Balanced (1.5s)</option>
                    <option value="3">Relaxed (3s)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Hosting defaults</h2>
                <p>Applied when you start a new room. Existing rooms keep their own settings.</p>
              </div>
              <div className="settings-list">
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Default visibility</h3>
                    <p>Public rooms show in the lobby; private rooms are invite-only.</p>
                  </div>
                  <select
                    className="settings-select"
                    value={settings.watchTogether.defaultPrivate ? 'private' : 'public'}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        watchTogether: { ...prev.watchTogether, defaultPrivate: e.target.value === 'private' },
                      }))
                    }
                    aria-label="Default room visibility"
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <ToggleRow
                  title="Sync playback by default"
                  description="Host play, pause and seek apply to everyone in rooms you start."
                  checked={settings.watchTogether.defaultSync}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      watchTogether: { ...prev.watchTogether, defaultSync: v },
                    }))
                  }
                />
                <ToggleRow
                  title="Bot (@bot) by default"
                  description="The assistant answers @bot questions in rooms you start."
                  checked={settings.watchTogether.defaultBot}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      watchTogether: { ...prev.watchTogether, defaultBot: v },
                    }))
                  }
                />
                <ToggleRow
                  title="YouTube mode by default"
                  description="Rooms you start open in YouTube mode (search + shared video)."
                  checked={settings.watchTogether.defaultYoutube}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      watchTogether: { ...prev.watchTogether, defaultYoutube: v },
                    }))
                  }
                />
              </div>
            </div>

            <div className="settings-section">
              <div className="settings-section__head">
                <h2>TorBox</h2>
                <p>Your key stays in this browser and is only sent when you resolve a TorBox link in a room.</p>
              </div>
              <div className="settings-list">
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>TorBox API key</h3>
                    <p>Used by the TorBox panel in Watch Together rooms.</p>
                  </div>
                  <input
                    type="password"
                    className="settings-select"
                    style={{ minWidth: 280 }}
                    value={torboxKeyInput}
                    onChange={(e) => {
                      setTorboxKeyInput(e.target.value);
                      try {
                        const value = e.target.value.trim();
                        if (value) window.localStorage.setItem('lm:torbox:key', value);
                        else window.localStorage.removeItem('lm:torbox:key');
                      } catch {
                        // storage unavailable — key stays in memory only
                      }
                    }}
                    placeholder="Paste TorBox API key"
                    aria-label="TorBox API key"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Open rooms</h3>
                    <p>Start or join a Watch Together room.</p>
                  </div>
                  <Button variant="outline" size="sm" to="/watch-together">Watch Together</Button>
                </div>
              </div>
            </div>
            </>
          )}

          {activeTab === 'anime' && (
            <>
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Anime catalogue</h2>
                <p>Choose the data source for the Anime section.</p>
              </div>
              <div className="settings-list">
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Anime source</h3>
                  </div>
                  <select
                    className="settings-select"
                    value={settings.animeSource}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        animeSource: e.target.value as typeof prev.animeSource,
                      }))
                    }
                    aria-label="Anime catalogue source"
                  >
                    <option value="tmdb">TMDB</option>
                    <option value="anilist">AniList (default)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Audio</h2>
                <p>Default language for anime direct servers (Rayquaza, Dialga, Palkia).</p>
              </div>
              <div className="settings-list">
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Default audio</h3>
                    <p>Used when an anime server starts playing. You can switch per-stream in the player.</p>
                  </div>
                  <select
                    className="settings-select"
                    value={settings.animeDefaultAudio}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        animeDefaultAudio: e.target.value === 'dub' ? 'dub' : 'sub',
                      }))
                    }
                    aria-label="Default anime audio"
                  >
                    <option value="sub">Sub (Japanese)</option>
                    <option value="dub">Dub (English)</option>
                  </select>
                </div>
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Open catalogue</h3>
                    <p>Browse anime on Moovie.</p>
                  </div>
                  <Button variant="outline" size="sm" to="/anime">Anime</Button>
                </div>
              </div>
            </div>
            </>
          )}

          {activeTab === 'region' && (
            <>
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Region</h2>
                <p>Filter the Movies, Shows and TMDB Anime catalogues to titles from one country. Global shows everything. (AniList anime stays Japanese.)</p>
              </div>
              <div className="settings-list">
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Country</h3>
                  </div>
                  <select
                    className="settings-select"
                    value={settings.region}
                    onChange={(e) =>
                      updateSettings((prev) => ({ ...prev, region: e.target.value }))
                    }
                    aria-label="Region"
                  >
                    <option value="">Global (all countries)</option>
                    {countryOptions().map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Open home</h3>
                    <p>See the catalogue filtered to your region.</p>
                  </div>
                  <Button variant="outline" size="sm" to="/">Home</Button>
                </div>
              </div>
            </div>
            </>
          )}

          {activeTab === 'subtitles' && (
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Subtitles</h2>
                <p>Customize how subtitles look during playback.</p>
              </div>

              <div className="settings-sub-preview">
                <span
                  className="settings-sub-preview__text"
                  style={{
                    fontFamily: SUBTITLE_FONT_MAP[settings.subtitles.font] || 'var(--font-ui)',
                    fontSize: `${settings.subtitles.textSize}px`,
                    color: settings.subtitles.textColor,
                    backgroundColor: `rgba(0, 0, 0, ${settings.subtitles.backgroundOpacity / 100})`,
                    backdropFilter: `blur(${settings.subtitles.backgroundBlur}px)`,
                  }}
                >
                  Sample subtitle text
                </span>
              </div>

              <div className="settings-list">
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Font</h3>
                  </div>
                  <select
                    className="settings-select"
                    value={settings.subtitles.font}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        subtitles: {
                          ...prev.subtitles,
                          font: e.target.value as typeof prev.subtitles.font,
                        },
                      }))
                    }
                  >
                    <option value="default">Default</option>
                    <option value="fraunces">Fraunces</option>
                    <option value="general-sans">General Sans</option>
                    <option value="mono">JetBrains Mono</option>
                    <option value="serif">Classic Serif</option>
                  </select>
                </div>

                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Text Size</h3>
                    <p>{settings.subtitles.textSize}px</p>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={36}
                    value={settings.subtitles.textSize}
                    className="settings-slider"
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        subtitles: { ...prev.subtitles, textSize: Number(e.target.value) },
                      }))
                    }
                  />
                </div>

                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Text Color</h3>
                  </div>
                  <label className="settings-color-wrap">
                    <input
                      type="color"
                      value={settings.subtitles.textColor}
                      onChange={(e) =>
                        updateSettings((prev) => ({
                          ...prev,
                          subtitles: {
                            ...prev.subtitles,
                            textColor: e.target.value.toUpperCase(),
                          },
                        }))
                      }
                    />
                    <span>{settings.subtitles.textColor}</span>
                  </label>
                </div>

                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Background Opacity</h3>
                    <p>{settings.subtitles.backgroundOpacity}%</p>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.subtitles.backgroundOpacity}
                    className="settings-slider"
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        subtitles: {
                          ...prev.subtitles,
                          backgroundOpacity: Number(e.target.value),
                        },
                      }))
                    }
                  />
                </div>

                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Background Blur</h3>
                    <p>{settings.subtitles.backgroundBlur}px</p>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    value={settings.subtitles.backgroundBlur}
                    className="settings-slider"
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        subtitles: {
                          ...prev.subtitles,
                          backgroundBlur: Number(e.target.value),
                        },
                      }))
                    }
                  />
                </div>

                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Subtitle Sync</h3>
                    <p>Shift subtitles 5 seconds backward or forward</p>
                  </div>
                  <div className="settings-segmented settings-sync-controls">
                    <button
                      type="button"
                      className="settings-segmented__btn"
                      title="Shift subtitles backward 5 seconds"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          subtitles: {
                            ...prev.subtitles,
                            offsetSeconds: Math.max(-60, prev.subtitles.offsetSeconds - 5),
                          },
                        }))
                      }
                    >
                      −5s
                    </button>
                    <button
                      type="button"
                      className="settings-sync-value"
                      title="Reset subtitle sync"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          subtitles: { ...prev.subtitles, offsetSeconds: 0 },
                        }))
                      }
                    >
                      {formatSubtitleOffset(settings.subtitles.offsetSeconds)}
                    </button>
                    <button
                      type="button"
                      className="settings-segmented__btn"
                      title="Shift subtitles forward 5 seconds"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          subtitles: {
                            ...prev.subtitles,
                            offsetSeconds: Math.min(60, prev.subtitles.offsetSeconds + 5),
                          },
                        }))
                      }
                    >
                      +5s
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'experimental' && (
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>Experimental</h2>
                <p>Try upcoming playback and visual features stored locally in your browser.</p>
              </div>

              <div className="settings-list">
                <ToggleRow
                  title="Ambient Color Bloom"
                  description="Extract dominant backdrop colors around the video player."
                  checked={settings.experimental.ambientBloom}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      experimental: { ...prev.experimental, ambientBloom: v },
                    }))
                  }
                />
                <ToggleRow
                  title="Cinema Grain Overlay"
                  description="Subtle 35mm film grain texture over the interface."
                  checked={settings.experimental.cinemaGrain}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      experimental: { ...prev.experimental, cinemaGrain: v },
                    }))
                  }
                />
                <ToggleRow
                  title="Preload Next Episode"
                  description="Prefetch metadata for the next episode while watching a series."
                  checked={settings.experimental.preloadNextEpisode}
                  onChange={(v) =>
                    updateSettings((prev) => ({
                      ...prev,
                      experimental: { ...prev.experimental, preloadNextEpisode: v },
                    }))
                  }
                />
              </div>

              <div className="settings-actions-row">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    resetSettings();
                    addToast('All settings reset to defaults.', 'info');
                  }}
                >
                  Reset All Settings
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="settings-section">
              <div className="settings-section__head">
                <h2>About</h2>
                <p>Moovie — an editorial streaming interface powered by TMDB.</p>
              </div>

              <div className="settings-list">
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Privacy Policy</h3>
                    <p>Your account name, hashed 4-digit PIN, and user code are stored on the Moovie server. Account settings, watchlist, and Watch Together room data may also be stored there. Playback progress and history are kept in this browser. TMDB and third-party stream providers may receive standard connection information when you use their services. Moovie does not host video files.</p>
                  </div>
                </div>
                <div className="settings-row">
                  <div className="settings-row__info">
                    <h3>Local Data Management</h3>
                    <p>Export your current settings or clear your local watchlist.</p>
                  </div>
                  <div className="settings-actions-row">
                    <Button variant="outline" size="sm" onClick={exportSettings}>
                      Export Settings
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        clearWatchlist();
                        addToast('Local watchlist cleared.', 'info');
                      }}
                    >
                      Clear Watchlist
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

const FALLBACK_COUNTRY_CODES = [
  'US', 'IN', 'GB', 'CA', 'AU', 'DE', 'FR', 'JP', 'KR', 'CN', 'BR', 'MX', 'ES',
  'IT', 'RU', 'ZA', 'NG', 'KE', 'EG', 'AR', 'TR', 'PL', 'NL', 'SE', 'NO', 'DK',
  'FI', 'ID', 'PH', 'TH', 'VN', 'MY', 'SG', 'PK', 'BD', 'LK', 'NP', 'NZ', 'IE',
  'PT', 'GR', 'CZ', 'HU', 'RO', 'UA', 'IL', 'SA', 'AE', 'QA', 'NZ',
];

let cachedCountryOptions: Array<{ code: string; label: string }> | null = null;
function countryOptions(): Array<{ code: string; label: string }> {
  if (cachedCountryOptions) return cachedCountryOptions;
  let codes: string[] = [];
  try {
    codes = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('region') ?? [];
  } catch {
    codes = [];
  }
  if (!codes.length) codes = [...new Set(FALLBACK_COUNTRY_CODES)];
  const display = new Intl.DisplayNames(['en'], { type: 'region' });
  cachedCountryOptions = codes
    .map((code) => ({ code, label: display.of(code) || code }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return cachedCountryOptions;
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="settings-row">
      <div className="settings-row__info">
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        className={`settings-switch ${checked ? 'is-on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="settings-switch__thumb" />
      </button>
    </div>
  );
}
