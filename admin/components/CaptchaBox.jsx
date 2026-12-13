"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RotateCw, ShieldCheck } from "lucide-react";
import { apiUrl } from "./api";

export default function CaptchaBox({
  onCaptchaChange,
  refreshTrigger = 0,
  className = "",
  inputClassName = "",
}) {
  const [captchaData, setCaptchaData] = useState(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  const fetchCaptcha = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError(false);
      setUserAnswer("");
      if (onCaptchaChange) {
        onCaptchaChange({ token: "", answer: "" });
      }

      const res = await fetch(apiUrl(`captcha?t=${Date.now()}`));
      const json = await res.json();

      if (json.success && json.data) {
        setCaptchaData(json.data);
      } else {
        setFetchError(true);
      }
    } catch {
      setFetchError(true);
    } finally {
      setLoading(false);
    }
  }, [onCaptchaChange]);

  useEffect(() => {
    const timer = window.setTimeout(fetchCaptcha, 0);
    return () => window.clearTimeout(timer);
  }, [fetchCaptcha, refreshTrigger]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setUserAnswer(val);
    if (onCaptchaChange && captchaData?.token) {
      onCaptchaChange({
        token: captchaData.token,
        answer: val.trim(),
      });
    }
  };

  return (
    <div className={`space-y-2 select-none ${className}`}>
      <div className="flex items-center justify-between text-[12px] font-medium text-[#17211F]">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0F5E63]" />
          Security verification
        </span>
        <button
          type="button"
          onClick={fetchCaptcha}
          disabled={loading}
          className="inline-flex items-center gap-1 text-[12px] text-[#5C6865] transition-colors hover:text-[#17211F] disabled:opacity-50"
          title="Get a new security challenge"
        >
          <RotateCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="relative flex h-10 w-full min-w-0 items-center justify-center overflow-hidden rounded-[6px] border border-[#E4E7E5] bg-white">
          {loading ? (
            <div className="flex items-center gap-1.5 text-[12px] text-[#5C6865]">
              <RotateCw className="h-3.5 w-3.5 animate-spin text-[#0F5E63]" />
              <span>Loading…</span>
            </div>
          ) : fetchError ? (
            <button
              type="button"
              onClick={fetchCaptcha}
              className="flex items-center gap-1.5 p-1 text-[12px] font-medium text-[#B91C1C] hover:underline"
            >
              <AlertCircle className="h-3.5 w-3.5" />
              Retry challenge
            </button>
          ) : captchaData?.svg ? (
            <div
              className="pointer-events-none flex h-full w-full items-center justify-center"
              dangerouslySetInnerHTML={{ __html: captchaData.svg }}
            />
          ) : (
            <span className="font-mono text-[12px] font-semibold text-[#17211F]">
              {captchaData?.question || "Security Challenge"}
            </span>
          )}
        </div>

        <input
          type="text"
          value={userAnswer}
          onChange={handleInputChange}
          placeholder="Enter code"
          maxLength={10}
          autoComplete="off"
          spellCheck={false}
          className={`h-10 w-full min-w-0 rounded-[6px] border border-[#E4E7E5] bg-white px-3 font-mono text-[13px] font-medium tracking-wider text-[#17211F] placeholder:font-sans placeholder:tracking-normal placeholder:text-[#76827F] focus:border-[#0F5E63] focus:outline-none ${inputClassName}`}
        />
      </div>
    </div>
  );
}