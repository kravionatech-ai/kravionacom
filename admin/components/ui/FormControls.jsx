"use client";

import { forwardRef } from "react";

const BUTTON_VARIANTS = {
  primary:
    "border border-[#0F5E63] bg-[#0F5E63] text-white hover:border-[#0B4A4E] hover:bg-[#0B4A4E]",
  secondary:
    "border border-[#E4E7E5] bg-white text-[#17211F] hover:border-[#CFD5D2] hover:bg-[#F7F8F7]",
  ghost:
    "border border-transparent bg-transparent text-[#5C6865] hover:bg-[#F2F4F3] hover:text-[#17211F]",
  danger:
    "border border-[#B91C1C] bg-[#B91C1C] text-white hover:border-[#991B1B] hover:bg-[#991B1B]",
  "danger-subtle":
    "border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]",
  newPost:
    "border border-[#C9502F] bg-[#C9502F] text-white hover:border-[#AF4224] hover:bg-[#AF4224]",
};

const BUTTON_SIZES = {
  sm: "h-8 px-2.5 text-[12px]",
  md: "h-9 px-3.5 text-[13px]",
  lg: "h-10 px-4 text-[14px]",
};

export const Button = forwardRef(function Button(
  {
    variant = "secondary",
    size = "md",
    type = "button",
    className = "",
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[6px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.secondary} ${BUTTON_SIZES[size] || BUTTON_SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

const controlBase =
  "rounded-[6px] border border-[#E4E7E5] bg-white text-[14px] text-[#17211F] placeholder:text-[#76827F] transition-colors focus:border-[#0F5E63] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F2F4F3] disabled:text-[#5C6865]";

function controlWidth(className = "") {
  return /(?:^|\s)w-/.test(className) ? "" : "w-full";
}

export const Input = forwardRef(function Input(
  { className = "", error = false, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={`${controlBase} ${controlWidth(className)} h-9 px-3 ${
        error ? "border-[#B91C1C] focus:border-[#B91C1C]" : ""
      } ${className}`}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select(
  { className = "", error = false, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={`${controlBase} ${controlWidth(className)} h-9 px-2.5 ${
        error ? "border-[#B91C1C] focus:border-[#B91C1C]" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea(
  { className = "", error = false, rows = 3, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`${controlBase} ${controlWidth(className)} resize-y px-3 py-2 ${
        error ? "border-[#B91C1C] focus:border-[#B91C1C]" : ""
      } ${className}`}
      {...props}
    />
  );
});

export function Field({
  label,
  hint,
  error,
  required = false,
  htmlFor,
  className = "",
  children,
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={htmlFor}
            className="text-[12px] font-medium text-[#17211F]"
          >
            {label}
            {required && <span className="ml-0.5 text-[#B91C1C]">*</span>}
          </label>
          {hint && <span className="text-[12px] text-[#5C6865]">{hint}</span>}
        </div>
      )}
      {children}
      {error && <p className="text-[12px] text-[#B91C1C]">{error}</p>}
    </div>
  );
}

export function Panel({ title, description, action, className = "", bodyClassName = "", children }) {
  return (
    <section
      className={`rounded-[14px] border border-[#E5E9F0] bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)] ${className}`}
    >
      {(title || description || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F6] px-5 py-3.5">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[14px] font-semibold text-[#17211F]">{title}</h2>
            )}
            {description && (
              <p className="mt-0.5 text-[12px] text-[#5C6865]">{description}</p>
            )}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}