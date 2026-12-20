import webPush from "web-push";

import config from "../config/config.js";
import { PostModel } from "../models/blog/post.model.js";
import { BlogPushSubscription } from "../models/notifications/blog-push-subscription.model.js";

let hasVapidConfiguration = Boolean(
  config.WEB_PUSH_VAPID_PUBLIC_KEY && config.WEB_PUSH_VAPID_PRIVATE_KEY,
);

if (hasVapidConfiguration) {
  try {
    webPush.setVapidDetails(
      config.WEB_PUSH_VAPID_SUBJECT,
      config.WEB_PUSH_VAPID_PUBLIC_KEY,
      config.WEB_PUSH_VAPID_PRIVATE_KEY,
    );
  } catch (error) {
    hasVapidConfiguration = false;
    console.error("[blog-push] Invalid VAPID configuration:", error.message);
  }
}

const plainText = (value = "") =>
  String(value)
    .replace(/<[^>]*>?/gm, " ")
    .replace(/\s+/g, " ")
    .trim();

const absoluteImageUrl = (value) => {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `https://www.kraviona.com/${String(value).replace(/^\/+/, "")}`;
};

const resolvePostPath = (post = {}) => {
  if (!post?.slug) return "/blog";
  const categorySlug = String(post.category?.slug || "").trim();
  if (categorySlug) return `/${categorySlug}/${post.slug}`;
  return post.contentType === "news" ? `/news/${post.slug}` : `/blog/${post.slug}`;
};

const buildPayload = (post) => ({
  title: `New on Kraviona: ${plainText(post.title).slice(0, 80)}`,
  body:
    plainText(post.excerpt || post.content).slice(0, 180) ||
    "A new Kraviona article is ready to read.",
  icon: "/icon-192.png",
  badge: "/favicon-32x32.png",
  image: absoluteImageUrl(post.featuredImage?.url),
  tag: `kraviona-blog-${post._id || Date.now()}`,
  renotify: false,
  data: {
    topic: "blog",
    // Keep navigation on the origin that owns the service worker.
    url: resolvePostPath(post),
  },
});

const SEND_CONCURRENCY = 20;

const markFailure = async (subscription, permanent) => {
  if (permanent) {
    await BlogPushSubscription.deleteOne({ _id: subscription._id });
    return;
  }

  const failureCount = Number(subscription.failureCount || 0) + 1;
  await BlogPushSubscription.updateOne(
    { _id: subscription._id },
    {
      $set: { isActive: failureCount < 4 },
      $inc: { failureCount: 1 },
    },
  );
};

const deliverToSubscriptions = async (payloadString) => {
  const subscriptions = await BlogPushSubscription.find({
    topic: "blog",
    isActive: true,
    $or: [{ expirationTime: null }, { expirationTime: { $gt: new Date() } }],
  })
    .select("+endpoint +keys.p256dh +keys.auth failureCount")
    .limit(5000);

  let sent = 0;
  let failed = 0;

  for (let offset = 0; offset < subscriptions.length; offset += SEND_CONCURRENCY) {
    const batch = subscriptions.slice(offset, offset + SEND_CONCURRENCY);

    await Promise.allSettled(
      batch.map(async (subscription) => {
        try {
          await webPush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.keys.p256dh,
                auth: subscription.keys.auth,
              },
            },
            payloadString,
            { TTL: 86400, urgency: "normal", timeout: 8000 },
          );
          sent += 1;
        } catch (error) {
          failed += 1;
          const permanent = [404, 410].includes(error?.statusCode);
          await markFailure(subscription, permanent).catch(() => null);
          return;
        }

        // A bookkeeping failure must not mark a successfully delivered push
        // as failed or disable a healthy browser subscription.
        await BlogPushSubscription.updateOne(
          { _id: subscription._id },
          {
            $set: {
              failureCount: 0,
              isActive: true,
              lastNotifiedAt: new Date(),
            },
          },
        ).catch(() => null);
      }),
    );
  }

  return { sent, failed, totalSubscribers: subscriptions.length, skipped: false };
};

export const getBlogPushPublicKey = () =>
  hasVapidConfiguration ? config.WEB_PUSH_VAPID_PUBLIC_KEY : null;

export async function getBlogPushStats() {
  const [activeSubscribers, totalSubscriptions, recentNotifiedPosts] = await Promise.all([
    BlogPushSubscription.countDocuments({
      topic: "blog",
      isActive: true,
      $or: [{ expirationTime: null }, { expirationTime: { $gt: new Date() } }],
    }),
    BlogPushSubscription.countDocuments({ topic: "blog" }),
    PostModel.find({ pushNotificationSentAt: { $ne: null } })
      .select("title slug category.slug pushNotificationSentAt")
      .sort({ pushNotificationSentAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return {
    vapidConfigured: hasVapidConfiguration,
    activeSubscribers,
    totalSubscriptions,
    inactiveSubscriptions: Math.max(0, totalSubscriptions - activeSubscribers),
    recentNotifiedPosts,
  };
}

export async function notifyBlogSubscribers(post, { force = false } = {}) {
  if (!hasVapidConfiguration || !post?.slug) {
    return { sent: 0, failed: 0, totalSubscribers: 0, skipped: true, reason: "not-configured" };
  }

  let claimedPost = null;
  if (force) {
    claimedPost = await PostModel.findOneAndUpdate(
      { _id: post._id, status: "published" },
      { $set: { pushNotificationSentAt: new Date() } },
      { new: true },
    );
  } else {
    // Atomically claim the article so parallel requests cannot send twice.
    claimedPost = await PostModel.findOneAndUpdate(
      {
        _id: post._id,
        status: "published",
        pushNotificationSentAt: null,
      },
      { $set: { pushNotificationSentAt: new Date() } },
      { new: true },
    );
  }

  if (!claimedPost) {
    return { sent: 0, failed: 0, totalSubscribers: 0, skipped: true, reason: "already-notified" };
  }

  const payload = JSON.stringify(buildPayload(claimedPost));
  return await deliverToSubscriptions(payload);
}

export async function sendTestBlogPush({
  title = "Kraviona Blog Push Test",
  body = "Web push notifications are live on Kraviona! New articles will arrive here.",
  url = "/blog",
} = {}) {
  if (!hasVapidConfiguration) {
    return { sent: 0, failed: 0, totalSubscribers: 0, skipped: true, reason: "not-configured" };
  }

  const payload = JSON.stringify({
    title: plainText(title).slice(0, 80) || "Kraviona Blog Push Test",
    body: plainText(body).slice(0, 180),
    icon: "/icon-192.png",
    badge: "/favicon-32x32.png",
    tag: `kraviona-blog-test-${Date.now()}`,
    renotify: true,
    data: {
      topic: "blog",
      url: String(url || "/blog").startsWith("/") ? url : "/blog",
    },
  });

  return await deliverToSubscriptions(payload);
}
