import config from "../config/config.js";
import { invalidateSearchIndex } from "../services/search/search.service.js";

/**
 * Dispatches an on-demand cache revalidation call to the Next.js frontend.
 * This purges the server-side Data Cache and Full Route Cache instantly
 * so the client website reflects database mutations immediately.
 *
 * @param {Object} options
 * @param {string[]} [options.paths] - Specific route paths to purge (e.g. ['/services/ai-automation', '/services'])
 * @param {string[]} [options.tags] - Cache tags to invalidate (e.g. ['services', 'service-ai-automation'])
 * @returns {Promise<{ success: boolean, data?: any, error?: string }>}
 */
export async function revalidateFrontend({
  paths = [],
  tags = [],
  revalidateSitemap = false,
  revalidateLayout = false,
}) {
  invalidateSearchIndex();
  if (!paths.length && !tags.length && !revalidateSitemap && !revalidateLayout) {
    return { success: true, message: "No paths or tags provided for revalidation." };
  }

  const targetUrl = config.FRONTEND_REVALIDATE_URL || "http://127.0.0.1:" + (process.env.PORT || "3000") + "/api/revalidate";
  const secret = config.REVALIDATION_SECRET;
  if (!secret) return { success: false, error: "REVALIDATION_SECRET is not configured" };

  try {
    const payload = {
      secret,
      paths: Array.isArray(paths) ? paths : [paths],
      tags: Array.isArray(tags) ? tags : [tags],
      revalidateSitemap: Boolean(revalidateSitemap),
      revalidateLayout: Boolean(revalidateLayout),
    };

    const response = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-revalidate-secret": secret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });



    if (!response.ok) {
      const errText = await response.text();
      console.warn(`[REVALIDATE_FRONTEND_WARN] Status ${response.status} from ${targetUrl}: ${errText}`);
      return { success: false, error: `Frontend responded with status ${response.status}` };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    // Non-blocking: log warning so database operation still succeeds
    console.warn(`[REVALIDATE_FRONTEND_NETWORK_WARN] Unable to reach ${targetUrl}: ${error?.message}`);
    return { success: false, error: error?.message };
  }
}
