"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
} from "lucide-react";
import { readJson } from "@/components/admin/api";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => String(searchParams.get("token") || "").trim(), [searchParams]);

  const [checkingToken, setCheckingToken] = useState(Boolean(token));
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState(token ? "" : "Reset link is missing or malformed.");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;

    fetch(`/api/admin/reset-password/verify?token=${encodeURIComponent(token)}`, {
      method: "GET",
      credentials: "include",
    })
      .then(async (res) => {
        const data = await readJson(res);
        if (!active) return;
        if (res.ok && data.valid) {
          setTokenValid(true);
        } else {
          setTokenValid(false);
          setTokenError(data.message || "Reset link is invalid or has expired.");
        }
      })
      .catch(() => {
        if (!active) return;
        setTokenValid(false);
        setTokenError("Unable to verify reset link right now.");
      })
      .finally(() => {
        if (active) setCheckingToken(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!PASSWORD_REGEX.test(password)) {
      setFormError(
        "Password must be 8+ characters with uppercase, lowercase, number, and special character (@$!%*?&).",
      );
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          token,
          password,
          confirmPassword,
        }),
      });
      const data = await readJson(res);
      if (!res.ok) {
        setFormError(data.message || "Could not reset password.");
        return;
      }

      setSuccessMessage(data.message || "Password reset successfully. Redirecting to sign in...");
      window.setTimeout(() => router.replace("/admin/login"), 1600);
    } catch {
      setFormError("Network error while resetting password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[400px] rounded-[8px] border border-[#E4E7E5] bg-white p-7 shadow-2xs">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#0F5E63] text-[14px] font-bold text-white">
          K
        </div>
        <div>
          <p className="text-[14px] font-semibold leading-none text-[#17211F]">
            Kraviona Admin
          </p>
          <p className="mt-1 text-[11px] text-[#5C6865]">Set new password</p>
        </div>
      </div>

      {checkingToken ? (
        <div className="flex items-center gap-2 py-8 text-[13px] text-[#5C6865]">
          <Loader2 size={16} className="animate-spin text-[#0F5E63]" />
          <span>Verifying reset link...</span>
        </div>
      ) : !tokenValid ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[12.5px] text-[#991B1B]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{tokenError}</span>
          </div>
          <Link
            href="/admin/forgot-password"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-[#0F5E63] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0B4A4E]"
          >
            Request New Reset Link
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-5">
            <h1 className="text-[18px] font-semibold tracking-tight text-[#17211F]">
              Choose a new password
            </h1>
            <p className="mt-1 text-[13px] text-[#5C6865]">
              Minimum 8 characters including uppercase, lowercase, number, and symbol.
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

          {successMessage && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-[6px] border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2.5 text-[12.5px] text-[#065F46]"
            >
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reset-password"
                className="mb-1.5 block text-[12px] font-medium text-[#17211F]"
              >
                New Password
              </label>
              <div className="relative">
                <LockKeyhole
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#76827F]"
                />
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter strong password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  className="h-9 w-full rounded-[6px] border border-[#E4E7E5] bg-white pl-9 pr-9 text-[14px] text-[#17211F] placeholder:text-[#76827F] focus:border-[#0F5E63] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#76827F] hover:text-[#17211F]"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="mb-1.5 block text-[12px] font-medium text-[#17211F]"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <KeyRound
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#76827F]"
                />
                <input
                  id="reset-confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  className="h-9 w-full rounded-[6px] border border-[#E4E7E5] bg-white pl-9 pr-3 text-[14px] text-[#17211F] placeholder:text-[#76827F] focus:border-[#0F5E63] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || Boolean(successMessage)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[6px] bg-[#0F5E63] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0B4A4E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Resetting password...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </form>
        </>
      )}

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
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8F7] px-4 py-12">
      <Suspense
        fallback={
          <div className="w-full max-w-[400px] rounded-[8px] border border-[#E4E7E5] bg-white p-7 text-[13px] text-[#5C6865] shadow-2xs">
            Loading reset form...
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>

      <p className="mt-6 text-[12px] text-[#76827F]">
        Authorized administrators only · Kraviona Tech Solutions
      </p>
    </div>
  );
}
