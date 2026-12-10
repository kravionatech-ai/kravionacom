"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import Color from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ClipboardPaste,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  X,
} from "lucide-react";
import MediaPicker from "@/components/MediaPage/MediaPicker";
import { apiUrl } from "@/components/api";
import {
  looksLikeHtml,
  looksLikeMarkdown,
  looksLikeTsvTable,
  markdownToHtml,
  sanitizePastedHtml,
  stripHtml,
  tsvToHtmlTable,
} from "./blogHelpers";

function convertPastedInputToHtml(raw = "") {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (looksLikeHtml(trimmed)) return sanitizePastedHtml(trimmed);
  if (looksLikeMarkdown(trimmed)) return markdownToHtml(trimmed);
  if (looksLikeTsvTable(trimmed)) return tsvToHtmlTable(trimmed);
  return trimmed
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, "<br />")}</p>`)
    .join("");
}

function ToolbarButton({ active = false, label, onClick, children, disabled = false }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-md p-1.5 text-sm font-medium transition-colors disabled:opacity-40 ${
        active
          ? "bg-[#dcebea] text-[#0f5960]"
          : "text-[#36575b] hover:bg-[#edf5f4] hover:text-[#123f46]"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-0.5 h-5 w-px self-center bg-[#0f5960]/15" />;
}

export default function TiptapEditor({ value = "", onChange }) {
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pastingImage, setPastingImage] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const editorRef = useRef(null);

  const uploadClipboardImage = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setPastingImage(true);
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", apiUrl("/media/upload"));
    xhr.withCredentials = true;
    xhr.onload = () => {
      setPastingImage(false);
      try {
        const res = JSON.parse(xhr.responseText || "{}");
        const fileUrl = res?.data?.[0]?.fileUrl;
        if (xhr.status >= 200 && xhr.status < 300 && fileUrl) {
          editorRef.current?.chain().focus().setImage({ src: fileUrl, alt: "" }).run();
        }
      } catch {
        // Ignore silent upload errors
      }
    };
    xhr.onerror = () => setPastingImage(false);
    xhr.send(formData);
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Image,
      Link.configure({ openOnClick: false, autolink: true }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder:
          "Start writing or paste directly from ChatGPT, Google Docs, Word, or Markdown...",
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          "prose max-w-none min-h-[420px] focus:outline-none text-[#123f46]",
      },
      handlePaste: (_view, event) => {
        const clipboard = event.clipboardData;
        if (!clipboard) return false;

        // 1. Direct image paste (screenshots / copied images)
        const files = Array.from(clipboard.files || []);
        const imageFile = files.find((f) => f.type?.startsWith("image/"));
        if (imageFile) {
          event.preventDefault();
          uploadClipboardImage(imageFile);
          return true;
        }

        const plain = clipboard.getData("text/plain") || "";
        const html = clipboard.getData("text/html") || "";
        const hasSemanticHtml = /<(h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|blockquote|pre|strong|b|em|a)\b/i.test(html);
        const insideCodeBlock = Boolean(editorRef.current?.isActive("codeBlock"));

        // Inside a code block, allow plain code paste without converting HTML/Markdown
        if (insideCodeBlock && plain) {
          return false;
        }

        // 2. Markdown or TSV table or raw HTML snippet in plain text
        if (plain && !hasSemanticHtml) {
          if (looksLikeHtml(plain) || looksLikeMarkdown(plain) || looksLikeTsvTable(plain)) {
            event.preventDefault();
            const converted = convertPastedInputToHtml(plain);
            editorRef.current?.chain().focus().insertContent(converted).run();
            return true;
          }
        }

        // 3. Rich HTML paste (Google Docs / Word / Notion / Web) — strip style clutter
        if (html && hasSemanticHtml) {
          event.preventDefault();
          const clean = sanitizePastedHtml(html);
          editorRef.current?.chain().focus().insertContent(clean).run();
          return true;
        }

        // 4. Multi-paragraph plain text — preserve clean paragraphs
        if (plain && plain.includes("\n")) {
          event.preventDefault();
          editorRef.current?.chain().focus().insertContent(convertPastedInputToHtml(plain)).run();
          return true;
        }

        return false;
      },
    },
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getHTML()),
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    if (!editor || value === editor.getHTML()) return;
    editor.commands.setContent(value || "", { emitUpdate: false });
  }, [editor, value]);

  if (!editor) return null;

  const setLink = () => {
    const previousUrl = editor.getAttributes("link").href || "";
    const url = window.prompt("Enter link URL", previousUrl);
    if (url === null) return;
    if (!url.trim()) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().setLink({ href: url.trim() }).run();
  };

  const handleInsertPastedContent = () => {
    const trimmed = pasteText.trim();
    if (!trimmed) return;
    const html = convertPastedInputToHtml(trimmed);
    editor.chain().focus().insertContent(html).run();
    setPasteText("");
    setPasteModalOpen(false);
  };

  const button = (label, Icon, command, active = false) => (
    <ToolbarButton label={label} onClick={command} active={active}>
      <Icon size={15} />
    </ToolbarButton>
  );

  const blockType = editor.isActive("heading", { level: 1 })
    ? "heading-1"
    : editor.isActive("heading", { level: 2 })
      ? "heading-2"
      : editor.isActive("heading", { level: 3 })
        ? "heading-3"
        : "paragraph";

  const setBlockType = (event) => {
    const { value: nextBlockType } = event.target;
    const chain = editor.chain().focus();

    if (nextBlockType === "paragraph") {
      chain.setParagraph().run();
      return;
    }

    chain.toggleHeading({ level: Number(nextBlockType.at(-1)) }).run();
  };

  const plainContent = stripHtml(value);
  const words = plainContent ? plainContent.split(/\s+/).filter(Boolean).length : 0;

  return (
    <div
      className={
        expanded
          ? "fixed inset-4 z-50 flex flex-col rounded-2xl border border-[#0f5960]/25 bg-white shadow-2xl"
          : "tiptap-editor overflow-hidden rounded-xl border border-[#0f5960]/20 bg-white shadow-xs"
      }
    >
      {/* Toolbar */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#0f5960]/15 bg-[#f8fbfa] px-3 py-2">
        <div className="flex flex-wrap items-center gap-0.5">
          <select
            aria-label="Text style"
            className="h-8 rounded-lg border border-[#0f5960]/20 bg-white px-2.5 text-xs font-semibold text-[#123f46] outline-none focus:border-[#0f5960]"
            onChange={setBlockType}
            value={blockType}
          >
            <option value="paragraph">Paragraph</option>
            <option value="heading-1">Heading 1</option>
            <option value="heading-2">Heading 2 (SEO Section)</option>
            <option value="heading-3">Heading 3 (Sub-section)</option>
          </select>
          <Divider />
          {button("Bold", Bold, () => editor.chain().focus().toggleBold().run(), editor.isActive("bold"))}
          {button("Italic", Italic, () => editor.chain().focus().toggleItalic().run(), editor.isActive("italic"))}
          {button("Underline", UnderlineIcon, () => editor.chain().focus().toggleUnderline().run(), editor.isActive("underline"))}
          {button("Strikethrough", Strikethrough, () => editor.chain().focus().toggleStrike().run(), editor.isActive("strike"))}
          {button("Highlight", Highlighter, () => editor.chain().focus().toggleHighlight().run(), editor.isActive("highlight"))}
          {button("Clear formatting", RemoveFormatting, () => editor.chain().focus().unsetAllMarks().clearNodes().run())}
          <Divider />
          {button("Heading 1", Heading1, () => editor.chain().focus().toggleHeading({ level: 1 }).run(), editor.isActive("heading", { level: 1 }))}
          {button("Heading 2", Heading2, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive("heading", { level: 2 }))}
          {button("Heading 3", Heading3, () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive("heading", { level: 3 }))}
          <Divider />
          {button("Bullet list", List, () => editor.chain().focus().toggleBulletList().run(), editor.isActive("bulletList"))}
          {button("Ordered list", ListOrdered, () => editor.chain().focus().toggleOrderedList().run(), editor.isActive("orderedList"))}
          {button("Blockquote", Quote, () => editor.chain().focus().toggleBlockquote().run(), editor.isActive("blockquote"))}
          {button("Code block", Code2, () => editor.chain().focus().toggleCodeBlock().run(), editor.isActive("codeBlock"))}
          <Divider />
          {button("Align left", AlignLeft, () => editor.chain().focus().setTextAlign("left").run(), editor.isActive({ textAlign: "left" }))}
          {button("Align center", AlignCenter, () => editor.chain().focus().setTextAlign("center").run(), editor.isActive({ textAlign: "center" }))}
          {button("Align right", AlignRight, () => editor.chain().focus().setTextAlign("right").run(), editor.isActive({ textAlign: "right" }))}
          <Divider />
          {button("Insert link", LinkIcon, setLink, editor.isActive("link"))}
          {button("Insert image", ImagePlus, () => setMediaPickerOpen(true))}
          {button(
            "Insert 3×3 table",
            TableIcon,
            () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
            editor.isActive("table"),
          )}
          {button("Horizontal rule", Minus, () => editor.chain().focus().setHorizontalRule().run())}
          <Divider />
          {button("Undo", Undo2, () => editor.chain().focus().undo().run())}
          {button("Redo", Redo2, () => editor.chain().focus().redo().run())}
        </div>

        <div className="flex items-center gap-1.5">
          {pastingImage && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#dcebea] px-2 py-1 text-[11px] font-semibold text-[#0f5960]">
              <Loader2 size={12} className="animate-spin" /> Uploading image…
            </span>
          )}
          <button
            type="button"
            onClick={() => setPasteModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0f5960]/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0f5960] transition hover:bg-[#dcebea]"
            title="Paste Markdown or HTML cleanly"
          >
            <ClipboardPaste size={13} /> Paste Markdown/HTML
          </button>
          <ToolbarButton
            label={expanded ? "Exit focus mode" : "Focus mode"}
            onClick={() => setExpanded((prev) => !prev)}
            active={expanded}
          >
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </ToolbarButton>
        </div>
      </div>

      {/* Contextual Table Toolbar */}
      {editor.isActive("table") && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#0f5960]/12 bg-[#edf5f4] px-3 py-1.5 text-[11px] font-semibold text-[#123f46]">
          <span className="mr-1 text-[#0f5960]">Table:</span>
          <button
            type="button"
            onClick={() => editor.chain().focus().addRowAfter().run()}
            className="rounded border border-[#0f5960]/20 bg-white px-2 py-0.5 hover:bg-[#dcebea]"
          >
            + Row
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteRow().run()}
            className="rounded border border-[#0f5960]/20 bg-white px-2 py-0.5 hover:bg-[#dcebea]"
          >
            − Row
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().addColumnAfter().run()}
            className="rounded border border-[#0f5960]/20 bg-white px-2 py-0.5 hover:bg-[#dcebea]"
          >
            + Column
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteColumn().run()}
            className="rounded border border-[#0f5960]/20 bg-white px-2 py-0.5 hover:bg-[#dcebea]"
          >
            − Column
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeaderRow().run()}
            className="rounded border border-[#0f5960]/20 bg-white px-2 py-0.5 hover:bg-[#dcebea]"
          >
            Toggle header
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteTable().run()}
            className="ml-auto inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2 py-0.5 text-red-700 hover:bg-red-50"
          >
            <Trash2 size={12} /> Delete table
          </button>
        </div>
      )}

      {/* Editor Surface */}
      <div className={`tiptap-editor bg-white p-4 sm:p-5 ${expanded ? "flex-1 overflow-y-auto" : "min-h-[420px]"}`}>
        <EditorContent editor={editor} />
      </div>

      {/* Footer status */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0f5960]/12 bg-[#f8fbfa] px-4 py-2 text-[11px] text-[#5d7679]">
        <span>Tip: Paste directly (`Ctrl+V`) from ChatGPT, Google Docs, Word, Markdown, or screenshots.</span>
        <span className="font-semibold text-[#123f46] tabular-nums">
          {words} words · {Math.max(1, Math.round(words / 200))} min read
        </span>
      </div>

      {/* Paste Markdown / HTML Modal */}
      {pasteModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#0f5960]/20 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#0f5960]/15 bg-[#f8fbfa] px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-[#123f46]">Paste Markdown or HTML</h3>
                <p className="text-xs text-[#5d7679]">Converts headings, lists, links, tables & code cleanly at cursor position.</p>
              </div>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="rounded-lg p-1.5 text-[#5d7679] hover:bg-[#dcebea] hover:text-[#123f46]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5">
              <textarea
                rows={10}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste Markdown (## Heading, **bold**, - list) or HTML here..."
                className="w-full rounded-xl border border-[#0f5960]/20 bg-white p-3 text-sm text-[#123f46] outline-none focus:border-[#0f5960]"
                autoFocus
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasteModalOpen(false)}
                  className="rounded-lg border border-[#0f5960]/20 px-4 py-2 text-xs font-semibold text-[#36575b] hover:bg-[#edf5f4]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInsertPastedContent}
                  disabled={!pasteText.trim()}
                  className="rounded-lg bg-[#d85e3d] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#b94b31] disabled:opacity-50"
                >
                  Insert into Editor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <MediaPicker
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        title="Insert image into post"
        onSelect={(media) =>
          editor
            .chain()
            .focus()
            .setImage({ src: media.fileUrl, alt: media.altText || media.originalName })
            .run()
        }
      />
    </div>
  );
}
