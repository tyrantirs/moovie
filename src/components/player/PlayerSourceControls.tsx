'use client';

import React, { useEffect, useRef } from 'react';

export type PlayerSourceMode = 'direct' | 'embed';
export type DirectPlayerServer = 'arceus' | 'giratina' | 'rayquaza' | 'dialga' | 'palkia' | 'zekrom' | 'reshiram' | 'kyurem';
export type EmbedPlayerProvider = 'vidgold' | 'vidrift' | 'vidmario';

export function PlayerSourceControls({
  mode,
  directServer,
  embedProvider,
  onModeChange,
  onDirectServerChange,
  onEmbedProviderChange,
  playingServer = null,
}: {
  mode: PlayerSourceMode;
  directServer: DirectPlayerServer;
  embedProvider: EmbedPlayerProvider;
  onModeChange: (mode: PlayerSourceMode) => void;
  onDirectServerChange: (server: DirectPlayerServer) => void;
  onEmbedProviderChange: (provider: EmbedPlayerProvider) => void;
  /** Server actually playing right now (reported by the player on fallback). */
  playingServer?: DirectPlayerServer | null;
}) {
  const serversRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());
  const effectivePlaying = mode === 'direct' ? playingServer : embedProvider;

  // Keep the currently-playing server visible: horizontally scroll its
  // button to the center of the row whenever it changes (incl. auto-fallback).
  useEffect(() => {
    if (!effectivePlaying) return;
    const container = serversRef.current;
    const btn = buttonRefs.current.get(effectivePlaying);
    if (!container || !btn) return;
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    if (bRect.left >= cRect.left && bRect.right <= cRect.right) return;
    const target = container.scrollLeft + (bRect.left - cRect.left) - (container.clientWidth - bRect.width) / 2;
    container.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [effectivePlaying, mode]);

  const serverButton = (key: string, label: string, active: boolean, playing: boolean, onClick: () => void) => (
    <button
      key={key}
      ref={(node) => {
        if (node) buttonRefs.current.set(key, node);
        else buttonRefs.current.delete(key);
      }}
      type="button"
      className={`${active ? 'is-active' : ''} ${playing ? 'is-playing' : ''}`.trim() || undefined}
      aria-pressed={active}
      aria-current={playing ? 'true' : undefined}
      onClick={onClick}
    >
      {playing && <span className="player-source-controls__playing-dot" aria-hidden="true" />}
      {label}
      {playing && <span className="sr-only"> (now playing)</span>}
    </button>
  );

  return (
    <section className="player-source-controls" aria-label="Playback source">
      <div className="player-source-controls__group" role="group" aria-label="Source type">
        <button type="button" className={mode === 'direct' ? 'is-active' : ''} aria-pressed={mode === 'direct'} onClick={() => onModeChange('direct')}>Direct</button>
        <button type="button" className={mode === 'embed' ? 'is-active' : ''} aria-pressed={mode === 'embed'} onClick={() => onModeChange('embed')}>Embed</button>
      </div>
      {mode === 'direct' ? (
        <div ref={serversRef} className="player-source-controls__servers" role="group" aria-label="Direct server">
          {serverButton('arceus', 'Arceus', directServer === 'arceus', playingServer === 'arceus', () => onDirectServerChange('arceus'))}
          {serverButton('giratina', 'Giratina', directServer === 'giratina', playingServer === 'giratina', () => onDirectServerChange('giratina'))}
          {serverButton('rayquaza', 'Rayquaza', directServer === 'rayquaza', playingServer === 'rayquaza', () => onDirectServerChange('rayquaza'))}
          {serverButton('dialga', 'Dialga', directServer === 'dialga', playingServer === 'dialga', () => onDirectServerChange('dialga'))}
          {serverButton('palkia', 'Palkia', directServer === 'palkia', playingServer === 'palkia', () => onDirectServerChange('palkia'))}
          {/* Zekrom hidden while NetMirror CDN throttles our IP (429s) — flip back when it lifts. */}
          {false && serverButton('zekrom', 'Zekrom', directServer === 'zekrom', playingServer === 'zekrom', () => onDirectServerChange('zekrom'))}
          {serverButton('reshiram', 'Reshiram', directServer === 'reshiram', playingServer === 'reshiram', () => onDirectServerChange('reshiram'))}
          {serverButton('kyurem', 'Kyurem', directServer === 'kyurem', playingServer === 'kyurem', () => onDirectServerChange('kyurem'))}
        </div>
      ) : (
        <div ref={serversRef} className="player-source-controls__servers" role="group" aria-label="Embed provider">
          {serverButton('vidgold', 'Vidgold', embedProvider === 'vidgold', embedProvider === 'vidgold', () => onEmbedProviderChange('vidgold'))}
          {serverButton('vidrift', 'Vidrift', embedProvider === 'vidrift', embedProvider === 'vidrift', () => onEmbedProviderChange('vidrift'))}
          {serverButton('vidmario', 'VidMario', embedProvider === 'vidmario', embedProvider === 'vidmario', () => onEmbedProviderChange('vidmario'))}
        </div>
      )}
    </section>
  );
}
