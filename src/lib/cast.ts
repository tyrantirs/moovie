const CAST_SDK_URL = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
const CAST_SESSION_EVENT_FALLBACK = 'sessionstatechanged';

interface CastSession {
  loadMedia?: (request: unknown) => Promise<void> | void;
  getSessionObj?: () => {
    loadMedia?: (
      request: unknown,
      onSuccess?: () => void,
      onError?: (error: unknown) => void
    ) => void;
  } | null;
}

interface CastContext {
  setOptions: (options: { receiverApplicationId: string; autoJoinPolicy?: string }) => void;
  requestSession: () => Promise<void>;
  getCurrentSession: () => CastSession | null;
  endCurrentSession: (stopCasting: boolean) => void;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

interface CastMediaInfo {
  contentType?: string;
  metadata?: unknown;
}

interface CastLoadRequest {
  autoplay?: boolean;
  currentTime?: number;
}

interface CastMediaNamespace {
  DEFAULT_MEDIA_RECEIVER_APP_ID?: string;
  DEFAULT_MEDIA_RECEIVER_ID?: string;
  MediaInfo: new (contentId: string, contentType?: string) => CastMediaInfo;
  LoadRequest: new (mediaInfo: CastMediaInfo) => CastLoadRequest;
  GenericMediaMetadata: new () => { title?: string; subtitle?: string };
}

interface CastGlobal {
  __onGCastApiAvailable?: (available: boolean) => void;
  cast?: {
    framework?: {
      CastContext?: { getInstance: () => CastContext };
      CastContextEventType?: { SESSION_STATE_CHANGED?: string };
    };
  };
  chrome?: {
    cast?: {
      AutoJoinPolicy?: { ORIGIN_SCOPED?: string };
      media?: CastMediaNamespace;
    };
  };
}

interface CastableVideoElement extends HTMLVideoElement {
  webkitShowPlaybackTargetPicker?: () => void;
  webkitCurrentPlaybackTargetIsWireless?: boolean;
}

export interface CastMediaOptions {
  url: string;
  title: string;
  subtitle?: string;
  currentTime?: number;
  contentType?: string;
}

export type CastStartResult = 'connected' | 'cancelled' | 'unavailable' | 'failed';

let sdkPromise: Promise<boolean> | null = null;
let castContextConfigured = false;

function getCastGlobal(): CastGlobal {
  return globalThis as unknown as CastGlobal;
}

function getCastContext(): CastContext | null {
  try {
    return getCastGlobal().cast?.framework?.CastContext?.getInstance() ?? null;
  } catch {
    return null;
  }
}

function initializeCastContext(): boolean {
  if (castContextConfigured) return true;
  const global = getCastGlobal();
  const context = getCastContext();
  const media = global.chrome?.cast?.media;
  if (!context || !media) return false;

  const receiverApplicationId =
    media.DEFAULT_MEDIA_RECEIVER_APP_ID || media.DEFAULT_MEDIA_RECEIVER_ID;
  if (!receiverApplicationId) return false;

  context.setOptions({
    receiverApplicationId,
    autoJoinPolicy: global.chrome?.cast?.AutoJoinPolicy?.ORIGIN_SCOPED || 'origin_scoped',
  });
  castContextConfigured = true;
  return true;
}

function isCastSdkReady(global: CastGlobal): boolean {
  return Boolean(global.cast?.framework?.CastContext && global.chrome?.cast?.media);
}

export function hasNativeAirPlayPicker(): boolean {
  return (
    typeof HTMLVideoElement !== 'undefined' &&
    'webkitShowPlaybackTargetPicker' in HTMLVideoElement.prototype
  );
}

/** Load the Cast sender SDK once and configure the default media receiver. */
export function loadCastSdk(): Promise<boolean> {
  if (typeof window === 'undefined' || hasNativeAirPlayPicker()) return Promise.resolve(false);
  if (sdkPromise) return sdkPromise;

  const global = getCastGlobal();
  if (isCastSdkReady(global)) {
    const ready = initializeCastContext();
    sdkPromise = Promise.resolve(ready);
    return sdkPromise;
  }

  sdkPromise = new Promise<boolean>((resolve) => {
    let settled = false;
    let timer = 0;

    const finish = (available: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      const ready = available && initializeCastContext();
      if (!ready) sdkPromise = null;
      resolve(ready);
    };

    const handleScriptLoad = () => {
      if (isCastSdkReady(global)) finish(true);
    };

    global.__onGCastApiAvailable = finish;

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-moovie-cast-sdk="true"]'
    );
    if (existing) {
      if (existing.dataset.moovieCastLoaded === 'true') {
        finish(false);
        return;
      }
      existing.addEventListener('load', handleScriptLoad, { once: true });
      existing.addEventListener('error', () => finish(false), { once: true });
      timer = window.setTimeout(() => finish(isCastSdkReady(global)), 10000);
      return;
    }

    const script = document.createElement('script');
    script.src = CAST_SDK_URL;
    script.async = true;
    script.dataset.moovieCastSdk = 'true';
    script.addEventListener(
      'load',
      () => {
        script.dataset.moovieCastLoaded = 'true';
        handleScriptLoad();
      },
      { once: true }
    );
    script.addEventListener('error', () => finish(false), { once: true });
    document.head.appendChild(script);
    timer = window.setTimeout(() => finish(isCastSdkReady(global)), 10000);
  });

  return sdkPromise;
}

/** Subscribe to Google Cast session changes once the SDK is ready. */
export function subscribeCastSession(
  listener: (active: boolean) => void
): () => void {
  const context = getCastContext();
  if (!context) {
    listener(false);
    return () => {};
  }

  const eventName =
    getCastGlobal().cast?.framework?.CastContextEventType?.SESSION_STATE_CHANGED ||
    CAST_SESSION_EVENT_FALLBACK;
  const handleChange = () => listener(Boolean(context.getCurrentSession()));
  context.addEventListener(eventName, handleChange);
  handleChange();

  return () => context.removeEventListener(eventName, handleChange);
}

function getCastErrorCode(error: unknown): string {
  if (typeof error === 'string') return error.toLowerCase();
  if (!error || typeof error !== 'object') return '';
  const record = error as { code?: unknown; description?: unknown; name?: unknown };
  if (typeof record.code === 'string') return record.code.toLowerCase();
  if (typeof record.description === 'string') return record.description.toLowerCase();
  if (typeof record.name === 'string') return record.name.toLowerCase();
  return '';
}

function isCancelledCastError(error: unknown): boolean {
  const code = getCastErrorCode(error);
  return code.includes('cancel') || code === 'abort';
}

function isHlsStreamUrl(url: string): boolean {
  return /\.m3u8(?:$|[?#])/i.test(url) || /hls=1/i.test(url);
}

async function loadMediaOnSession(session: CastSession, request: CastLoadRequest): Promise<void> {
  if (typeof session.loadMedia === 'function') {
    await session.loadMedia(request);
    return;
  }

  const legacySession = session.getSessionObj?.();
  if (legacySession?.loadMedia) {
    await new Promise<void>((resolve, reject) => {
      legacySession.loadMedia!(request, resolve, reject);
    });
    return;
  }

  throw new Error('Cast session cannot load media.');
}

export async function startCasting(options: CastMediaOptions): Promise<CastStartResult> {
  const ready = await loadCastSdk();
  const global = getCastGlobal();
  const context = getCastContext();
  const mediaNamespace = global.chrome?.cast?.media;
  if (!ready || !context || !mediaNamespace) return 'unavailable';

  try {
    await context.requestSession();
    const session = context.getCurrentSession();
    if (!session) return 'failed';

    const contentType =
      options.contentType || (isHlsStreamUrl(options.url) ? 'application/x-mpegurl' : 'video/mp4');
    const mediaInfo = new mediaNamespace.MediaInfo(options.url, contentType);
    mediaInfo.contentType = contentType;

    const metadata = new mediaNamespace.GenericMediaMetadata();
    metadata.title = options.title;
    if (options.subtitle) metadata.subtitle = options.subtitle;
    mediaInfo.metadata = metadata;

    const request = new mediaNamespace.LoadRequest(mediaInfo);
    request.autoplay = true;
    request.currentTime = Math.max(0, Number(options.currentTime) || 0);

    await loadMediaOnSession(session, request);
    return 'connected';
  } catch (error) {
    if (context.getCurrentSession()) {
      try {
        context.endCurrentSession(true);
      } catch {
        // Ignore cleanup failures after a failed load.
      }
    }
    return isCancelledCastError(error) ? 'cancelled' : 'failed';
  }
}

export function stopCasting(): void {
  const context = getCastContext();
  if (!context?.getCurrentSession()) return;
  try {
    context.endCurrentSession(true);
  } catch {
    // Ignore disconnect failures.
  }
}

/** Enable AirPlay/Remote Playback on the video element and track wireless state. */
export function configureNativeCasting(
  video: HTMLVideoElement,
  onActiveChange: (active: boolean) => void
): () => void {
  const castable = video as CastableVideoElement;
  castable.setAttribute('x-webkit-airplay', 'allow');
  castable.disableRemotePlayback = false;

  const sync = () => onActiveChange(Boolean(castable.webkitCurrentPlaybackTargetIsWireless));
  sync();
  castable.addEventListener('webkitcurrentplaybacktargetiswirelesschanged', sync);
  return () => castable.removeEventListener('webkitcurrentplaybacktargetiswirelesschanged', sync);
}

/** Show the browser-native AirPlay or Remote Playback picker when available. */
export async function promptNativeCast(video: HTMLVideoElement): Promise<boolean> {
  const castable = video as CastableVideoElement;
  castable.setAttribute('x-webkit-airplay', 'allow');
  castable.disableRemotePlayback = false;

  if (typeof castable.webkitShowPlaybackTargetPicker === 'function') {
    try {
      castable.webkitShowPlaybackTargetPicker();
      return true;
    } catch {
      // Fall through to the standard Remote Playback API.
    }
  }

  if (castable.remote && typeof castable.remote.prompt === 'function') {
    try {
      await castable.remote.prompt();
      return true;
    } catch (error) {
      const name = error && typeof error === 'object' && 'name' in error
        ? String((error as { name?: unknown }).name)
        : '';
      if (name === 'NotSupportedError' || name === 'NotFoundError' || name === 'NotAllowedError') {
        return false;
      }
      // A dismissed picker (AbortError) still means the browser handled it.
      return true;
    }
  }

  return false;
}
