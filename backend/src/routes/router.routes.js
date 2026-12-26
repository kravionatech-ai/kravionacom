import express from "express";
import { createAccount, forgotPassword, getMe, loginAccountWithPassword, logoutUser, refreshAccessToken, resetPassword, updateMyAccount, verifyResetToken } from "../controllers/auth/auth.controller.js";
import verifyToken, { verifyAccount } from "../middleware/verifyToken.js";
import { createCategory, deleteCategory, getAllCategories, getCategories, getCategoryByIdOrSlug, updateCategory } from "../controllers/categories/categories.controller.js";
import { createPost, deletePost, privatePosts, privateViewPost, publicPosts, singleViewPost, updatePost } from "../controllers/post/post.controller.js";
import { deleteMedia, getMyMedias, uploadMedia } from "../controllers/media/media.contollers.js";
import { mediaUploadMiddleware, uploadMiddleware } from "../middleware/upload.middleware.js";
import { createNewsLatter, deleteSubscriber, getAllSubscribers } from "../controllers/newslatter/newslatter.controller.js";
import { createMessage, deleteMessage, getAllMessages, getMessageById, updateMessage } from "../controllers/messages/message.controller.js";
import { createLead, deleteLead, getAllLeads, getLeadById, updateLead } from "../controllers/leads/lead.controller.js";
import { getDashboardAnalytics } from "../controllers/analytics/analytics.controller.js";
import { getAdvancedAnalytics } from "../controllers/analytics/advanced-analytics.controller.js";
import { createPostComment, getPostEngagement, recordPostView } from "../controllers/blog-engagement/blog-engagement.controller.js";
import { deleteComment, getAllComments, updateComment } from "../controllers/comments/comments.controller.js";
import { createTeamMember, deleteTeamMember, getAllTeamMembers, getPublicTeamMembers, updateTeamMember } from "../controllers/team/team.controller.js";
import { createUser, deleteUser, getAllUsers, updateUser } from "../controllers/users/users.controller.js";
import { mcpLogin } from "../controllers/mcp/mcp.auth.controller.js";
import { getPublicProjects, getPublicServices } from "../controllers/public-catalog/public-catalog.controller.js";
import { createProject, deleteProject, getProjects, getPublicProject, updateProject } from "../controllers/portfolio/portfolio.controller.js";
import { getLoginHistory } from "../controllers/login-history/login-history.controller.js";
import { createService, deleteService, getPublicServiceBySlug, getServices, seedServices, updateService } from "../controllers/services/services.controller.js";
import { createPage, deletePage, getAdminPageByIdOrSlug, getAdminPages, getAllPublicPages, getPublicPageBySlug, seedInitialPages, updatePage } from "../controllers/pages/pages.controller.js";
import {
  getBlogPushAdminStats,
  getPublicKey,
  sendBlogPushTest,
  subscribeToBlogPush,
  triggerBlogPostPush,
  unsubscribeFromBlogPush,
} from "../controllers/notifications/blog-push.controller.js";
import {
  getAdminNotifications,
  markAdminNotificationsRead,
} from "../controllers/notifications/admin-notifications.controller.js";
import { createCareer, deleteCareer, getAdminCareers, getPublicCareerBySlug, getPublicCareers, updateCareer } from "../controllers/careers/careers.controller.js";
import { getCodeInjection, getPublicSeoSettings, getSeoBundle, getSetting, syncSeoDefaults, updateSeoBundle, updateSetting } from "../controllers/settings/siteSettings.controller.js";
import { createRedirect, deleteRedirect, getPublicRedirects, getRedirects, updateRedirect } from "../controllers/settings/redirects.controller.js";
import { chatbotSecurityMiddleware } from "../middleware/chatbot.security.js";
import { chatWithAssistant, getChatbotHealth, getSuggestions, syncChatbotIndex, getAdminChatLogs, deleteAdminChatLog } from "../controllers/chatbot/chatbot.controller.js";
import { formRateLimiter } from "../middleware/rateLimiter.js";
import {
  getConversations,
  getConversationById,
  updateConversation,
  deleteConversation,
  postReply,
  composeEmail,
  saveDraft,
  sendDraft,
  retryEmail,
  deleteEmail,
  getEmails,
  getEmailById,
  getSentEmails,
  getReceivedEmails,
  getFailedEmails,
  getDraftEmails,
  getAttachmentDownloadUrl,
  getEmailStats,
  getResendConfig,
  syncResend,
  registerWebhook,
  testSendEmail,
  handleResendWebhook,
} from "../controllers/email/email.controller.js";
import {
  createEvent,
  deleteEvent,
  getAdminEventById,
  getAdminEvents,
  getPublicActiveEvent,
  recordEventClick,
  recordEventView,
  toggleEventStatus,
  updateEvent,
} from "../controllers/events/event.controller.js";
import { generateCaptcha } from "../utils/captcha.js";
import { requireCaptcha, requirePublicCaptcha } from "../middleware/captcha.middleware.js";
import searchRouter from "./search.routes.js";
import {
  getAdminSearchAnalytics,
  syncSearchIndexEndpoint,
} from "../controllers/search/search.controller.js";

const router = express.Router();



// ─── CAPTCHA Challenge Generator ───────────────────────────────────────────
router.get('/captcha', (_req, res) => {
  try {
    const captcha = generateCaptcha();
    return res.status(200).json({ success: true, data: captcha });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to generate CAPTCHA" });
  }
});

// Auth Routing
router.post('/create-account', createAccount);
router.post('/login', requireCaptcha, loginAccountWithPassword);
router.post('/forgot-password', formRateLimiter, requireCaptcha, forgotPassword);
router.get('/reset-password/verify', verifyResetToken);
router.post('/reset-password', formRateLimiter, resetPassword);
router.post('/auth/refresh', refreshAccessToken);
router.post('/refresh-token', refreshAccessToken);
router.get('/me', verifyAccount, getMe);
router.patch('/me', verifyAccount, updateMyAccount);
router.post('/auth/logout', verifyAccount, logoutUser);

// Analytics
router.get('/analytics/dashboard', verifyToken, getDashboardAnalytics);
router.get('/analytics/insights', verifyToken, getAdvancedAnalytics);

// Users & team
router.get('/users', verifyToken, getAllUsers);
router.post('/users', verifyToken, createUser);
router.patch('/users/:id', verifyToken, updateUser);
router.delete('/users/:id', verifyToken, deleteUser);
router.get('/login-history', verifyToken, getLoginHistory);

router.get('/team', verifyToken, getAllTeamMembers);
router.post('/team', verifyToken, createTeamMember);
router.patch('/team/:id', verifyToken, updateTeamMember);
router.delete('/team/:id', verifyToken, deleteTeamMember);
router.get('/public/team', getPublicTeamMembers);

// Public catalog used by the marketing site.
router.get('/services', getPublicServices);
router.get('/services/:slug', getPublicServiceBySlug);
router.get('/admin/services', verifyToken, getServices);
router.post('/admin/services', verifyToken, createService);
router.post('/admin/services/seed', verifyToken, seedServices);
router.patch('/admin/services/:id', verifyToken, updateService);
router.delete('/admin/services/:id', verifyToken, deleteService);

// Dynamic Website Pages CMS
router.get('/pages', getAllPublicPages);
router.get('/pages/:slug', getPublicPageBySlug);
router.get('/admin/pages', verifyToken, getAdminPages);
router.get('/admin/pages/:id', verifyToken, getAdminPageByIdOrSlug);
router.post('/admin/pages', verifyToken, createPage);
router.post('/admin/pages/seed', verifyToken, seedInitialPages);
router.put('/admin/pages/:id', verifyToken, updatePage);
router.patch('/admin/pages/:id', verifyToken, updatePage);
router.delete('/admin/pages/:id', verifyToken, deletePage);
router.get('/projects', getPublicProjects);
router.get('/projects/:slug', getPublicProject);
router.get('/admin/projects', verifyToken, getProjects);
router.post('/admin/projects', verifyToken, createProject);
router.patch('/admin/projects/:id', verifyToken, updateProject);
router.delete('/admin/projects/:id', verifyToken, deleteProject);

// Careers
router.get('/careers', getPublicCareers);
router.get('/careers/:slug', getPublicCareerBySlug);
router.get('/admin/careers', verifyToken, getAdminCareers);
router.post('/admin/careers', verifyToken, createCareer);
router.patch('/admin/careers/:id', verifyToken, updateCareer);
router.delete('/admin/careers/:id', verifyToken, deleteCareer);

// Comment moderation
router.get('/comments', verifyToken, getAllComments);
router.patch('/comments/:id', verifyToken, updateComment);
router.delete('/comments/:id', verifyToken, deleteComment);

// Category 
router.post('/create-category', verifyToken, createCategory);
router.get('/categories', getCategories);
router.get('/categories/all', verifyToken, getAllCategories);
router.get('/category/:id', getCategoryByIdOrSlug);
router.put('/category/:id', verifyToken, updateCategory);
router.delete('/category/:id', verifyToken, deleteCategory);

router.post("/mcp-login", mcpLogin);

// Post Routing
router.post('/create-post', verifyToken, uploadMiddleware, createPost);
router.get("/public/posts", publicPosts);
router.get("/private/posts", verifyToken, privatePosts);
router.delete('/post/:id', verifyToken, deletePost);
router.patch('/post/:id', verifyToken, uploadMiddleware, updatePost);
router.get('/post/:slug/engagement', getPostEngagement);
router.post('/post/:slug/views', recordPostView);
router.post('/post/:slug/comments', createPostComment);
router.get('/post/:slug', singleViewPost);

// Blog-only Web Push subscriptions.
router.get('/push/blog/public-key', getPublicKey);
router.post('/push/blog/subscribe', subscribeToBlogPush);
router.delete('/push/blog/unsubscribe', unsubscribeFromBlogPush);
router.get('/push/blog/stats', verifyToken, getBlogPushAdminStats);
router.post('/push/blog/test', verifyToken, sendBlogPushTest);
router.post('/push/blog/send/:id', verifyToken, triggerBlogPostPush);

// ─── Admin Live Notifications ───────────────────────────────────────────────
router.get('/notifications/admin', verifyToken, getAdminNotifications);
router.patch('/notifications/admin/read', verifyToken, markAdminNotificationsRead);

router.get('/private/post/:id', verifyToken, privateViewPost);

// Media Folder
router.post('/media/upload', verifyToken, mediaUploadMiddleware, uploadMedia);
router.get('/media/me', verifyToken, getMyMedias);
router.delete('/media/:id', verifyToken, deleteMedia);

// subscriber
router.post('/newslatter', createNewsLatter);
router.get('/newslatter', verifyToken, getAllSubscribers);
router.delete('/newslatter/:id', verifyToken, deleteSubscriber);

// messages (Protected by spam/rate limiter and CAPTCHA only when unauthenticated)
router.post('/messages', formRateLimiter, requirePublicCaptcha, createMessage);
router.post('/admin/messages', verifyToken, createMessage);
router.get('/messages', verifyToken, getAllMessages);
router.get('/messages/:id', verifyToken, getMessageById);
router.patch('/messages/:id', verifyToken, updateMessage);
router.delete('/messages/:id', verifyToken, deleteMessage);

// leads (Protected by spam/rate limiter and CAPTCHA only when unauthenticated)
router.post('/leads', formRateLimiter, requirePublicCaptcha, createLead);
router.post('/admin/leads', verifyToken, createLead);
router.get('/leads', verifyToken, getAllLeads);
router.get('/leads/:id', verifyToken, getLeadById);
router.patch('/leads/:id', verifyToken, updateLead);
router.delete('/leads/:id', verifyToken, deleteLead);

// ─── Resend Email Management & Inbound Webhooks ─────────────────────────────
// Resend Webhook: Svix signed webhook endpoint for delivery, bounce, and receiving events
router.post('/emails/webhook', handleResendWebhook);
router.post('/emails/inbound', handleResendWebhook);

// Super Admin Email Management API
router.get('/emails/stats', verifyToken, getEmailStats);
router.get('/emails/config', verifyToken, getResendConfig);
router.post('/emails/sync', verifyToken, syncResend);
router.post('/emails/webhook/register', verifyToken, registerWebhook);
router.get('/emails/conversations', verifyToken, getConversations);
router.get('/emails/conversations/:id', verifyToken, getConversationById);
router.patch('/emails/conversations/:id', verifyToken, updateConversation);
router.delete('/emails/conversations/:id', verifyToken, deleteConversation);
router.post('/emails/conversations/:id/reply', verifyToken, postReply);
router.post('/emails/compose', verifyToken, composeEmail);
router.post('/emails/drafts', verifyToken, saveDraft);
router.patch('/emails/drafts/:id', verifyToken, saveDraft);
router.post('/emails/drafts/:id/send', verifyToken, sendDraft);
router.get('/emails/messages', verifyToken, getEmails);
router.get('/emails/messages/sent', verifyToken, getSentEmails);
router.get('/emails/messages/received', verifyToken, getReceivedEmails);
router.get('/emails/messages/failed', verifyToken, getFailedEmails);
router.get('/emails/messages/drafts', verifyToken, getDraftEmails);
router.get('/emails/messages/:id', verifyToken, getEmailById);
router.delete('/emails/messages/:id', verifyToken, deleteEmail);
router.get('/emails/messages/:id/attachments/:attachmentId', verifyToken, getAttachmentDownloadUrl);
router.post('/emails/messages/:id/retry', verifyToken, retryEmail);
router.post('/emails/test-send', verifyToken, testSendEmail);

// ─── Site Settings ───────────────────────────────────────────────────────────
router.get('/public/settings/code-injection', getCodeInjection);
router.get('/public/settings/seo', getPublicSeoSettings);
router.get('/admin/settings/seo/bundle', verifyToken, getSeoBundle);
router.put('/admin/settings/seo/bundle', verifyToken, updateSeoBundle);
router.post('/admin/settings/seo/sync-defaults', verifyToken, syncSeoDefaults);
router.get('/admin/settings/:key', verifyToken, getSetting);
router.put('/admin/settings/:key', verifyToken, updateSetting);

// ─── Redirect Management ─────────────────────────────────────────────────────
router.get('/public/redirects', getPublicRedirects);
router.get('/admin/redirects', verifyToken, getRedirects);
router.post('/admin/redirects', verifyToken, createRedirect);
router.put('/admin/redirects/:id', verifyToken, updateRedirect);
router.delete('/admin/redirects/:id', verifyToken, deleteRedirect);

// ─── Public AI Chatbot (Zero Super-Admin Auth, Strictly Public Data) ───────────
router.post('/chatbot/chat', chatbotSecurityMiddleware, chatWithAssistant);
router.get('/chatbot/suggestions', getSuggestions);
router.get('/chatbot/health', getChatbotHealth);
router.post('/chatbot/sync', verifyToken, syncChatbotIndex);
router.get('/admin/chatbot/logs', verifyToken, getAdminChatLogs);
router.delete('/admin/chatbot/logs/:id', verifyToken, deleteAdminChatLog);

// ─── Site Events & Promotional Popups / Offers ─────────────────────────────
router.get('/events/active', getPublicActiveEvent);
router.post('/events/:id/view', recordEventView);
router.post('/events/:id/click', recordEventClick);
router.get('/admin/events', verifyToken, getAdminEvents);
router.get('/admin/events/:id', verifyToken, getAdminEventById);
router.post('/admin/events', verifyToken, createEvent);
router.patch('/admin/events/:id', verifyToken, updateEvent);
router.delete('/admin/events/:id', verifyToken, deleteEvent);
router.patch('/admin/events/:id/toggle', verifyToken, toggleEventStatus);

// ─── Intelligent Public Search & Privacy-Safe Analytics ─────────────────────
router.use('/search', searchRouter);
router.post('/admin/search/sync', verifyToken, syncSearchIndexEndpoint);
router.get('/admin/search/analytics', verifyToken, getAdminSearchAnalytics);

export default router;
