import { Resend } from "resend";
import config from "../../config/config.js";
import { PUBLIC_CONTACT_EMAIL } from "../../constants/publicContact.js";

let resendInstance = null;
let cachedApiKey = null;

export const parseEmailIdentity = (rawIdentity = "") => {
  const raw = String(rawIdentity || "").trim();
  if (!raw) {
    return { name: "", email: "" };
  }

  const angleMatch = raw.match(/^(.*?)<([^>]+)>$/);
  if (angleMatch) {
    return {
      name: angleMatch[1].trim().replace(/^["']|["']$/g, ""),
      email: angleMatch[2].trim().toLowerCase(),
    };
  }

  return {
    name: "",
    email: raw.toLowerCase(),
  };
};

export const getResendClient = () => {
  const apiKey = String(config.RESEND_API_KEY || "").trim();
  if (!apiKey || apiKey === "re_xxxxxxxxxxxxxxxxxxxx") {
    return null;
  }

  if (!resendInstance || cachedApiKey !== apiKey) {
    resendInstance = new Resend(apiKey);
    cachedApiKey = apiKey;
  }

  return resendInstance;
};

export const isResendReady = () => {
  const apiKey = String(config.RESEND_API_KEY || "").trim();
  return Boolean(apiKey && apiKey !== "re_xxxxxxxxxxxxxxxxxxxx");
};

export const isWebhookSecretConfigured = () => {
  const secret = String(config.RESEND_WEBHOOK_SECRET || "").trim();
  return Boolean(secret && secret !== "whsec_xxxxxxxxxxxxxxxxxxxx");
};

export const getSenderIdentity = () => {
  return (
    config.RESEND_FROM_EMAIL ||
    process.env.RESEND_FROM_EMAIL ||
    "Kraviona Support <support@kraviona.com>"
  );
};

export const getSenderEmail = () => {
  const parsed = parseEmailIdentity(getSenderIdentity());
  return parsed.email || "support@kraviona.com";
};

export const getSenderName = () => {
  const parsed = parseEmailIdentity(getSenderIdentity());
  return parsed.name || "Kraviona Support";
};

export const getAdminNotificationEmail = () => {
  return (
    config.ADMIN_NOTIFICATION_EMAIL ||
    process.env.ADMIN_NOTIFICATION_EMAIL ||
    PUBLIC_CONTACT_EMAIL
  )
    .trim()
    .toLowerCase();
};

export const getInboundEmailDomain = () => {
  return (
    config.INBOUND_EMAIL_DOMAIN ||
    process.env.INBOUND_EMAIL_DOMAIN ||
    "kraviona.com"
  ).trim();
};
