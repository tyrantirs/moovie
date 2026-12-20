import Hls, {
  type FragmentLoaderContext,
  type HlsConfig,
  type Loader,
  type LoaderCallbacks,
  type LoaderConfiguration,
} from 'hls.js';
import { toCloudflareImageUrl } from './cdn';

/** Create a fragment loader class with a failure counter scoped to one Hls instance. */
export function createCloudflareFragmentLoader(failureState: { current: number } = { current: 0 }) {
  const createDefaultLoader = (config: HlsConfig) =>
    new Hls.DefaultConfig.loader(config) as Loader<FragmentLoaderContext>;

  return class CloudflareFragmentLoader implements Loader<FragmentLoaderContext> {
    private inner: Loader<FragmentLoaderContext>;
    private readonly config: HlsConfig;
    private destroyed = false;

    constructor(config: HlsConfig) {
      this.config = config;
      this.inner = createDefaultLoader(config);
    }

    get context(): FragmentLoaderContext | null {
      return this.inner.context as FragmentLoaderContext | null;
    }

    get stats() {
      return this.inner.stats;
    }

    getResponseHeader(name: string): string | null {
      return this.inner.getResponseHeader?.(name) ?? null;
    }

    getCacheAge(): number | null {
      return this.inner.getCacheAge?.() ?? null;
    }

    destroy(): void {
      this.destroyed = true;
      this.inner.destroy();
    }

    abort(): void {
      this.inner.abort();
    }

    load(
      context: FragmentLoaderContext,
      config: LoaderConfiguration,
      callbacks: LoaderCallbacks<FragmentLoaderContext>
    ): void {
      const bunnyContext = context;
      const bunnyUrl = context.url;
      const cloudflareUrl = toCloudflareImageUrl(bunnyUrl);
      if (!cloudflareUrl || failureState.current >= 3) {
        this.inner.load(bunnyContext, config, callbacks);
        return;
      }

      let finished = false;
      let fallbackStarted = false;

      const forwardProgress: LoaderCallbacks<FragmentLoaderContext>['onProgress'] = (
        stats,
        progressContext,
        data,
        networkDetails
      ) => {
        if (!finished) callbacks.onProgress?.(stats, progressContext, data, networkDetails);
      };

      const finishSuccess: LoaderCallbacks<FragmentLoaderContext>['onSuccess'] = (
        response,
        stats,
        loadedContext,
        networkDetails
      ) => {
        if (finished) return;
        finished = true;
        if (!fallbackStarted) failureState.current = 0;
        callbacks.onSuccess(response, stats, loadedContext, networkDetails);
      };

      const finishError: LoaderCallbacks<FragmentLoaderContext>['onError'] = (
        error,
        errorContext,
        networkDetails,
        stats
      ) => {
        if (finished) return;
        finished = true;
        callbacks.onError(error, bunnyContext, networkDetails, stats);
      };

      const finishTimeout: LoaderCallbacks<FragmentLoaderContext>['onTimeout'] = (
        stats,
        timeoutContext,
        networkDetails
      ) => {
        if (finished) return;
        finished = true;
        callbacks.onTimeout(stats, bunnyContext, networkDetails);
      };

      const finishAbort: NonNullable<LoaderCallbacks<FragmentLoaderContext>['onAbort']> = (
        stats,
        abortedContext,
        networkDetails
      ) => {
        if (finished) return;
        finished = true;
        callbacks.onAbort?.(stats, bunnyContext, networkDetails);
      };

      const fallbackToBunny = () => {
        if (finished || fallbackStarted || this.destroyed) return;
        fallbackStarted = true;
        failureState.current += 1;

        // hls.js loaders can only be used once, so create a fresh loader for
        // the signed fallback request while keeping the fragment's stats object.
        const previousStats = this.inner.stats;
        const nextInner = createDefaultLoader(this.config);
        if (previousStats) {
          previousStats.aborted = false;
          previousStats.loaded = 0;
          previousStats.total = 0;
          previousStats.loading.start = 0;
          previousStats.loading.first = 0;
          previousStats.loading.end = 0;
          nextInner.stats = previousStats;
        }
        this.inner = nextInner;

        nextInner.load(bunnyContext, config, {
          onSuccess: finishSuccess,
          onError: finishError,
          onTimeout: finishTimeout,
          onAbort: finishAbort,
          onProgress: forwardProgress,
        });
      };

      this.inner.load(
        { ...context, url: cloudflareUrl },
        config,
        {
          onSuccess: finishSuccess,
          onError: fallbackToBunny,
          onTimeout: fallbackToBunny,
          onAbort: finishAbort,
          onProgress: forwardProgress,
        }
      );
    }
  };
}
