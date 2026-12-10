export function trackGAEvent(eventName, params = {}) {
  if (typeof window === "undefined" || !eventName) return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: eventName,
    ...params,
  });

  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  }
}

export function trackGenerateLead(params = {}) {
  trackGAEvent("generate_lead", {
    currency: "INR",
    ...params,
  });
}
