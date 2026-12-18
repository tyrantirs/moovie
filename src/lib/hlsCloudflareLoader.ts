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

  return class CloudflareFragmentLoader implements Loader<FragmentLoaderContext> {
    private readonly inner: Loader<FragmentLoaderContext>;

    constructor(config: HlsConfig) {
      this.inner = new Hls.DefaultConfig.loader(config) as Loader<FragmentLoaderContext>;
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
      const bunnyUrl = context.url;
      const cloudflareUrl = toCloudflareImageUrl(bunnyUrl);
      if (!cloudflareUrl || failureState.current >= 3) {
        this.inner.load(context, config, callbacks);
        return;
      }

      let completed = false;
      const fallbackToBunny = () => {
        if (completed) return;
        completed = true;
        failureState.current += 1;
        context.url = bunnyUrl;
        this.inner.load(context, config, callbacks);
      };

      context.url = cloudflareUrl;
      this.inner.load(context, config, {
        onSuccess: (response, stats, loadedContext, networkDetails) => {
          if (completed) return;
          completed = true;
          failureState.current = 0;
          callbacks.onSuccess(response, stats, loadedContext, networkDetails);
        },
        onError: fallbackToBunny,
        onTimeout: fallbackToBunny,
        onAbort: (stats, abortedContext, networkDetails) => {
          if (completed) return;
          completed = true;
          abortedContext.url = bunnyUrl;
          callbacks.onAbort?.(stats, abortedContext, networkDetails);
        },
        onProgress: (stats, progressContext, data, networkDetails) => {
          if (!completed) callbacks.onProgress?.(stats, progressContext, data, networkDetails);
        },
      });
    }
  };
}
