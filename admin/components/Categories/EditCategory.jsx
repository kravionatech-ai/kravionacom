"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { X } from "lucide-react";
import ImageUploader from "@/components/Blogs/AddBlog/ImageUploader";
import {
  ErrorState,
  Field,
  Input,
  Select,
  SkeletonBlock,
  StickySaveBar,
  Textarea,
} from "@/components/ui";

const EMPTY_FORM = {
  name: "",
  description: "",
  slug: "",
  status: "published",
  contentType: "all",
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  canonicalUrl: "",
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  twitterTitle: "",
  twitterDescription: "",
  twitterImage: "",
};

export default function EditCategory({ id, setEditPageOpen }) {
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [snapshot, setSnapshot] = useState(JSON.stringify(EMPTY_FORM));

  const isDirty = useMemo(() => JSON.stringify(form) !== snapshot, [form, snapshot]);

  useEffect(() => {
    if (!id) return;
    let active = true;

    const fetchCategoryData = async () => {
      setInitialLoading(true);
      setLoadError("");
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/${id}`);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || "Failed to load category.");
        const data = result.data || result.category || result;
        const next = {
          name: data.name || "",
          description: data.description || "",
          slug: data.slug || "",
          status: data.status || "published",
          contentType: data.contentType || "all",
          metaTitle: data.metaTitle || "",
          metaDescription: data.metaDescription || "",
          metaKeywords: data.metaKeywords || "",
          canonicalUrl: data.canonicalUrl || "",
          ogTitle: data.ogTitle || "",
          ogDescription: data.ogDescription || "",
          ogImage: data.ogImage || "",
          twitterTitle: data.twitterTitle || "",
          twitterDescription: data.twitterDescription || "",
          twitterImage: data.twitterImage || "",
        };
        if (active) {
          setForm(next);
          setSnapshot(JSON.stringify(next));
        }
      } catch (err) {
        if (active) setLoadError(err.message || "Could not load category.");
      } finally {
        if (active) setInitialLoading(false);
      }
    };

    fetchCategoryData();
    return () => {
      active = false;
    };
  }, [id]);

  const set = (key) => (e) =>
    setForm((prev) => ({
      ...prev,
      [key]: typeof e === "string" ? e : e.target.value,
    }));

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update category.");

      toast.success(data.message || "Category updated.");
      setEditPageOpen(false);
    } catch (error) {
      toast.error(error.message || "Could not update category.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit category"
      onClick={() => setEditPageOpen(false)}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#E4E7E5] bg-[#F7F8F7] px-5 py-3.5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#17211F]">Edit Category</h2>
            <p className="text-[12px] text-[#5C6865]">
              Update details, SEO metadata, and social tags.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditPageOpen(false)}
            aria-label="Close"
            className="rounded-[6px] p-1.5 text-[#5C6865] hover:bg-[#E4E7E5]/60 hover:text-[#17211F]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {initialLoading ? (
            <div className="space-y-4">
              <SkeletonBlock className="h-9 w-full" />
              <SkeletonBlock className="h-24 w-full" />
              <SkeletonBlock className="h-36 w-full" />
            </div>
          ) : loadError ? (
            <ErrorState title="Could not load category" message={loadError} />
          ) : (
            <form id="edit-category-form" onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category name" required>
                  <Input required value={form.name} onChange={set("name")} />
                </Field>
                <Field label="Slug" required>
                  <Input required value={form.slug} onChange={set("slug")} />
                </Field>
                <Field label="Description" required className="sm:col-span-2">
                  <Textarea rows={3} required value={form.description} onChange={set("description")} />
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
              </div>

              <div className="grid gap-4 border-t border-[#E4E7E5] pt-4 sm:grid-cols-2">
                <Field label="Meta title">
                  <Input value={form.metaTitle} onChange={set("metaTitle")} />
                </Field>
                <Field label="Canonical URL">
                  <Input value={form.canonicalUrl} onChange={set("canonicalUrl")} />
                </Field>
                <Field label="Meta description">
                  <Textarea rows={2} value={form.metaDescription} onChange={set("metaDescription")} />
                </Field>
                <Field label="Meta keywords">
                  <Textarea rows={2} value={form.metaKeywords} onChange={set("metaKeywords")} />
                </Field>
              </div>

              <div className="grid gap-4 border-t border-[#E4E7E5] pt-4 sm:grid-cols-2">
                <Field label="OG title">
                  <Input value={form.ogTitle} onChange={set("ogTitle")} />
                </Field>
                <Field label="OG image">
                  <ImageUploader imageLabel="OG image" value={form.ogImage} onChange={set("ogImage")} />
                </Field>
                <Field label="OG description" className="sm:col-span-2">
                  <Textarea rows={2} value={form.ogDescription} onChange={set("ogDescription")} />
                </Field>
                <Field label="Twitter title">
                  <Input value={form.twitterTitle} onChange={set("twitterTitle")} />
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
                  />
                </Field>
              </div>
            </form>
          )}
        </div>

        {!initialLoading && !loadError && (
          <StickySaveBar
            dirty={isDirty}
            saving={loading}
            onCancel={() => {
              setForm(JSON.parse(snapshot));
            }}
            onSave={handleSubmit}
            saveLabel="Update category"
          />
        )}
      </div>
    </div>
  );
}