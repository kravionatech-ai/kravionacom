"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, Check, Loader2 } from "lucide-react";

import { API_URL } from "@/utils/api";

const REQUEST_TIMEOUT_MS = 8000;

const toApplicationServerKey = (base64) => {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const value = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(value);
  return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
};

const applicationServerKeysMatch = (subscription, expectedKey) => {
  const currentKey = subscription?.options?.applicationServerKey;
  if (!currentKey) return true;

  const currentBytes = new Uint8Array(currentKey);
  return (
    currentBytes.length === expectedKey.length &&
    currentBytes.every((value, index) => value === expectedKey[index])
  );
};

const requestJson = async (url, options = {}) => {
  const controller = new AbortController();
  const timeout = window.setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  );

  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const result = await response.json().catch(() => ({}));
    return { response, result };
  } finally {
    window.clearTimeout(timeout);
  }
};

const saveSubscription = async (current) => {
  const { response, result } = await requestJson(
    `${API_URL}/push/blog/subscribe`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        subscription: current.toJSON(),
        language: navigator.language || "en-IN",
      }),
    },
  );

  if (!response.ok || result?.success === false) {
    throw new Error(result?.message || "Unable to enable blog alerts.");
  }
};

export default function BlogPushSubscribe() {
  const [supported, setSupported] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [publicKey, setPublicKey] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const getRegistration = useCallback(async () => {
    await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
    });
    return navigator.serviceWorker.ready;
  }, []);

  useEffect(() => {
    const canUsePush =
      window.isSecureContext &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;

    if (!canUsePush) return undefined;

    let active = true;
    const initialize = async () => {
      try {
        // Do not ask for notification permission when the backend is not
        // configured. Production returns 503 here until VAPID keys exist.
        const { response, result } = await requestJson(
          `${API_URL}/push/blog/public-key`,
          { headers: { Accept: "application/json" } },
        );
        const nextPublicKey = result?.data?.publicKey;
        if (!response.ok || !nextPublicKey) return;

        const expectedKey = toApplicationServerKey(nextPublicKey);
        const registration = await getRegistration();
        let current = await registration.pushManager.getSubscription();

        // A subscription created with an old VAPID key can never receive a
        // push signed by the current private key. Remove it so the next user
        // action creates a healthy subscription.
        if (current && !applicationServerKeysMatch(current, expectedKey)) {
          const oldEndpoint = current.endpoint;
          await current.unsubscribe();
          current = null;
          void requestJson(`${API_URL}/push/blog/unsubscribe`, {
            method: "DELETE",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ endpoint: oldEndpoint }),
          }).catch(() => null);
        }

        if (!active) return;
        setPublicKey(nextPublicKey);
        setSubscription(current);
        setSupported(true);

        // Restore the backend record after a database restore or deployment
        // without forcing the visitor to opt in a second time.
        if (current) {
          void saveSubscription(current).catch(() => {
            if (active) {
              setStatus("Alerts are on in this browser, but sync is pending.");
            }
          });
        }
      } catch (error) {
        if (active && error?.name !== "AbortError") {
          setStatus("Notifications are temporarily unavailable.");
        }
      }
    };

    void initialize();

    return () => {
      active = false;
    };
  }, [getRegistration]);

  const subscribe = async () => {
    try {
      setBusy(true);
      setStatus("");

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(
          permission === "denied"
            ? "Notifications are blocked in browser settings."
            : "Permission was not granted.",
        );
        return;
      }

      if (!publicKey) throw new Error("Blog alerts are not configured.");

      const registration = await getRegistration();
      let current = await registration.pushManager.getSubscription();
      let createdHere = false;

      if (!current) {
        current = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: toApplicationServerKey(publicKey),
        });
        createdHere = true;
      }

      try {
        await saveSubscription(current);
      } catch (error) {
        // Do not destroy a previously healthy browser subscription because of
        // a temporary API failure. Only roll back a subscription made now.
        if (createdHere) await current.unsubscribe().catch(() => null);
        throw error;
      }

      setSubscription(current);
    } catch (error) {
      setStatus(error.message || "Unable to enable blog alerts.");
    } finally {
      setBusy(false);
    }
  };

  const unsubscribe = async () => {
    if (!subscription) return;

    try {
      setBusy(true);
      setStatus("");
      const endpoint = subscription.endpoint;

      await subscription.unsubscribe();
      setSubscription(null);
      setStatus("");

      // Local unsubscribe is authoritative for the visitor. Server cleanup is
      // best-effort; an unreachable stale endpoint is also removed on 404/410.
      void requestJson(`${API_URL}/push/blog/unsubscribe`, {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ endpoint }),
      }).catch(() => null);
    } catch (error) {
      setStatus(error.message || "Unable to disable blog alerts.");
    } finally {
      setBusy(false);
    }
  };

  if (!supported) return null;

  return (
    <aside aria-label="Blog notifications" className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-primary/15 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-tint text-primary">
            {subscription ? <Check className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
          </span>
          <div role="status" aria-atomic="true">
            <h2 className="text-base font-bold leading-6 text-dark">
              Blog alerts are {subscription ? "on" : "off"}
            </h2>
            <p className="mt-1 text-sm leading-5 text-brand-muted">
              {status || (subscription
                ? "You’ll get a browser notification when a new article is published."
                : "Get notified in this browser when we publish a new article.")}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={subscription ? unsubscribe : subscribe}
          disabled={busy}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-70"
        >
          {busy ? (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : subscription ? (
            <BellOff aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Bell aria-hidden="true" className="h-4 w-4" />
          )}
          {busy ? "Please wait…" : subscription ? "Turn off blog alerts" : "Enable blog alerts"}
        </button>
      </div>
    </aside>
  );
}
