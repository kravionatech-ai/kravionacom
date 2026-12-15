import { KravionaBlogApiClient } from "./api-client.js";

const normalizeEmailList = (value) => {
  if (!value) return undefined;
  if (Array.isArray(value)) {
    const cleaned = value.map((v) => String(v || "").trim()).filter(Boolean);
    return cleaned.length ? cleaned : undefined;
  }
  const single = String(value || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  return single.length ? single : undefined;
};

const appendQueryParams = (params, entries = {}) => {
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value).trim());
    }
  }
};

export class KravionaEmailApiClient extends KravionaBlogApiClient {
  async getEmailStats() {
    const res = await this.rawRequest("/emails/stats", { method: "GET", auth: true });
    return res?.data || res;
  }

  async getEmailConfig() {
    const res = await this.rawRequest("/emails/config", { method: "GET", auth: true });
    return res?.data || res;
  }

  async listMessages({
    tab = "all",
    direction,
    status,
    source,
    search,
    dateFrom,
    dateTo,
    page = 1,
    limit = 20,
  } = {}) {
    const safePage = Math.max(1, Number.parseInt(String(page || "1"), 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number.parseInt(String(limit || "20"), 10) || 20));
    const normalizedTab = String(tab || "all").trim().toLowerCase();

    let path = "/emails/messages";
    if (normalizedTab === "sent") path = "/emails/messages/sent";
    else if (normalizedTab === "received" || normalizedTab === "inbox") {
      path = "/emails/messages/received";
    } else if (normalizedTab === "failed") path = "/emails/messages/failed";
    else if (normalizedTab === "drafts") path = "/emails/messages/drafts";

    const params = new URLSearchParams();
    appendQueryParams(params, {
      page: safePage,
      limit: safeLimit,
      direction,
      status,
      source,
      search,
      dateFrom,
      dateTo,
    });

    const res = await this.rawRequest(`${path}?${params.toString()}`, {
      method: "GET",
      auth: true,
    });
    return {
      messages: Array.isArray(res?.data) ? res.data : [],
      pagination: res?.pagination || { total: 0, page: safePage, limit: safeLimit, totalPages: 1 },
    };
  }

  async getMessage(id) {
    const cleanId = String(id || "").trim();
    if (!cleanId) throw new Error("Email message id or messageId is required.");
    const res = await this.rawRequest(`/emails/messages/${encodeURIComponent(cleanId)}`, {
      method: "GET",
      auth: true,
    });
    return res?.data || res;
  }

  async listConversations({
    status = "all",
    source,
    search,
    dateFrom,
    dateTo,
    page = 1,
    limit = 20,
  } = {}) {
    const safePage = Math.max(1, Number.parseInt(String(page || "1"), 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number.parseInt(String(limit || "20"), 10) || 20));
    const params = new URLSearchParams();
    appendQueryParams(params, {
      page: safePage,
      limit: safeLimit,
      status,
      source,
      search,
      dateFrom,
      dateTo,
    });

    const res = await this.rawRequest(`/emails/conversations?${params.toString()}`, {
      method: "GET",
      auth: true,
    });
    return {
      conversations: Array.isArray(res?.data) ? res.data : [],
      unreadTotal: Number(res?.unreadTotal || 0),
      pagination: res?.pagination || { total: 0, page: safePage, limit: safeLimit, totalPages: 1 },
    };
  }

  async getConversation(id) {
    const cleanId = String(id || "").trim();
    if (!cleanId) throw new Error("Conversation id or conversationId is required.");
    const res = await this.rawRequest(`/emails/conversations/${encodeURIComponent(cleanId)}`, {
      method: "GET",
      auth: true,
    });
    return res?.data || res;
  }

  async updateConversation(id, updates = {}) {
    const cleanId = String(id || "").trim();
    if (!cleanId) throw new Error("Conversation id or conversationId is required.");
    const res = await this.rawRequest(`/emails/conversations/${encodeURIComponent(cleanId)}`, {
      method: "PATCH",
      auth: true,
      body: updates,
    });
    return res?.data || res;
  }

  async replyToConversation(id, { replyText, replyHtml, cc, bcc } = {}) {
    const cleanId = String(id || "").trim();
    if (!cleanId) throw new Error("Conversation id or conversationId is required.");
    if (!replyText && !replyHtml) {
      throw new Error("Provide replyText or replyHtml when replying to a conversation.");
    }
    const res = await this.rawRequest(
      `/emails/conversations/${encodeURIComponent(cleanId)}/reply`,
      {
        method: "POST",
        auth: true,
        body: {
          replyText: replyText || "",
          replyHtml: replyHtml || "",
          ...(normalizeEmailList(cc) ? { cc: normalizeEmailList(cc) } : {}),
          ...(normalizeEmailList(bcc) ? { bcc: normalizeEmailList(bcc) } : {}),
        },
      },
    );
    return res?.data || res;
  }

  async composeEmail({ draftId, to, cc, bcc, recipientName, subject, bodyText, bodyHtml } = {}) {
    const toList = normalizeEmailList(to);
    if (!draftId && (!toList || !toList.length)) {
      throw new Error("At least one recipient email ('to') is required.");
    }
    if (!subject && !draftId) {
      throw new Error("Email 'subject' is required.");
    }
    if (!bodyText && !bodyHtml && !draftId) {
      throw new Error("Provide 'bodyText' or 'bodyHtml' for the email body.");
    }

    const res = await this.rawRequest("/emails/compose", {
      method: "POST",
      auth: true,
      body: {
        ...(draftId ? { draftId } : {}),
        ...(toList ? { to: toList } : {}),
        ...(normalizeEmailList(cc) ? { cc: normalizeEmailList(cc) } : {}),
        ...(normalizeEmailList(bcc) ? { bcc: normalizeEmailList(bcc) } : {}),
        ...(recipientName ? { recipientName: String(recipientName).trim() } : {}),
        ...(subject ? { subject: String(subject).trim() } : {}),
        ...(bodyText ? { bodyText: String(bodyText) } : {}),
        ...(bodyHtml ? { bodyHtml: String(bodyHtml) } : {}),
      },
    });
    return res?.data || res;
  }

  async saveDraft({ draftId, to, cc, bcc, recipientName, subject, bodyText, bodyHtml } = {}) {
    const endpoint = draftId
      ? `/emails/drafts/${encodeURIComponent(String(draftId).trim())}`
      : "/emails/drafts";
    const method = draftId ? "PATCH" : "POST";

    const res = await this.rawRequest(endpoint, {
      method,
      auth: true,
      body: {
        ...(normalizeEmailList(to) ? { to: normalizeEmailList(to) } : {}),
        ...(normalizeEmailList(cc) ? { cc: normalizeEmailList(cc) } : {}),
        ...(normalizeEmailList(bcc) ? { bcc: normalizeEmailList(bcc) } : {}),
        ...(recipientName !== undefined ? { recipientName: String(recipientName || "").trim() } : {}),
        ...(subject !== undefined ? { subject: String(subject || "").trim() } : {}),
        ...(bodyText !== undefined ? { bodyText: String(bodyText || "") } : {}),
        ...(bodyHtml !== undefined ? { bodyHtml: String(bodyHtml || "") } : {}),
      },
    });
    return res?.data || res;
  }

  async sendDraft(draftId, overrides = {}) {
    const cleanId = String(draftId || "").trim();
    if (!cleanId) throw new Error("draftId is required.");
    const body = {};
    if (overrides.to) body.to = normalizeEmailList(overrides.to);
    if (overrides.cc) body.cc = normalizeEmailList(overrides.cc);
    if (overrides.bcc) body.bcc = normalizeEmailList(overrides.bcc);
    if (overrides.recipientName) body.recipientName = String(overrides.recipientName).trim();
    if (overrides.subject) body.subject = String(overrides.subject).trim();
    if (overrides.bodyText) body.bodyText = String(overrides.bodyText);
    if (overrides.bodyHtml) body.bodyHtml = String(overrides.bodyHtml);

    const res = await this.rawRequest(`/emails/drafts/${encodeURIComponent(cleanId)}/send`, {
      method: "POST",
      auth: true,
      body,
    });
    return res?.data || res;
  }

  async retryEmail(id) {
    const cleanId = String(id || "").trim();
    if (!cleanId) throw new Error("Email id is required to retry.");
    const res = await this.rawRequest(`/emails/messages/${encodeURIComponent(cleanId)}/retry`, {
      method: "POST",
      auth: true,
    });
    return res?.data || res;
  }

  async syncResend() {
    const res = await this.rawRequest("/emails/sync", { method: "POST", auth: true });
    return res?.data || res;
  }
}
