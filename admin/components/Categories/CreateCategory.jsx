"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { ArrowLeft } from "lucide-react";
import ImageUploader from "@/components/Blogs/AddBlog/ImageUploader";
import {
  Field,
  Input,
  PageHeader,
  Panel,
  Select,
  StickySaveBar,
  Textarea,
} from "@/components/ui";

const INITIAL = {
  name: "",
  slug: "",
  description: "",
  status: "published",
  contentType: "all",
  metaTitle: "",
  canonicalUrl: "",
  metaDescription: "",
  metaKeywords: "",
  ogTitle: "",
  ogImage: "",
  ogDescription: "",
  twitterTitle: "",
  twitterImage: "",
  twitterDescription: "",
};

export default function CreateCategory() {
  const router = useRouter();
  const [form, setForm] = useState(INITIAL);
  const [loading, setLoading] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(INITIAL),
    [form],
  );

  const set = (key) => (e) =>
    setForm((prev) => ({
      ...prev,
      [key]: typeof e === "string" ? e : e.target.value,
    }));

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!form.name.trim() || !form.slug.trim() || !form.description.trim()) {
      toast.error("Name, slug, and description are required.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/create-category`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to save category.");
      }

      toast.success(data.message || "Category created.");
      router.push("/category");
    } catch (error) {
      toast.error(error.message || "Could not create category.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
      <PageHeader
        title="Create Category"
        description="Add a new category to organize posts and tech news."
        actions={
          <Link
            href="/category"
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7]"
          >
            <ArrowLeft size={14} />
            <span>Back to categories</span>
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-5 sm:px-6">
        <Panel title="Basic information" bodyClassName="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <Field label="Category name" required>
            <Input
              required
              value={form.name}
              onChange={set("name")}
              placeholder="e.g., Technology"
            />
          </Field>

          <Field label="Slug" required>
            <Input
              required
              value={form.slug}
              onChange={set("slug")}
              placeholder="e.g., technology"
            />
          </Field>

          <Field label="Description" required className="sm:col-span-2">
            <Textarea
              rows={3}
              required
              value={form.description}
              onChange={set("description")}
              placeholder="Brief description of the category..."
            />
          </Field>

          <Field label="Status">
            <Select value={form.status} onChange={set("status")}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </Select>
          </Field>

          <Field label="Content type">
            <Select value={form.contentType} onChange={set("contentType")}>
              <option value="all">All content (Blog & News)</option>
              <option value="blog">Blog only</option>
              <option value="news">News only</option>
            </Select>
          </Field>
        </Panel>

        <Panel title="SEO metadata" bodyClassName="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <Field label="Meta title">
            <Input value={form.metaTitle} onChange={set("metaTitle")} placeholder="SEO title" />
          </Field>
          <Field label="Canonical URL">
            <Input
              value={form.canonicalUrl}
              onChange={set("canonicalUrl")}
              placeholder="https://www.kraviona.com/category"
            />
          </Field>
          <Field label="Meta description">
            <Textarea
              rows={2}
              value={form.metaDescription}
              onChange={set("metaDescription")}
              placeholder="Search engine description..."
            />
          </Field>
          <Field label="Meta keywords">
            <Textarea
              rows={2}
              value={form.metaKeywords}
              onChange={set("metaKeywords")}
              placeholder="seo, blog, react"
            />
          </Field>
        </Panel>

        <Panel title="Open Graph & social cards" bodyClassName="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <Field label="OG title">
            <Input value={form.ogTitle} onChange={set("ogTitle")} placeholder="Open Graph title" />
          </Field>
          <Field label="OG image">
            <ImageUploader imageLabel="OG image" value={form.ogImage} onChange={set("ogImage")} />
          </Field>
          <Field label="OG description" className="sm:col-span-2">
            <Textarea
              rows={2}
              value={form.ogDescription}
              onChange={set("ogDescription")}
              placeholder="Open Graph description"
            />
          </Field>
          <Field label="Twitter title">
            <Input
              value={form.twitterTitle}
              onChange={set("twitterTitle")}
              placeholder="Twitter title"
            />
          </Field>
          <Field label="Twitter image">
            <ImageUploader
              imageLabel="Twitter image"
              value={form.twitterImage}
              onChange={set("twitterImage")}
            />
          </Field>
          <Field label="Twitter description" className="sm:col-span-2">
            <Textarea
              rows={2}
              value={form.twitterDescription}
              onChange={set("twitterDescription")}
              placeholder="Twitter description"
            />
          </Field>
        </Panel>
      </form>

      <StickySaveBar
        dirty={isDirty}
        saving={loading}
        onCancel={() => setForm(INITIAL)}
        onSave={handleSubmit}
        saveLabel="Save category"
        cleanLabel="Fill details to create category"
      />
    </div>
  );
}