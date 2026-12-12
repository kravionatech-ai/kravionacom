export const PUBLIC_CONTACT_EMAIL = "contact@kraviona.com";

const LEGACY_PUBLIC_EMAILS = /(?:hello@kraviona\.com|kravionatech@gmail\.com|legal@kraviona\.com|privacy@kraviona\.com)/gi;
const DUPLICATE_CONTACT_EMAILS = /contact@kraviona\.com\s*(?:\/|\||,|&)\s*contact@kraviona\.com/gi;

export function normalizePublicContact(value) {
  if (typeof value === "string") {
    return value
      .replace(LEGACY_PUBLIC_EMAILS, PUBLIC_CONTACT_EMAIL)
      .replace(DUPLICATE_CONTACT_EMAILS, PUBLIC_CONTACT_EMAIL);
  }
  if (Array.isArray(value)) return value.map(normalizePublicContact);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, normalizePublicContact(item)]),
    );
  }
  return value;
}
