import {
  BlogPushSubscription,
  hashPushEndpoint,
} from "../../models/notifications/blog-push-subscription.model.js";
import { PostModel } from "../../models/blog/post.model.js";
import {
  getBlogPushPublicKey,
  getBlogPushStats,
  notifyBlogSubscribers,
  sendTestBlogPush,
} from "../../services/blog-push.service.js";

const ALLOWED_PUSH_HOSTS = new Set([
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
]);

const ALLOWED_PUSH_HOST_SUFFIXES = [
  ".push.apple.com",
  // Microsoft Edge can return WNS endpoints such as
  // https://wns2-by3p.notify.windows.com/...
  ".notify.windows.com",
];

const isAllowedPushEndpoint = (endpoint) => {
  try {
    const url = new URL(endpoint);
    return (
      url.protocol === "https:" &&
      (ALLOWED_PUSH_HOSTS.has(url.hostname) ||
        ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) =>
          url.hostname.endsWith(suffix),
        ))
    );
  } catch {
    return false;
  }
};

const getSubscriptionPayload = (body = {}) => body.subscription || body;

export const getPublicKey = async (_req, res) => {
  try {
    const publicKey = getBlogPushPublicKey();
    if (!publicKey) {
      return res.status(503).json({
        success: false,
        message: "Blog notifications are not configured yet.",
      });
    }

    return res.status(200).json({ success: true, data: { publicKey } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Unable to retrieve public key." });
  }
};

export const subscribeToBlogPush = async (req, res) => {
  try {
    const subscription = getSubscriptionPayload(req.body);
    const endpoint = String(subscription?.endpoint || "").trim();
    const p256dh = String(subscription?.keys?.p256dh || "").trim();
    const auth = String(subscription?.keys?.auth || "").trim();

    if (
      !isAllowedPushEndpoint(endpoint) ||
      endpoint.length > 2048 ||
      !p256dh ||
      !auth ||
      p256dh.length > 512 ||
      auth.length > 256
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid browser push subscription is required.",
      });
    }

    const expirationValue =
      subscription.expirationTime == null
        ? Number.NaN
        : Number(subscription.expirationTime);
    const parsedExpirationTime = Number.isFinite(expirationValue)
      ? new Date(expirationValue)
      : null;
    const expirationTime =
      parsedExpirationTime && !Number.isNaN(parsedExpirationTime.getTime())
        ? parsedExpirationTime
        : null;
    const endpointHash = hashPushEndpoint(endpoint);

    await BlogPushSubscription.findOneAndUpdate(
      { endpointHash },
      {
        $set: {
          endpoint,
          keys: { p256dh, auth },
          topic: "blog",
          isActive: true,
          expirationTime,
          userAgent: String(req.get("user-agent") || "").slice(0, 500),
          language: String(req.body?.language || "en-IN").slice(0, 20),
          failureCount: 0,
        },
      },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );

    return res.status(201).json({
      success: true,
      message: "Blog notifications enabled.",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const unsubscribeFromBlogPush = async (req, res) => {
  try {
    const endpoint = String(
      req.body?.endpoint || req.body?.subscription?.endpoint || "",
    ).trim();

    if (!isAllowedPushEndpoint(endpoint)) {
      return res.status(400).json({
        success: false,
        message: "A valid push endpoint is required.",
      });
    }

    await BlogPushSubscription.deleteOne({
      endpointHash: hashPushEndpoint(endpoint),
    });

    return res.status(200).json({
      success: true,
      message: "Blog notifications disabled.",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getBlogPushAdminStats = async (req, res) => {
  try {
    const role = String(req.user?.role || "").toLowerCase();
    if (!["editor", "admin", "super_admin"].includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    const stats = await getBlogPushStats();
    return res.status(200).json({ success: true, data: stats });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const sendBlogPushTest = async (req, res) => {
  try {
    const role = String(req.user?.role || "").toLowerCase();
    if (!["admin", "super_admin"].includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Admin or super_admin role required to send test push notifications.",
      });
    }
    const { title, body, url } = req.body || {};
    const result = await sendTestBlogPush({ title, body, url });
    if (result.skipped) {
      return res.status(503).json({
        success: false,
        message: "Web Push VAPID keys are not configured on the backend.",
        data: result,
      });
    }
    return res.status(200).json({
      success: true,
      message: `Test notification processed (${result.sent} delivered, ${result.failed} failed out of ${result.totalSubscribers} subscribers).`,
      data: result,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const triggerBlogPostPush = async (req, res) => {
  try {
    const role = String(req.user?.role || "").toLowerCase();
    if (!["editor", "admin", "super_admin"].includes(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    const post = await PostModel.findById(req.params.id).lean();
    if (!post) {
      return res.status(404).json({ success: false, message: "Post not found" });
    }
    if (post.status !== "published") {
      return res.status(400).json({
        success: false,
        message: "Only published posts can trigger push notifications.",
      });
    }

    const force = Boolean(req.body?.force);
    const result = await notifyBlogSubscribers(post, { force });
    if (result.skipped && result.reason === "already-notified") {
      return res.status(200).json({
        success: true,
        message: "Subscribers were already notified for this article. Pass force: true to resend.",
        data: result,
      });
    }
    if (result.skipped) {
      return res.status(503).json({
        success: false,
        message: "Web Push VAPID keys are not configured on the backend.",
        data: result,
      });
    }
    return res.status(200).json({
      success: true,
      message: `Blog push sent (${result.sent} delivered, ${result.failed} failed out of ${result.totalSubscribers} subscribers).`,
      data: result,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
