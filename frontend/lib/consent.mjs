export const STORAGE_KEY = "kraviona_cookie_consent_v1";

export const EEA_UK_CH_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR",
  "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO",
  "GB", "CH",
];

export function hasExplicitConsent(preferences = {}) {
  return (
    typeof preferences?.analytics === "boolean" ||
    typeof preferences?.functional === "boolean" ||
    typeof preferences?.advertising === "boolean"
  );
}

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

/**
 * Region-aware Consent Mode defaults (Option B):
 * - If user explicitly saved preferences, enforce their choice everywhere.
 * - Otherwise default-deny in EEA/UK/CH and default-grant first-party analytics in India/Rest of World
 *   while keeping advertising storage denied until opt-in.
 */
export function defaultGoogleConsentRules(preferences = {}) {
  if (hasExplicitConsent(preferences)) {
    return [{ consent: googleConsent(preferences) }];
  }

  return [
    {
      region: EEA_UK_CH_REGIONS,
      consent: {
        analytics_storage: "denied",
        functionality_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        security_storage: "granted",
        wait_for_update: 500,
      },
    },
    {
      consent: {
        analytics_storage: "granted",
        functionality_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        security_storage: "granted",
        wait_for_update: 500,
      },
    },
  ];
}
