export interface StreamQualityOption {
  key: string;
  label: string;
  /** Nominal height used for ordering and matching playback preferences (e.g. 2160 for 4K). */
  height: number;
  width: number;
  /** Actual height from the playlist RESOLUTION attribute. */
  resolutionHeight: number;
  bitrate: number;
  levelName: string;
  /** Master playlist URL to load in hls.js. */
  streamUrl: string;
  /** Direct media playlist URL for native HLS playback. */
  variantUrl: string;
}

export interface QualitySourceInput {
  streamUrl: string;
  label?: string;
  height?: number;
}

export interface HlsLevelLike {
  name?: string;
  width?: number;
  height?: number;
  bitrate?: number;
  uri?: string;
}

interface ParsedVariant {
  name: string;
  width: number;
  height: number;
  bitrate: number;
  uri: string;
}

function parseAttributeList(input: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  let index = 0;

  while (index < input.length) {
    while (index < input.length && (input[index] === ',' || input[index] === ' ')) {
      index += 1;
    }
    if (index >= input.length) break;

    const equals = input.indexOf('=', index);
    if (equals < 0) break;
    const key = input.slice(index, equals).trim();
    index = equals + 1;

    let value = '';
    if (input[index] === '"') {
      index += 1;
      const start = index;
      while (index < input.length && input[index] !== '"') index += 1;
      value = input.slice(start, index);
      index += 1;
      while (index < input.length && input[index] !== ',') index += 1;
      if (input[index] === ',') index += 1;
    } else {
      const comma = input.indexOf(',', index);
      const end = comma < 0 ? input.length : comma;
      value = input.slice(index, end).trim();
      index = comma < 0 ? input.length : comma + 1;
    }

    if (key) attrs[key] = value;
  }

  return attrs;
}

function parseResolution(value: string | undefined): { width: number; height: number } {
  if (!value) return { width: 0, height: 0 };
  const match = /^(\d+)x(\d+)$/i.exec(value.trim());
  if (!match) return { width: 0, height: 0 };
  return {
    width: Number.parseInt(match[1], 10) || 0,
    height: Number.parseInt(match[2], 10) || 0,
  };
}

function labelFromVariant(name: string, width: number, height: number): string {
  const trimmed = name.trim();
  if (trimmed) return trimmed;
  if (width >= 3800 || height >= 2000) return '4K UHD';
  if (height > 0) return `${height}p`;
  if (width > 0) return `${width}w`;
  return 'Source';
}

function nominalHeight(label: string, width: number, height: number): number {
  if (/4k|2160/i.test(label) || width >= 3000 || height >= 2000) return 2160;
  if (/1440/i.test(label) || width >= 2400) return 1440;
  if (height > 0) return height;
  const match = /(\d{3,4})p?/i.exec(label);
  return match ? Number.parseInt(match[1], 10) : 0;
}

export function parseMasterPlaylist(text: string, baseUrl: string): ParsedVariant[] {
  const lines = text.split(/\r?\n/);
  const variants: ParsedVariant[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line.startsWith('#EXT-X-STREAM-INF:')) continue;

    const attrs = parseAttributeList(line.slice('#EXT-X-STREAM-INF:'.length));
    let j = i + 1;
    while (j < lines.length && (!lines[j].trim() || lines[j].trim().startsWith('#'))) {
      j += 1;
    }
    const uriLine = j < lines.length ? lines[j].trim() : '';
    if (!uriLine) continue;

    let uri = uriLine;
    try {
      uri = new URL(uriLine, baseUrl).toString();
    } catch {
      // Keep the raw URI if the playlist contains an unusual relative path.
    }

    const { width, height } = parseResolution(attrs.RESOLUTION);
    variants.push({
      name: attrs.NAME?.trim() || '',
      width,
      height,
      bitrate: Number.parseInt(attrs.BANDWIDTH || '0', 10) || 0,
      uri,
    });
    i = j;
  }

  return variants;
}

function toOption(
  variant: ParsedVariant,
  streamUrl: string,
  fallbackLabel?: string
): StreamQualityOption {
  const label = variant.name
    ? variant.name
    : fallbackLabel && !variant.height
    ? fallbackLabel
    : labelFromVariant(variant.name, variant.width, variant.height);
  const height = nominalHeight(label, variant.width, variant.height);
  const resolutionHeight = variant.height || height;

  return {
    key: `${label.toLowerCase()}|${variant.width}x${resolutionHeight}|${variant.bitrate}|${streamUrl}`,
    label,
    height,
    width: variant.width,
    resolutionHeight,
    bitrate: variant.bitrate,
    levelName: variant.name,
    streamUrl,
    variantUrl: variant.uri,
  };
}

export function buildOptionsFromHlsLevels(
  levels: HlsLevelLike[],
  masterUrl: string
): StreamQualityOption[] {
  const options: StreamQualityOption[] = [];
  for (const level of levels) {
    const width = level.width || 0;
    const height = level.height || 0;
    options.push(
      toOption(
        {
          name: level.name?.trim() || '',
          width,
          height,
          bitrate: level.bitrate || 0,
          uri: level.uri || masterUrl,
        },
        masterUrl
      )
    );
  }
  return sortAndDedupe(options);
}

function sortAndDedupe(options: StreamQualityOption[]): StreamQualityOption[] {
  const byKey = new Map<string, StreamQualityOption>();
  for (const option of options) {
    const dedupeKey = `${option.label.toLowerCase()}|${option.width}x${option.resolutionHeight}`;
    const existing = byKey.get(dedupeKey);
    if (!existing || option.bitrate > existing.bitrate) {
      byKey.set(dedupeKey, option);
    }
  }
  return Array.from(byKey.values()).sort(
    (a, b) => b.height - a.height || b.bitrate - a.bitrate
  );
}

async function fetchManifest(url: string, timeoutMs = 3000): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Manifest request failed (${response.status})`);
    return await response.text();
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Build source-level quality options from the partner API without probing any
 * playlists. hls.js refines these with the real variants once the master
 * manifest is parsed, so playback can start immediately.
 */
export function buildOptionsFromQualitySources(
  primaryStreamUrl: string,
  primaryLabel: string | undefined,
  qualitySources: QualitySourceInput[] = []
): StreamQualityOption[] {
  const options: StreamQualityOption[] = [];
  const seenUrls = new Set<string>();
  const seenHeights = new Set<number>();

  const push = (streamUrl: string, label: string | undefined, height: number) => {
    if (!streamUrl || seenUrls.has(streamUrl)) return;
    seenUrls.add(streamUrl);
    if (height > 0 && seenHeights.has(height)) return;
    if (height > 0) seenHeights.add(height);
    options.push({
      key: `source|${streamUrl}`,
      label: label || (height > 0 ? `${height}p` : 'Auto'),
      height,
      width: 0,
      resolutionHeight: height,
      bitrate: 0,
      levelName: '',
      streamUrl,
      variantUrl: streamUrl,
    });
  };

  const primaryHeight = nominalHeight(primaryLabel || '', 0, 0);
  push(
    primaryStreamUrl,
    primaryHeight > 0 ? `${primaryHeight}p` : primaryLabel,
    primaryHeight
  );
  for (const source of qualitySources) {
    const height = source.height || nominalHeight(source.label || '', 0, 0);
    push(source.streamUrl, source.label, height);
  }

  return options.sort((a, b) => b.height - a.height);
}

export async function discoverStreamQualities(
  primaryStreamUrl: string,
  qualitySources: QualitySourceInput[] = []
): Promise<StreamQualityOption[]> {
  const sources: QualitySourceInput[] = [];
  const seenUrls = new Set<string>();
  for (const source of [{ streamUrl: primaryStreamUrl }, ...qualitySources]) {
    if (!source.streamUrl || seenUrls.has(source.streamUrl)) continue;
    seenUrls.add(source.streamUrl);
    sources.push(source);
  }

  const results = await Promise.allSettled(
    sources.map(async (source) => ({
      source,
      text: await fetchManifest(source.streamUrl),
    }))
  );

  const options: StreamQualityOption[] = [];
  for (const result of results) {
    if (result.status !== 'fulfilled') continue;
    const { source, text } = result.value;
    if (!text.includes('#EXTM3U')) continue;

    const variants = parseMasterPlaylist(text, source.streamUrl);
    if (variants.length > 0) {
      for (const variant of variants) {
        options.push(toOption(variant, source.streamUrl, source.label));
      }
      continue;
    }

    // Direct media playlist (not a master): expose a single option if we know its label.
    if (source.label) {
      options.push({
        key: `${source.label.toLowerCase()}|${source.streamUrl}`,
        label: source.label,
        height: source.height || nominalHeight(source.label, 0, 0),
        width: 0,
        resolutionHeight: source.height || nominalHeight(source.label, 0, 0),
        bitrate: 0,
        levelName: '',
        streamUrl: source.streamUrl,
        variantUrl: source.streamUrl,
      });
    }
  }

  return sortAndDedupe(options);
}

const MAX_AUTO_QUALITY_HEIGHT = 1080;

export function pickInitialQuality(
  options: StreamQualityOption[],
  lowDataMode: boolean,
  preferredQuality: string
): StreamQualityOption | null {
  if (options.length === 0) return null;
  if (lowDataMode) return options[options.length - 1];
  if (preferredQuality === 'auto') {
    // 4K releases use HEVC, which many browsers cannot decode. Prefer the
    // highest broadly-compatible level (1080p H.264) for automatic playback.
    return (
      options.find((option) => option.height <= MAX_AUTO_QUALITY_HEIGHT) ||
      options[options.length - 1]
    );
  }

  const target = Number.parseInt(preferredQuality, 10);
  if (!Number.isFinite(target)) return options[0];
  return [...options].sort(
    (a, b) => Math.abs(a.height - target) - Math.abs(b.height - target) || b.height - a.height
  )[0];
}

/** Next lower-bitrate/resolution option after a fatal codec error. */
export function getLowerQualityOption(
  options: StreamQualityOption[],
  current: StreamQualityOption | null
): StreamQualityOption | null {
  if (!current) return null;
  return (
    [...options]
      .sort((a, b) => b.height - a.height || b.bitrate - a.bitrate)
      .find((option) => option.height < current.height) || null
  );
}

export function findLevelIndex(levels: HlsLevelLike[], option: StreamQualityOption | null): number {
  if (!option) return -1;
  let bestIndex = -1;
  let bestScore = 0;

  levels.forEach((level, index) => {
    let score = 0;
    const levelName = (level.name || '').trim();
    if (option.levelName && levelName === option.levelName) score += 4;
    if (option.width && level.width && option.width === level.width) score += 2;
    if (option.resolutionHeight && level.height && option.resolutionHeight === level.height) {
      score += 2;
    }
    if (option.bitrate && level.bitrate && option.bitrate === level.bitrate) score += 1;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  return bestIndex;
}
