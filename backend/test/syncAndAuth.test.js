import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";

const asQuery = (result) => {
  const q = {
    select: () => q,
    lean: async () => result,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return q;
};

const createMockRes = () => {
  const res = {
    statusCode: 200,
    headers: {},
    cookiesCleared: [],
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    set(key, value) {
      this.headers[String(key).toLowerCase()] = value;
      return this;
    },
    clearCookie(name, options) {
      this.cookiesCleared.push({ name, options });
      return this;
    },
  };
  return res;
};

test("admin-to-frontend sync controllers and forgot/reset password flow", async (t) => {
  const originalFetch = globalThis.fetch;
  const revalidations = [];
  const sentEmails = [];
  const secret = "sync-secret-" + randomUUID();

  Object.assign(process.env, {
    NODE_ENV: "test",
    JWT_SECRET: randomUUID(),
    JWT_REFRESH_SECRET: randomUUID(),
    RESEND_API_KEY: "re_test_1234567890",
    RESEND_FROM_EMAIL: "Kraviona Support <support@kraviona.com>",
    ADMIN_BASE_URL: "https://admin.kraviona.com",
    FRONTEND_REVALIDATE_URL: "http://127.0.0.1:3999/api/revalidate",
    REVALIDATION_SECRET: secret,
  });

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input?.url || "";
    const rawBody = typeof init?.body === "string" ? init.body : "";
    let body = {};
    try {
      body = rawBody ? JSON.parse(rawBody) : {};
    } catch {
      body = {};
    }

    if (url.startsWith("http://127.0.0.1:3999/api/revalidate")) {
      revalidations.push(body);
      return Response.json({ success: true });
    }
    if (url.includes("api.resend.com")) {
      sentEmails.push(body);
      return Response.json({ data: { id: "resend_" + randomUUID() } });
    }
    return Response.json({ success: true });
  };

  const { ActivityLog } = await import("../src/models/analytics/activity-log.model.js");
  const { Auth } = await import("../src/models/auth/auth.models.js");
  const { CategoryModel } = await import("../src/models/blog/category.model.js");
  const { PostModel } = await import("../src/models/blog/post.model.js");
  const { Project } = await import("../src/models/portfolio/project.model.js");
  const { CareerModel } = await import("../src/models/Careers/career.model.js");
  const { TeamMemberModel } = await import("../src/models/team/team.model.js");
  const { RedirectModel } = await import("../src/models/settings/redirect.model.js");
  const { SiteSettingModel } = await import("../src/models/settings/siteSettings.model.js");
  const { EmailMessage } = await import("../src/models/emails/index.js");

  t.mock.method(ActivityLog, "create", async () => ({}));
  t.mock.method(PostModel, "findOneAndUpdate", async () => null);
  t.mock.method(EmailMessage.prototype, "save", async function saveEmail() {
    return this;
  });

  const adminReq = {
    user: { id: "65f000000000000000000001", role: "admin" },
    headers: { origin: "https://www.kraviona.com" },
    params: {},
    body: {},
    query: {},
  };

  await t.test("categories controller revalidates new and old slugs", async (sub) => {
    const { createCategory, updateCategory, deleteCategory } = await import(
      "../src/controllers/categories/categories.controller.js"
    );
    sub.mock.method(Auth, "findById", async () => ({
      _id: adminReq.user.id,
      name: "Admin",
      email: "admin@kraviona.com",
      avatar: "",
      username: "admin",
    }));
    sub.mock.method(CategoryModel, "findOne", () => asQuery(null));
    sub.mock.method(CategoryModel.prototype, "save", async function saveCat() {
      return this;
    });
    sub.mock.method(CategoryModel, "findById", async () => ({
      _id: "65f000000000000000000010",
      name: "cloud",
      slug: "old-cloud",
      userID: adminReq.user.id,
    }));
    sub.mock.method(CategoryModel, "findByIdAndUpdate", () =>
      asQuery({ _id: "65f000000000000000000010", name: "new cloud", slug: "new-cloud" }),
    );
    sub.mock.method(CategoryModel, "findByIdAndDelete", async () => ({ _id: "65f000000000000000000010" }));
    sub.mock.method(PostModel, "countDocuments", async () => 0);

    revalidations.length = 0;
    const createRes = createMockRes();
    await createCategory(
      { ...adminReq, body: { name: "Cloud", description: "Cloud articles", slug: "old-cloud" } },
      createRes,
    );
    assert.equal(createRes.statusCode, 201);
    assert.ok(revalidations.at(-1).paths.includes("/category/old-cloud"));
    assert.equal(revalidations.at(-1).revalidateSitemap, true);

    revalidations.length = 0;
    const updateRes = createMockRes();
    await updateCategory(
      { ...adminReq, params: { id: "65f000000000000000000010" }, body: { slug: "new-cloud" } },
      updateRes,
    );
    assert.equal(updateRes.statusCode, 200);
    assert.ok(revalidations.at(-1).paths.includes("/category/old-cloud"));
    assert.ok(revalidations.at(-1).paths.includes("/category/new-cloud"));

    revalidations.length = 0;
    const deleteRes = createMockRes();
    await deleteCategory({ ...adminReq, params: { id: "65f000000000000000000010" } }, deleteRes);
    assert.equal(deleteRes.statusCode, 200);
    assert.ok(revalidations.at(-1).tags.includes("categories"));
  });

  await t.test("portfolio, careers, team, users, redirects, settings, and profile trigger revalidation", async (sub) => {
    const { createProject } = await import("../src/controllers/portfolio/portfolio.controller.js");
    const { createCareer } = await import("../src/controllers/careers/careers.controller.js");
    const { createTeamMember } = await import("../src/controllers/team/team.controller.js");
    const { createUser } = await import("../src/controllers/users/users.controller.js");
    const { createRedirect } = await import("../src/controllers/settings/redirects.controller.js");
    const { updateSetting } = await import("../src/controllers/settings/siteSettings.controller.js");
    const { updateMyAccount } = await import("../src/controllers/auth/auth.controller.js");

    sub.mock.method(Project, "create", async (doc) => ({ _id: "proj1", ...doc }));
    sub.mock.method(CareerModel, "create", async (doc) => ({ _id: "car1", ...doc }));
    sub.mock.method(TeamMemberModel, "create", async (doc) => ({ _id: "team1", ...doc }));
    sub.mock.method(Auth, "create", async (doc) => ({ _id: "usr1", ...doc, toObject: () => ({ ...doc }) }));
    sub.mock.method(RedirectModel, "findOne", async () => null);
    sub.mock.method(RedirectModel.prototype, "save", async function saveRedir() {
      return this;
    });
    sub.mock.method(SiteSettingModel, "findOneAndUpdate", () =>
      asQuery({ key: "seosettings", value: { siteTitleDefault: "Test" }, toObject: () => ({ key: "seosettings" }) }),
    );
    sub.mock.method(SiteSettingModel, "deleteMany", async () => ({ deletedCount: 0 }));
    sub.mock.method(Auth, "findById", async () => ({
      _id: adminReq.user.id,
      name: "Amar",
      email: "amar@kraviona.com",
      username: "amar",
      role: "admin",
      profile: {},
      preferences: {},
      async save() {
        return this;
      },
      toObject() {
        return { _id: this._id, name: this.name, email: this.email };
      },
    }));

    revalidations.length = 0;
    await createProject({ ...adminReq, body: { title: "Case One", description: "Desc", slug: "case-one" } }, createMockRes());
    assert.ok(revalidations.at(-1).paths.includes("/case-studies/case-one"));
    assert.ok(revalidations.at(-1).tags.includes("projects"));

    revalidations.length = 0;
    await createCareer(
      { ...adminReq, body: { jobTitle: "Next Engineer", slug: "next-engineer", summary: "Summary", content: "Details", department: "Tech" } },
      createMockRes(),
    );
    assert.ok(revalidations.at(-1).paths.includes("/careers/next-engineer"));
    assert.ok(revalidations.at(-1).tags.includes("careers"));

    revalidations.length = 0;
    await createTeamMember({ ...adminReq, body: { name: "Riya", designation: "Engineer" } }, createMockRes());
    assert.ok(revalidations.at(-1).paths.includes("/team"));
    assert.ok(revalidations.at(-1).tags.includes("team"));

    revalidations.length = 0;
    await createUser(
      { ...adminReq, body: { name: "Writer", email: "w@kraviona.com", username: "writer", phone: "9999999999", password: "Ab1!Password" } },
      createMockRes(),
    );
    assert.ok(revalidations.at(-1).tags.includes("team"));
    assert.ok(revalidations.at(-1).tags.includes("posts"));

    revalidations.length = 0;
    await createRedirect({ ...adminReq, body: { source: "/old-link", destination: "/blog" } }, createMockRes());
    assert.ok(revalidations.at(-1).tags.includes("redirects"));

    revalidations.length = 0;
    await updateSetting({ ...adminReq, params: { key: "seoSettings" }, body: { value: { siteTitleDefault: "New Title" } } }, createMockRes());
    assert.equal(revalidations.at(-1).revalidateLayout, true);
    assert.ok(revalidations.at(-1).tags.includes("site-settings"));

    revalidations.length = 0;
    await updateMyAccount({ ...adminReq, body: { name: "Amar Kumar" } }, createMockRes());
    assert.ok(revalidations.at(-1).paths.includes("/authors/amar-kumar"));
  });

  await t.test("post update revalidates BOTH old and new category/slug URLs", async (sub) => {
    const { updatePost } = await import("../src/controllers/post/post.controller.js");
    const { CategoryModel: Cat } = await import("../src/models/blog/category.model.js");

    const postDoc = {
      _id: "post1",
      title: "Old Title",
      slug: "old-slug",
      status: "published",
      content: "Content ".repeat(20),
      excerpt: "Excerpt ".repeat(6),
      categoryID: "catA",
      category: { name: "Cloud", slug: "cloud" },
      reviewedBy: {},
      async save() {
        return this;
      },
    };
    sub.mock.method(PostModel, "findById", async () => postDoc);
    sub.mock.method(PostModel, "findOne", async () => null);
    sub.mock.method(Cat, "findOne", async () => ({ _id: "catB", name: "DevOps", slug: "devops" }));
    sub.mock.method(Cat, "findOneAndUpdate", async () => ({}));
    sub.mock.method(Cat, "findByIdAndUpdate", async () => ({}));

    revalidations.length = 0;
    const res = createMockRes();
    await updatePost(
      { ...adminReq, params: { id: "post1" }, body: { slug: "new-slug", category: "devops" } },
      res,
    );
    assert.equal(res.statusCode, 200);
    const rev = revalidations.at(-1);
    assert.equal(rev.revalidateSitemap, true);
    assert.ok(rev.paths.includes("/devops/new-slug"));
    assert.ok(rev.paths.includes("/cloud/old-slug"));
    assert.ok(rev.paths.includes("/authors/amar-kumar"));
    assert.ok(rev.paths.includes("/rss.xml"));
    assert.ok(rev.tags.includes("post-old-slug"));
    assert.ok(rev.tags.includes("post-new-slug"));
    assert.ok(rev.tags.includes("category-cloud"));
    assert.ok(rev.tags.includes("category-devops"));
  });

  await t.test("forgotPassword, verifyResetToken, and resetPassword enforce hashing, expiry, and single use", async (sub) => {
    const { forgotPassword, verifyResetToken, resetPassword } = await import(
      "../src/controllers/auth/auth.controller.js"
    );

    const oldPassword = "Old1!Password";
    const storedUser = {
      _id: "65f000000000000000000099",
      name: "Admin User",
      email: "admin@kraviona.com",
      username: "adminuser",
      role: "admin",
      isActive: true,
      isVerified: true,
      password: await bcrypt.hash(oldPassword, 4),
      passwordResetToken: undefined,
      passwordResetExpires: undefined,
      loginAttempts: 4,
      lockUntil: new Date(Date.now() + 60000),
      async save() {
        return this;
      },
    };

    sub.mock.method(Auth, "findOne", (query) => {
      if (query?.$or) {
        const emailMatch = query.$or.some((clause) => clause.email === storedUser.email);
        const userMatch = query.$or.some((clause) => clause.username?.$regex?.includes(storedUser.username));
        return asQuery(emailMatch || userMatch ? storedUser : null);
      }
      if (query?.passwordResetToken) {
        const validToken =
          storedUser.passwordResetToken === query.passwordResetToken &&
          storedUser.passwordResetExpires &&
          storedUser.passwordResetExpires > new Date();
        return asQuery(validToken ? storedUser : null);
      }
      return asQuery(null);
    });

    // 1. Unknown user -> safe 200 without sending email
    sentEmails.length = 0;
    const unknownRes = createMockRes();
    await forgotPassword({ body: { identifier: "unknown@kraviona.com" }, headers: {} }, unknownRes);
    assert.equal(unknownRes.statusCode, 200);
    assert.equal(sentEmails.length, 0);

    // 2. Spoofed Host must NOT poison reset URL; valid origin selects exact admin route
    const resetRes = createMockRes();
    await forgotPassword(
      {
        body: { identifier: "admin@kraviona.com" },
        headers: { host: "evil-attacker.example", origin: "https://www.kraviona.com" },
      },
      resetRes,
    );
    assert.equal(resetRes.statusCode, 200);
    assert.equal(sentEmails.length, 1);
    const emailPayload = sentEmails[0];
    const match = String(emailPayload.text || emailPayload.html || "").match(
      /https:\/\/www\.kraviona\.com\/admin\/reset-password\?token=([a-f0-9]+)/i,
    );
    assert.ok(match && match[1], "Reset email must link to https://www.kraviona.com/admin/reset-password");
    const rawToken = match[1];
    assert.equal(
      storedUser.passwordResetToken,
      createHash("sha256").update(rawToken).digest("hex"),
      "DB must store SHA-256 hash instead of plaintext token",
    );

    // 3. Verify token check
    const verifyOk = createMockRes();
    await verifyResetToken({ query: { token: rawToken } }, verifyOk);
    assert.equal(verifyOk.statusCode, 200);
    assert.equal(verifyOk.body.valid, true);

    const verifyBad = createMockRes();
    await verifyResetToken({ query: { token: "0".repeat(64) } }, verifyBad);
    assert.equal(verifyBad.statusCode, 400);

    // 4. Reject weak / mismatched passwords
    const weakRes = createMockRes();
    await resetPassword({ body: { token: rawToken, password: "weak", confirmPassword: "weak" } }, weakRes);
    assert.equal(weakRes.statusCode, 400);

    const nextPassword = "New9@StrongPassword";
    const mismatchRes = createMockRes();
    await resetPassword(
      { body: { token: rawToken, password: nextPassword, confirmPassword: "Other9@Password" } },
      mismatchRes,
    );
    assert.equal(mismatchRes.statusCode, 400);

    // 5. Reset password succeeds, updates bcrypt hash, clears token & locks, clears cookies
    const successRes = createMockRes();
    await resetPassword(
      { body: { token: rawToken, password: nextPassword, confirmPassword: nextPassword }, headers: {} },
      successRes,
    );
    assert.equal(successRes.statusCode, 200);
    assert.equal(storedUser.passwordResetToken, undefined);
    assert.equal(storedUser.passwordResetExpires, undefined);
    assert.equal(storedUser.loginAttempts, 0);
    assert.equal(storedUser.lockUntil, undefined);
    assert.equal(await bcrypt.compare(nextPassword, storedUser.password), true);
    assert.equal(await bcrypt.compare(oldPassword, storedUser.password), false);
    assert.ok(successRes.cookiesCleared.some((c) => c.name === "accessToken"));
    assert.ok(successRes.cookiesCleared.some((c) => c.name === "refreshToken"));

    // 6. Token cannot be reused
    const replayRes = createMockRes();
    await resetPassword(
      { body: { token: rawToken, password: nextPassword, confirmPassword: nextPassword }, headers: {} },
      replayRes,
    );
    assert.equal(replayRes.statusCode, 400);
  });
});
