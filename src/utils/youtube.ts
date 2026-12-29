/**
 * Safe YouTube URL parsing and embed helpers.
 * Never embeds arbitrary untrusted iframe URLs — only strictly validated 11-char YouTube IDs.
 */

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function extractYouTubeId(rawUrl?: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const input = rawUrl.trim();

  if (YOUTUBE_ID_REGEX.test(input)) {
    return input;
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = parsed.pathname.split('/').filter(Boolean)[0] || null;
  } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname === '/watch') {
      candidate = parsed.searchParams.get('v');
    } else if (
      parsed.pathname.startsWith('/embed/') ||
      parsed.pathname.startsWith('/shorts/') ||
      parsed.pathname.startsWith('/live/')
    ) {
      candidate = parsed.pathname.split('/').filter(Boolean)[1] || null;
    }
  }

  return candidate && YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
}

export function getYouTubeEmbedUrl(rawUrl?: string): string | null {
  const id = extractYouTubeId(rawUrl);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
}

export function getYouTubeThumbnailUrl(rawUrl?: string): string | null {
  const id = extractYouTubeId(rawUrl);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

export function isValidYouTubeUrl(rawUrl?: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return true;
  return extractYouTubeId(rawUrl) !== null;
}

const DIRECT_VIDEO_EXT_REGEX = /\.(mp4|webm|mov|ogg|m4v)(\?.*|#.*)?$/i;

export function getDirectVideoUrl(rawUrl?: string): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const input = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  if (DIRECT_VIDEO_EXT_REGEX.test(parsed.pathname + parsed.search)) {
    return parsed.toString();
  }
  return null;
}

export function isValidTutorialVideoUrl(rawUrl?: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return true;
  return extractYouTubeId(rawUrl) !== null || getDirectVideoUrl(rawUrl) !== null;
}
