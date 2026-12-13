"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { AlertCircle, ArrowRight, Loader2, LockKeyhole, UserRound } from "lucide-react";
import CaptchaBox from "../../components/CaptchaBox";

async function readJson(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function persistAuthCookies(data) {
  const cookieOptions = "path=/; SameSite=Lax; Max-Age=604800";
  document.cookie = `adminSession=1; ${cookieOptions}`;
  if (data?.accessToken) {
    document.cookie = `accessToken=${data.accessToken}; ${cookieOptions}`;
  }
  if (data?.refreshToken) {
    document.cookie = `refreshToken=${data.refreshToken}; ${cookieOptions}`;
  }
}

export default function AuthPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [captchaState, setCaptchaState] = useState({ token: "", answer: "" });
  const [captchaRefreshTrigger, setCaptchaRefreshTrigger] = useState(0);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const baseurl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

  const handleLogin = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!identifier.trim() || !password) {
      setFormError("Please enter your email or username and password.");
      return;
    }

    if (!captchaState.token || !captchaState.answer) {
      setFormError("Please enter the security verification code.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`${baseurl.replace(/\/+$/, "")}/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          captchaToken: captchaState.token,
          captchaAnswer: captchaState.answer,
        }),
      });
      const data = await readJson(res);

      if (!res.ok) {
        setCaptchaRefreshTrigger((prev) => prev + 1);
        throw new Error(data.message || `Login failed (${res.status})`);
      }

      persistAuthCookies(data);
      toast.success("Signed in successfully.");
      router.replace("/dashboard");
    } catch (error) {
      setCaptchaRefreshTrigger((prev) => prev + 1);
      setFormError(error.message || "Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#F7F8F7] p-4 sm:p-6">
      <div className="w-full max-w-[420px] rounded-[8px] border border-[#E4E7E5] bg-white p-6 sm:p-8">
        <div className="mb-6 border-b border-[#E4E7E5] pb-5">
          <img
            src="/full-logo.webp"
            alt="Kraviona"
            className="h-7 w-auto object-contain"
          />
          <h1 className="mt-4 text-[18px] font-semibold tracking-[-0.01em] text-[#17211F]">
            Sign in to Kraviona Admin
          </h1>
          <p className="mt-1 text-[13px] text-[#5C6865]">
            Enter your administrator credentials to continue.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[13px] text-[#B91C1C]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleLogin}>
          <div>
            <label
              htmlFor="login-identifier"
              className="mb-1.5 block text-[12px] font-medium text-[#17211F]"
            >
              Email or username
            </label>
            <div className="relative">
              <UserRound
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#76827F]"
              />
              <input
                id="login-identifier"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                type="text"
                placeholder="name@kraviona.com"
                name="identifier"
                autoComplete="username"
                className="h-9 w-full rounded-[6px] border border-[#E4E7E5] bg-white pl-9 pr-3 text-[14px] text-[#17211F] placeholder:text-[#76827F] focus:border-[#0F5E63] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-[12px] font-medium text-[#17211F]"
            >
              Password
            </label>
            <div className="relative">
              <LockKeyhole
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#76827F]"
              />
              <input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                className="h-9 w-full rounded-[6px] border border-[#E4E7E5] bg-white pl-9 pr-3 text-[14px] text-[#17211F] placeholder:text-[#76827F] focus:border-[#0F5E63] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3">
            <CaptchaBox
              onCaptchaChange={setCaptchaState}
              refreshTrigger={captchaRefreshTrigger}
            />
          </div>

          <button
            disabled={isSubmitting}
            type="submit"
            className="flex h-9 w-full items-center justify-center gap-2 rounded-[6px] bg-[#0F5E63] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0B4A4E] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign in</span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-[12px] text-[#5C6865]">
          Authorized administrators only.
        </p>
      </div>
    </div>
  );
}