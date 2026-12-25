const DEFAULT_IMAGE = "/og-image.jpg";
const DEFAULT_AUTHOR_AVATAR = "";
const RETIRED_UNSPLASH_IMAGE_IDS = [
  "photo-1677756119517-756a188d2d94",
  "photo-1677442136019-21780efad99a",
];

const INVALID_IMAGE_PATTERNS = [
  "source.unsplash.com",
  "placehold.co",
  "127.0.0.1",
  "localhost",
  "[IMAGE-PLACEHOLDER",
  "%5BIMAGE-PLACEHOLDER",
  "FILL_BY_DEV",
];

export function cleanImageUrl(url) {
  if (!url || typeof url !== "string") return DEFAULT_IMAGE;
  const trimmed = url.trim();
  if (!trimmed || /^data:image\/svg\+xml/i.test(trimmed)) return DEFAULT_IMAGE;
  if (INVALID_IMAGE_PATTERNS.some((pattern) => trimmed.includes(pattern))) {
    return DEFAULT_IMAGE;
  }
  if (RETIRED_UNSPLASH_IMAGE_IDS.some((imageId) => trimmed.includes(imageId))) {
    return DEFAULT_IMAGE;
  }
  if (trimmed.includes("images.unsplash.com")) return trimmed.split("?")[0];
  if (trimmed.includes("api.kraviona.com/avatar")) return DEFAULT_AUTHOR_AVATAR;
  if (
    trimmed.startsWith("http://api.kraviona.com") ||
    trimmed.startsWith("http://www.kraviona.com") ||
    trimmed.startsWith("http://kraviona.com")
  ) {
    return trimmed.replace(/^http:\/\//i, "https://");
  }
  return trimmed;
}

export function getAuthorAvatar(url) {
  if (!url || typeof url !== "string" || url.includes("api.kraviona.com/avatar")) {
    return DEFAULT_AUTHOR_AVATAR;
  }
  return cleanImageUrl(url);
}
