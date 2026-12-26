"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import CaptchaBox from "@/components/Common/CaptchaBox";
import { readJson } from "@/components/admin/api";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [captchaState, setCaptchaState] = useState({ token: "", answer: "" });
  const [captchaRefreshTrigger, setCaptchaRefreshTrigger] = useState(0);
  const [formError, setFormError] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!identifier.trim()) {
      setFormError("Please enter your admin email address or username.");
      return;
    }
    if (!captchaState.token || !captchaState.answer.trim()) {
      setFormError("Please solve the security verification challenge.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    setSentMessage("");

    try {
      const res = await fetch("/api/admin/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          identifier: identifier.trim(),
          captchaToken: captchaState.token,
          captchaAnswer: captchaState.answer.trim(),
        }),
      });
      const data = await readJson(res);
      if (!res.ok) {
        setCaptchaRefreshTrigger((prev) => prev + 1);
        setFormError(data.message || "Unable to submit password reset request.");
        return;
      }

      setSentMessage(
        data.message ||
          "If an active admin account matches that email or username, a reset link has been sent.",
      );
      setIdentifier("");
      setCaptchaRefreshTrigger((prev) => prev + 1);
    } catch {
      setCaptchaRefreshTrigger((prev) => prev + 1);
      setFormError("Network error while connecting to the server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8F7] px-4 py-12">
      <div className="w-full max-w-[400px] rounded-[8px] border border-[#E4E7E5] bg-white p-7 shadow-2xs">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#0F5E63] text-[14px] font-bold text-white">
            K
          </div>
          <div>
            <p className="text-[14px] font-semibold leading-none text-[#17211F]">
              Kraviona Admin
            </p>
            <p className="mt-1 text-[11px] text-[#5C6865]">Password recovery</p>
          </div>
        </div>

        <div className="mb-5">
          <h1 className="text-[18px] font-semibold tracking-tight text-[#17211F]">
            Forgot your password?
          </h1>
          <p className="mt-1 text-[13px] text-[#5C6865]">
            Enter your admin email or username to receive a single-use reset link valid for 15 minutes.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[12.5px] text-[#991B1B]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {sentMessage && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-[6px] border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2.5 text-[12.5px] text-[#065F46]"
          >
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
            <span>{sentMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="forgot-identifier"
              className="mb-1.5 block text-[12px] font-medium text-[#17211F]"
            >
              Email or Username
            </label>
            <div className="relative">
              <Mail
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#76827F]"
              />
              <input
                id="forgot-identifier"
                type="text"
                placeholder="admin@kraviona.com or username"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete="username"
                className="h-9 w-full rounded-[6px] border border-[#E4E7E5] bg-white pl-9 pr-3 text-[14px] text-[#17211F] placeholder:text-[#76827F] focus:border-[#0F5E63] focus:outline-none"
              />
            </div>
          </div>

          <CaptchaBox
            onCaptchaChange={setCaptchaState}
            refreshTrigger={captchaRefreshTrigger}
            variant="light"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-[#0F5E63] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0B4A4E] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Sending reset link...</span>
              </>
            ) : (
              <>
                <span>Send Reset Link</span>
                <Send size={14} />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 border-t border-[#E4E7E5] pt-4 text-center">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#0F5E63] hover:text-[#0B4A4E] hover:underline"
          >
            <ArrowLeft size={13} />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>

      <p className="mt-6 text-[12px] text-[#76827F]">
        Authorized administrators only · Kraviona Tech Solutions
      </p>
    </div>
  );
}
