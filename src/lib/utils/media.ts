import { buildSiteBaseUrl } from "@/lib/utils/site-url";

/**
 * Sanitizes and normalizes media asset URLs, stripping transient query parameters
 * from local storage proxies (/api/uploads/...) and extracting persistent local proxy paths
 * from legacy full-domain S3/R2/local URLs.
 *
 * @param {string | null | undefined} url - Raw media asset URL.
 * @returns {string} Sanitized, persistent proxy URL.
 */
export function normalizeMediaUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("/api/uploads/")) {
    return trimmed.split("?")[0];
  }

  const apiUploadsMatch = trimmed.match(/^https?:\/\/[^/]+(\/api\/uploads\/[^?#]+)/i);
  if (apiUploadsMatch && apiUploadsMatch[1]) {
    return apiUploadsMatch[1];
  }

  const uploadsMatch = trimmed.match(/^https?:\/\/[^/]+(\/uploads\/[^?#]+)/i);
  if (uploadsMatch && uploadsMatch[1]) {
    return `/api${uploadsMatch[1]}`;
  }

  const staticSvgMatch = trimmed.match(/^https?:\/\/[^/]+(\/(?:icon|logo)\.svg)/i);
  if (staticSvgMatch && staticSvgMatch[1]) {
    return staticSvgMatch[1];
  }

  const r2OrS3Match = trimmed.match(/^https?:\/\/[^/]+\.(?:r2\.cloudflarestorage\.com|amazonaws\.com)\/([^?#]+)/i);
  if (r2OrS3Match && r2OrS3Match[1]) {
    const rawPath = decodeURIComponent(r2OrS3Match[1]).replace(/^\/+/, "");
    return `/api/uploads/${rawPath}`;
  }

  return trimmed;
}

/**
 * Resolves an absolute HTTP URL from a potentially relative asset path or local endpoint.
 *
 * @param {string | null | undefined} urlOrPath - Relative asset path, relative URL (/api/uploads/...), or full URL.
 * @param {string} baseUrl - Canonical site base URL (e.g., https://kagarisoft.unsetsoft.com).
 * @returns {string | undefined} Fully qualified absolute URL or undefined.
 */
export function resolveAbsoluteUrl(urlOrPath: string | null | undefined, baseUrl: string): string | undefined {
  if (!urlOrPath) return undefined;
  const cleanPath = normalizeMediaUrl(urlOrPath);
  if (!cleanPath) return undefined;
  if (cleanPath.startsWith("http://") || cleanPath.startsWith("https://")) {
    return cleanPath;
  }
  const cleanBase = baseUrl.replace(/\/$/, "");
  const formattedPath = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
  return `${cleanBase}${formattedPath}`;
}

/**
 * Resolves a media asset URL against the blog site's configured domain.
 *
 * @param {string | null | undefined} url - Raw media URL or relative asset path.
 * @param {string | null | undefined} siteDomain - Blog domain configured for the active site.
 * @param {string} [fallbackBaseUrl] - Base URL used when the site domain is unavailable.
 * @returns {string} Fully qualified media URL, or the original value when no base is available.
 */
export function resolveMediaUrl(
  url?: string | null,
  siteDomain?: string | null,
  fallbackBaseUrl?: string
): string {
  if (!url) return "";
  const trimmedDomain = siteDomain?.trim();
  const baseUrl = trimmedDomain ? buildSiteBaseUrl(trimmedDomain) : fallbackBaseUrl || "";
  if (!baseUrl) return url;
  return resolveAbsoluteUrl(url, baseUrl) || url;
}

/**
 * Rewrites local and legacy media image sources inside HTML to absolute site URLs.
 *
 * @param {string} content - HTML content containing media references.
 * @param {string} baseUrl - Canonical site base URL (e.g. `https://blog.example.com`).
 * @returns {string} HTML content with absolute media `src` attributes.
 */
export function resolveHtmlMediaUrls(content: string, baseUrl: string): string {
  if (!content || !baseUrl) return content;
  const normalized = normalizeHtmlMediaUrls(content);
  const cleanBase = baseUrl.replace(/\/$/, "");
  return normalized.replace(
    /(\ssrc=["'])([^"']+)(["'])/gi,
    (match, prefix: string, value: string, suffix: string) => {
      const trimmed = value.trim();
      const isMediaSource =
        trimmed.startsWith("/api/uploads/") ||
        trimmed.startsWith("/uploads/") ||
        /^https?:\/\//i.test(trimmed);
      if (!isMediaSource) return match;
      const resolved = resolveAbsoluteUrl(trimmed, cleanBase);
      return resolved ? `${prefix}${resolved}${suffix}` : match;
    }
  );
}

/**
 * Normalizes all legacy S3/R2 presigned image URLs inside HTML or Markdown strings to /api/uploads/...
 *
 * @param {string} content - Raw HTML or Markdown string.
 * @returns {string} Sanitized content with permanent proxy URLs.
 */
export function normalizeHtmlMediaUrls(content: string): string {
  if (!content) return "";
  let updated = content;

  updated = updated.replace(
    /https?:\/\/[^\s"'<>]+\.(?:r2\.cloudflarestorage\.com|amazonaws\.com)\/([^\s"'<>?#)]+)(?:\?[^\s"'<>)]*)?/gi,
    (_match, rawKey) => {
      const cleanKey = decodeURIComponent(rawKey).replace(/^\/+/, "");
      return `/api/uploads/${cleanKey}`;
    }
  );

  updated = updated.replace(
    /(?:https?:\/\/[^\s"'<>]+)?\/api\/uploads\/([^\s"'<>?#)]+)(?:\?[^\s"'<>)]*)?/gi,
    (_match, rawKey) => {
      const cleanKey = decodeURIComponent(rawKey).replace(/^\/+/, "");
      return `/api/uploads/${cleanKey}`;
    }
  );

  return updated;
}

/**
 * Formats byte counts into human-readable file size strings (`0 B`, `1.2 MB`, etc.).
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
