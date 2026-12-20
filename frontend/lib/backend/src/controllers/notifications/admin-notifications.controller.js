import { CommentModel } from "../../models/blog/comment.js";
import { EmailConversation } from "../../models/emails/index.js";
import Lead from "../../models/leads/lead.model.js";
import { MessageModel } from "../../models/messages/message.model.js";
import { BlogPushSubscription } from "../../models/notifications/blog-push-subscription.model.js";

const ADMIN_NOTIFICATION_ROLES = new Set(["editor", "admin", "super_admin"]);

export const getAdminNotifications = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const role = String(user.role || "").toLowerCase();
    if (!ADMIN_NOTIFICATION_ROLES.has(role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const isSuperAdmin = role === "admin";

    const [
      pendingCommentsCount,
      pendingComments,
      pushSubscribersCount,
    ] = await Promise.all([
      CommentModel.countDocuments({ status: "pending" }),
      CommentModel.find({ status: "pending" })
        .select("authorName postSlug comment createdAt")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      BlogPushSubscription.countDocuments({ topic: "blog", isActive: true }),
    ]);

    let unreadMessagesCount = 0;
    let unreadEmailsCount = 0;
    let newLeadsCount = 0;
    let unreadMessages = [];
    let unreadEmails = [];
    let newLeads = [];

    if (isSuperAdmin) {
      [
        unreadMessagesCount,
        unreadMessages,
        unreadEmailsCount,
        unreadEmails,
        newLeadsCount,
        newLeads,
      ] = await Promise.all([
        MessageModel.countDocuments({ status: "unread" }),
        MessageModel.find({ status: "unread" })
          .select("firstName lastName email subject message createdAt")
          .sort({ createdAt: -1 })
          .limit(6)
          .lean(),
        EmailConversation.countDocuments({
          status: "unread",
          isArchived: { $ne: true },
        }),
        EmailConversation.find({
          status: "unread",
          isArchived: { $ne: true },
        })
          .select("conversationId customer subject latestMessageSnippet lastMessageAt")
          .sort({ lastMessageAt: -1 })
          .limit(6)
          .lean(),
        Lead.countDocuments({ status: "New", isArchived: { $ne: true } }),
        Lead.find({ status: "New", isArchived: { $ne: true } })
          .select("name email company service createdAt")
          .sort({ createdAt: -1 })
          .limit(6)
          .lean(),
      ]);
    }

    const items = [
      ...unreadEmails.map((conv) => ({
        id: String(conv._id),
        type: "email",
        title: conv.subject || "New inbound email",
        subtitle: `${conv.customer?.name || conv.customer?.email || "Visitor"} — ${conv.latestMessageSnippet || "Unread email thread"}`,
        href: "/admin/messages",
        createdAt: conv.lastMessageAt || new Date().toISOString(),
        markReadSupported: true,
      })),
      ...unreadMessages.map((msg) => ({
        id: String(msg._id),
        type: "message",
        title: msg.subject || "Contact form inquiry",
        subtitle: `${[msg.firstName, msg.lastName].filter(Boolean).join(" ") || msg.email} — ${String(msg.message || "").slice(0, 90)}`,
        href: "/admin/messages",
        createdAt: msg.createdAt,
        markReadSupported: true,
      })),
      ...newLeads.map((lead) => ({
        id: String(lead._id),
        type: "lead",
        title: `New Lead: ${lead.name || lead.email || "Prospect"}`,
        subtitle: [lead.company, lead.service].filter(Boolean).join(" · ") || lead.email || "Sales pipeline lead",
        href: "/admin/leads",
        createdAt: lead.createdAt,
        markReadSupported: false,
      })),
      ...pendingComments.map((comment) => ({
        id: String(comment._id),
        type: "comment",
        title: `Pending Comment by ${comment.authorName || "Reader"}`,
        subtitle: `${comment.postSlug}: ${String(comment.comment || "").slice(0, 90)}`,
        href: "/admin/comments",
        createdAt: comment.createdAt,
        markReadSupported: false,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 15);

    const totalUnread =
      unreadMessagesCount + unreadEmailsCount + newLeadsCount + pendingCommentsCount;

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          totalUnread,
          unreadMessages: unreadMessagesCount,
          unreadEmails: unreadEmailsCount,
          newLeads: newLeadsCount,
          pendingComments: pendingCommentsCount,
          pushSubscribers: pushSubscribersCount,
        },
        items,
      },
    });
  } catch (error) {
    console.error("[ADMIN_NOTIFICATIONS_GET_ERROR]", error);
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to load admin notifications",
    });
  }
};

export const markAdminNotificationsRead = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    const role = String(user.role || "").toLowerCase();
    if (role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only super_admin can mark inbox items as read.",
      });
    }

    const { action = "single", type, id } = req.body || {};

    if (action === "mark_all") {
      const [msgRes, emailRes] = await Promise.all([
        MessageModel.updateMany({ status: "unread" }, { $set: { status: "read" } }),
        EmailConversation.updateMany(
          { status: "unread", isArchived: { $ne: true } },
          { $set: { status: "read" } },
        ),
      ]);

      return res.status(200).json({
        success: true,
        message: "All unread messages and email threads marked as read.",
        updated: {
          messages: msgRes.modifiedCount || 0,
          emails: emailRes.modifiedCount || 0,
        },
      });
    }

    if (!type || !id) {
      return res.status(400).json({
        success: false,
        message: "Provide action='mark_all' or { type, id }.",
      });
    }

    if (type === "message") {
      await MessageModel.findByIdAndUpdate(id, { $set: { status: "read" } });
    } else if (type === "email") {
      await EmailConversation.findByIdAndUpdate(id, { $set: { status: "read" } });
    } else {
      return res.status(400).json({
        success: false,
        message: "Unsupported notification type for mark-read.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to update notification state",
    });
  }
};
