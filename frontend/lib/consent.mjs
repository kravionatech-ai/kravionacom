export const STORAGE_KEY = "kraviona_cookie_consent_v1";

export function googleConsent(preferences = {}) {
  const state = value => value === true ? "granted" : "denied";
  return {
    analytics_storage: state(preferences.analytics),
    functionality_storage: state(preferences.functional),
    ad_storage: state(preferences.advertising),
    ad_user_data: state(preferences.advertising),
    ad_personalization: state(preferences.advertising),
    security_storage: "granted",
  };
}
