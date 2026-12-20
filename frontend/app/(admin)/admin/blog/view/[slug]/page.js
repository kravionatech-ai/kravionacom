"use client";

import NextImage from "next/image";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Pencil,
} from "lucide-react";
import { EmptyState, PageHeader, Panel, SkeletonBlock, StatusBadge } from "@/components/admin/ui";

const ProgressBar = () => {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const page = document.documentElement;
      const total = page.scrollHeight - page.clientHeight;
      setPct(total > 0 ? Math.min(100, (page.scrollTop / total) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="sticky top-14 z-20 h-[2px] w-full bg-[#E4E7E5]">
      <div
        className="h-full bg-[#0F5E63] transition-[width] duration-75"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

const AuthorAvatar = ({ author }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const initial = (author?.name || "?").trim().charAt(0).toUpperCase();

  if (author?.avatar && !imageFailed) {
    return (
      <NextImage width={32} height={32} unoptimized
        src={author.avatar}
        alt={author.name || "Post author"}
        className="h-8 w-8 rounded-[6px] border border-[#E4E7E5] object-cover"
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#EBF4F4] text-[12px] font-semibold text-[#0F5E63]">
      {initial}
    </div>
  );
};

const FaqItem = ({ faq }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[#F7F8F7]"
      >
        <span className="text-[13px] font-medium text-[#17211F]">{faq.question}</span>
        <ChevronRight
          size={15}
          className={`shrink-0 text-[#5C6865] transition-transform ${open ? "rotate-90" : ""}`}
        />
      </button>
      {open && (
        <div className="border-t border-[#E4E7E5] px-4 py-3 text-[13px] leading-relaxed text-[#5C6865]">
          {faq.answer}
        </div>
      )}
    </div>
  );
};

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export default function SingleBlogView() {
  const { slug } = useParams();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlogDetails = async () => {
      try {
        const isPostId = /^[a-f\d]{24}$/i.test(slug);
        const endpoint = isPostId
          ? `/api/v1/private/post/${slug}`
          : `/api/v1/post/${slug}`;
        const res = await fetch(endpoint, {
          credentials: isPostId ? "include" : "same-origin",
        });
        const data = await res.json();
        if (data.success) setBlog(data.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    if (slug) fetchBlogDetails();
  }, [slug]);

  if (loading) {
    return (
      <>
        <div className="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-6">
          <SkeletonBlock className="h-10 w-full" />
          <SkeletonBlock className="h-72 w-full" />
          <SkeletonBlock className="h-48 w-full" />
        </div>
      </>
    );
  }

  if (!blog) {
    return (
      <>
        <div className="mx-auto max-w-xl px-4 py-12">
          <div className="rounded-[8px] border border-[#E4E7E5] bg-white">
            <EmptyState
              icon={FileText}
              title="Post not found"
              description="This post may have been moved or deleted."
              action={
                <Link
                  href="/admin/blog"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] hover:bg-[#F7F8F7]"
                >
                  <ArrowLeft size={14} />
                  Back to posts
                </Link>
              }
            />
          </div>
        </div>
      </>
    );
  }

  const postDate = formatDate(blog.publishedAt || blog.createdAt);

  return (
    <>
      <PageHeader
        title={blog.title || "Post preview"}
        meta={
          <>
            <StatusBadge status={blog.status} dot />
            {blog.category?.name && (
              <span className="rounded-[6px] border border-[#E4E7E5] bg-white px-2 py-0.5 text-[12px] text-[#5C6865]">
                {blog.category.name}
              </span>
            )}
          </>
        }
        actions={
          <>
            <Link
              href="/admin/blog"
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7]"
            >
              <ArrowLeft size={14} />
              <span>All posts</span>
            </Link>
            {blog._id && (
              <Link
                href={`/admin/blog/edit/${blog._id}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0F5E63] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#0B4A4E]"
              >
                <Pencil size={14} />
                <span>Edit post</span>
              </Link>
            )}
          </>
        }
      />
      <ProgressBar />

      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        <header className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white">
          {blog.featuredImage?.url && (
            <div className="h-[clamp(220px,38vw,400px)] w-full overflow-hidden border-b border-[#E4E7E5] bg-[#F7F8F7]">
              <NextImage width={1280} height={720} unoptimized
                src={blog.featuredImage.url}
                alt={blog.featuredImage.altText || blog.title}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="p-5 sm:p-6">
            <h2 className="text-[22px] font-semibold leading-snug text-[#17211F] sm:text-[26px]">
              {blog.title}
            </h2>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-[#E4E7E5] pt-4">
              <div className="flex items-center gap-2.5">
                <AuthorAvatar author={blog.author} />
                <div>
                  <p className="text-[13px] font-medium text-[#17211F]">
                    {blog.author?.name || "Unknown author"}
                  </p>
                  <p className="text-[11px] text-[#5C6865]">Author</p>
                </div>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-4 text-[12px] text-[#5C6865]">
                {postDate && (
                  <span className="tabular-nums flex items-center gap-1.5">
                    <CalendarDays size={13} /> {postDate}
                  </span>
                )}
                {blog.readingTimeMinutes && (
                  <span className="tabular-nums flex items-center gap-1.5">
                    <Clock size={13} /> {blog.readingTimeMinutes} min read
                  </span>
                )}
                {blog.views !== undefined && (
                  <span className="tabular-nums flex items-center gap-1.5">
                    <Eye size={13} /> {blog.views.toLocaleString()} views
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        {blog.excerpt && (
          <p className="border-l-2 border-[#0F5E63] pl-4 text-[15px] leading-7 text-[#5C6865]">
            {blog.excerpt}
          </p>
        )}

        {blog.quickAnswer && (
          <Panel title="Quick answer" bodyClassName="p-4 text-[14px] leading-6 text-[#17211F]">
            {blog.quickAnswer}
          </Panel>
        )}

        {blog.keyTakeaways?.length > 0 && (
          <Panel title="Key takeaways" bodyClassName="p-4">
            <ul className="space-y-2.5">
              {blog.keyTakeaways.map((item, index) => (
                <li key={index} className="flex gap-2.5 text-[14px] leading-6 text-[#17211F]">
                  <span className="tabular-nums mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] text-[11px] font-medium text-[#0F5E63]">
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {blog.tableOfContents?.length > 0 && (
          <Panel title="Contents" bodyClassName="p-4">
            <ol className="grid gap-2 sm:grid-cols-2 sm:gap-x-6">
              {blog.tableOfContents.map((toc, index) => (
                <li key={toc._id || toc.anchor} className="flex items-start gap-2.5">
                  <span className="tabular-nums mt-0.5 w-5 shrink-0 font-mono text-[12px] text-[#76827F]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <a
                    href={`#${toc.anchor}`}
                    className="text-[13px] leading-5 text-[#0F5E63] hover:underline"
                  >
                    {toc.heading}
                  </a>
                </li>
              ))}
            </ol>
          </Panel>
        )}

        {blog.content && (
          <article className="admin-article-content rounded-[8px] border border-[#E4E7E5] bg-white p-5 sm:p-7">
            {typeof blog.content === "string" && blog.content.trim().startsWith("<") ? (
              <div dangerouslySetInnerHTML={{ __html: blog.content }} />
            ) : (
              <p className="whitespace-pre-wrap">{blog.content}</p>
            )}
          </article>
        )}

        {blog.gallery?.length > 0 && (
          <Panel title="Gallery" bodyClassName="p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {blog.gallery.map((image) => (
                <figure
                  key={image._id || image.url}
                  className="overflow-hidden rounded-[6px] border border-[#E4E7E5] bg-white"
                >
                  <NextImage width={640} height={384} unoptimized
                    src={image.url}
                    alt={image.altText || ""}
                    className="h-48 w-full object-cover"
                  />
                  {image.caption && (
                    <figcaption className="px-3 py-2 text-center text-[12px] text-[#5C6865]">
                      {image.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </Panel>
        )}

        {blog.faqSchema?.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-[13px] font-semibold text-[#17211F]">Frequently asked</h3>
            <div className="space-y-2">
              {blog.faqSchema.map((faq) => (
                <FaqItem key={faq._id || faq.question} faq={faq} />
              ))}
            </div>
          </section>
        )}

        {blog.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-[#E4E7E5] pt-4">
            {blog.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-[6px] border border-[#E4E7E5] bg-white px-2.5 py-1 text-[12px] text-[#5C6865]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}