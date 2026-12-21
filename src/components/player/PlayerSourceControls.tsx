'use client';

import React from 'react';

export type PlayerSourceMode = 'direct' | 'embed';
export type DirectPlayerServer = 'arceus' | 'giratina';
export type EmbedPlayerProvider = 'vidgold' | 'vidrift' | 'vidmario';

export function PlayerSourceControls({
  mode,
  directServer,
  embedProvider,
  onModeChange,
  onDirectServerChange,
  onEmbedProviderChange,
}: {
  mode: PlayerSourceMode;
  directServer: DirectPlayerServer;
  embedProvider: EmbedPlayerProvider;
  onModeChange: (mode: PlayerSourceMode) => void;
  onDirectServerChange: (server: DirectPlayerServer) => void;
  onEmbedProviderChange: (provider: EmbedPlayerProvider) => void;
}) {
  return (
    <section className="player-source-controls" aria-label="Playback source">
      <div className="player-source-controls__group" role="group" aria-label="Source type">
        <button type="button" className={mode === 'direct' ? 'is-active' : ''} aria-pressed={mode === 'direct'} onClick={() => onModeChange('direct')}>Direct</button>
        <button type="button" className={mode === 'embed' ? 'is-active' : ''} aria-pressed={mode === 'embed'} onClick={() => onModeChange('embed')}>Embed</button>
      </div>
      {mode === 'direct' ? (
        <div className="player-source-controls__servers" role="group" aria-label="Direct server">
          <button type="button" className={directServer === 'arceus' ? 'is-active' : ''} aria-pressed={directServer === 'arceus'} onClick={() => onDirectServerChange('arceus')}>Arceus</button>
          <button type="button" className={directServer === 'giratina' ? 'is-active' : ''} aria-pressed={directServer === 'giratina'} onClick={() => onDirectServerChange('giratina')}>Giratina</button>
        </div>
      ) : (
        <div className="player-source-controls__servers" role="group" aria-label="Embed provider">
          <button type="button" className={embedProvider === 'vidgold' ? 'is-active' : ''} aria-pressed={embedProvider === 'vidgold'} onClick={() => onEmbedProviderChange('vidgold')}>Vidgold</button>
          <button type="button" className={embedProvider === 'vidrift' ? 'is-active' : ''} aria-pressed={embedProvider === 'vidrift'} onClick={() => onEmbedProviderChange('vidrift')}>Vidrift</button>
          <button type="button" className={embedProvider === 'vidmario' ? 'is-active' : ''} aria-pressed={embedProvider === 'vidmario'} onClick={() => onEmbedProviderChange('vidmario')}>VidMario</button>
        </div>
      )}
    </section>
  );
}
