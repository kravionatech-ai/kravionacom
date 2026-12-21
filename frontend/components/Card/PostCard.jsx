"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import {
  formatDate,
  getExcerpt,
  getImageAlt,
  getImageUrl,
} from "@/utils/dataHelpers";

const getPostMeta = (post) => {
  const categoryName = post?.category?.name || "Kraviona Insights";
  const publishedDate = formatDate(
    post?.publishedAt ||
      post?.createdAt ||
      post?.updatedAt ||
      post?.date ||
      post?.created_at ||
      post?._id,
    "numeric",
  );
  const words = post?.content
    ? post.content.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean)
        .length
    : 0;
  const readingTime = post?.readingTimeMinutes
    ? `${post.readingTimeMinutes} min read`
    : `${Math.max(1, Math.ceil(words / 200) || 3)} min read`;

  return { categoryName, publishedDate, readingTime };
};

function PostImage({ post, className = "", sizes }) {
  const imageUrl = getImageUrl(post);

  return (
    <div className={`relative overflow-hidden bg-surface-2 ${className}`}>
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={getImageAlt(post)}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface to-surface-2">
          <span className="text-3xl font-black text-primary/20">K</span>
        </div>
      )}
    </div>
  );
}

function MetaRow({ publishedDate, readingTime, light = false }) {
  const textClass = light ? "text-white/80" : "text-[#5A7A82]";
  const iconClass = light ? "text-[#D4A550]" : "text-[#2D6E7A]";

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium ${textClass}`}>
      {publishedDate && (
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className={`h-3.5 w-3.5 ${iconClass}`} />
          {publishedDate}
        </span>
      )}
      <span className="inline-flex items-center gap-1.5">
        <Clock className={`h-3.5 w-3.5 ${iconClass}`} />
        {readingTime}
      </span>
    </div>
  );
}

const PostCard = ({ post, variant = "default", className = "" }) => {
  if (!post?.slug) return null;

  const catSlug = post?.category?.slug || (post?.contentType === "news" ? "news" : "blog");
  const href = `/${catSlug}/${post.slug}`;
  const title = post.title || "Untitled Article";
  const excerpt = getExcerpt(post);
  const { categoryName, publishedDate, readingTime } = getPostMeta(post);

  if (variant === "compact") {
    return (
      <Link
        href={href}
        className={`group grid grid-cols-[88px_minmax(0,1fr)] gap-4 rounded-[12px] border border-[#E8E4DE] bg-[#FEFCF9] p-3 transition-all duration-300 hover:border-[#2D6E7A]/40 hover:shadow-sm ${className}`}
      >
        <PostImage
          post={post}
          className="h-24 rounded-[8px]"
          sizes="88px"
        />
        <div className="min-w-0 py-1">
          <p className="mb-2 truncate text-[10px] font-bold uppercase tracking-wider text-[#2D6E7A]">
            {categoryName}
          </p>
          <h3 className="font-heading line-clamp-2 text-sm font-semibold leading-snug text-[#1A3840] transition-colors group-hover:text-[#C85A3C]">
            {title}
          </h3>
          <div className="mt-2">
            <MetaRow publishedDate={publishedDate} readingTime={readingTime} />
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "featured") {
    return (
      <Link
        href={href}
        className={`group grid overflow-hidden rounded-[12px] border border-[#E8E4DE] bg-[#FEFCF9] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#2D6E7A]/35 hover:shadow-[0_18px_40px_rgba(45,110,122,0.10)] md:grid-cols-[44%_1fr] ${className}`}
      >
        <PostImage
          post={post}
          className="h-64 md:h-full"
          sizes="(max-width: 768px) 100vw, 44vw"
        />
        <div className="flex flex-col p-7">
          <p className="mb-4 w-fit rounded-[20px] bg-[#EAF3F5] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2D6E7A]">
            {categoryName}
          </p>
          <h3 className="font-heading mb-4 text-2xl font-bold leading-tight text-[#1A3840] transition-colors group-hover:text-[#C85A3C]">
            {title}
          </h3>
          {excerpt && (
            <p className="mb-6 text-sm leading-6 text-[#5A7A82]">
              {excerpt}
            </p>
          )}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-[#E8E4DE] pt-5">
            <MetaRow publishedDate={publishedDate} readingTime={readingTime} />
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C85A3C] transition-colors group-hover:text-[#B04D31]">
              Read
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-[12px] border border-[#E8E4DE] bg-[#FEFCF9] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#2D6E7A]/35 hover:shadow-[0_18px_40px_rgba(45,110,122,0.10)] ${className}`}
    >
      <Link href={href} className="block">
        <PostImage
          post={post}
          className="aspect-[16/10] w-full"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="min-w-0 truncate px-2.5 py-0.5 rounded-[20px] bg-[#EAF3F5] text-[10px] font-bold uppercase tracking-wider text-[#2D6E7A]">
            {categoryName}
          </span>
          <span className="flex-shrink-0 text-xs font-medium text-[#5A7A82]">
            {readingTime}
          </span>
        </div>

        <Link href={href}>
          <h3 className="font-heading line-clamp-2 text-lg font-bold leading-snug text-[#1A3840] transition-colors group-hover:text-[#C85A3C]">
            {title}
          </h3>
        </Link>

        {excerpt && (
          <p className="mt-3 flex-1 text-sm leading-6 text-[#5A7A82]">
            {excerpt}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#E8E4DE] pt-4">
          {publishedDate ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A7A82]">
              <CalendarDays className="h-3.5 w-3.5 text-[#2D6E7A]" />
              {publishedDate}
            </span>
          ) : (
            <span />
          )}
          <Link
            href={href}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C85A3C] transition-colors group-hover:text-[#B04D31]"
          >
            Read
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default PostCard;
