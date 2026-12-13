"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  X,
  Send,
  ExternalLink,
  User,
  Maximize2,
  Minimize2,
  CheckCircle2,
  BookOpen,
  Briefcase,
  RotateCcw,
  Plus,
  Compass,
  CreditCard,
  Edit3,
  FileText,
} from "lucide-react";
import { KravionaRobotIcon } from "@/components/Common/KravionaRobotIcon";

const QUICK_PROMPTS = [
  "What services do you offer?",
  "How much does a website or MVP cost?",
  "How do you fix Technical SEO?",
  "How can I contact the team?",
];

function TypewriterMessage({ text, animate = false, renderFormattedText }) {
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shouldAnimate = animate && !reducedMotion;
  const [visibleCount, setVisibleCount] = useState(shouldAnimate ? 0 : text.length);

  useEffect(() => {
    if (!shouldAnimate) return;
    let idx = 0;
    const step = Math.max(3, Math.ceil(text.length / 55));
    const timer = setInterval(() => {
      idx += step;
      if (idx >= text.length) {
        setVisibleCount(text.length);
        clearInterval(timer);
      } else {
        setVisibleCount(idx);
      }
    }, 16);

    return () => clearInterval(timer);
  }, [text, shouldAnimate]);

  const displayed = shouldAnimate && visibleCount < text.length ? text.slice(0, visibleCount) : text;
  const isAnimating = shouldAnimate && visibleCount < text.length;
  return (
    <>
      {renderFormattedText(displayed)}
      {isAnimating && (
        <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#0F5960] animate-pulse align-middle" />
      )}
    </>
  );
}

export default function AssistantChatPanel({
  isOpen = false,
  onClose = () => {},
  messages = [],
  onSendMessage = () => {},
  isLoading = false,
  onNewChat = () => {},
  onReadPage = () => {},
  onSummarizePage = () => {},
  activeFormField = null,
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [welcomeCharCount, setWelcomeCharCount] = useState(0);
  const [isTypingWelcome, setIsTypingWelcome] = useState(false);
  const welcomeTypingTimerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const welcomeMessage = messages.find((m) => m.id === "welcome-msg");
  const fullWelcomeText = welcomeMessage ? welcomeMessage.text : "";

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const syncTextareaHeight = useCallback((el) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 92)}px`;
  }, []);

  const startWelcomeTyping = useCallback(() => {
    if (!fullWelcomeText) return;
    if (welcomeTypingTimerRef.current) clearInterval(welcomeTypingTimerRef.current);
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setWelcomeCharCount(fullWelcomeText.length);
      setIsTypingWelcome(false);
      return;
    }
    setWelcomeCharCount(0);
    setIsTypingWelcome(true);
    let charIdx = 0;
    welcomeTypingTimerRef.current = setInterval(() => {
      charIdx += 2;
      if (charIdx <= fullWelcomeText.length) {
        setWelcomeCharCount(charIdx);
      } else {
        setWelcomeCharCount(fullWelcomeText.length);
        setIsTypingWelcome(false);
        clearInterval(welcomeTypingTimerRef.current);
      }
    }, 14);
  }, [fullWelcomeText]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        if (messages.length === 1 && messages[0].id === "welcome-msg") {
          startWelcomeTyping();
        } else {
          setWelcomeCharCount(fullWelcomeText.length);
          setIsTypingWelcome(false);
        }
        textareaRef.current?.focus();
        scrollToBottom();
      }, 50);
      return () => clearTimeout(timer);
    } else if (welcomeTypingTimerRef.current) {
      clearInterval(welcomeTypingTimerRef.current);
    }
  }, [isOpen, messages, fullWelcomeText.length, startWelcomeTyping, scrollToBottom]);

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [isOpen, messages, isLoading, welcomeCharCount, scrollToBottom]);

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [isOpen, onClose]);

  const handleSend = (overrideText) => {
    const text = String(overrideText ?? inputValue).trim();
    if (!text || isLoading) return;
    if (isTypingWelcome) {
      clearInterval(welcomeTypingTimerRef.current);
      setWelcomeCharCount(fullWelcomeText.length);
      setIsTypingWelcome(false);
    }
    onSendMessage(text);
    if (overrideText === undefined) {
      setInputValue("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderFormattedText = useCallback((content) => {
    if (!content) return null;
    const lines = content.split("\n");
    return lines.map((line, lineIdx) => {
      const isHeader = /^#{1,6}\s+/.test(line);
      const isBullet = /^[•\-*]\s+/.test(line.trim());
      const cleanLine = line.replace(/^#{1,6}\s+/, "").replace(/^[•\-*]\s+/, "");

      const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
      const parts = [];
      let lastIndex = 0;
      let match;
      while ((match = linkRegex.exec(cleanLine)) !== null) {
        if (match.index > lastIndex) parts.push(cleanLine.substring(lastIndex, match.index));
        const linkText = match[1];
        const linkUrl = match[2];
        const isInternal = linkUrl.startsWith("/") && !linkUrl.startsWith("//");
        parts.push(
          isInternal ? (
            <Link key={`link-${lineIdx}-${match.index}`} href={linkUrl} className="inline-flex items-center gap-0.5 font-semibold text-[#0f5960] hover:text-[#C85A3C] underline decoration-[#0f5960]/30 hover:decoration-[#C85A3C] transition-colors">
              {linkText}
              <ExternalLink className="w-2.5 h-2.5 inline opacity-75" />
            </Link>
          ) : (
            <a key={`link-${lineIdx}-${match.index}`} href={linkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-[#0f5960] hover:text-[#C85A3C] underline decoration-[#0f5960]/30 hover:decoration-[#C85A3C] transition-colors">
              {linkText}
              <ExternalLink className="w-2.5 h-2.5 inline opacity-75" />
            </a>
          )
        );
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < cleanLine.length) parts.push(cleanLine.substring(lastIndex));

      const formattedParts = parts.map((part, partIdx) => {
        if (typeof part !== "string") return part;
        const boldRegex = /\*\*([^*]+)\*\*/g;
        const subParts = [];
        let subLast = 0;
        let bMatch;
        while ((bMatch = boldRegex.exec(part)) !== null) {
          if (bMatch.index > subLast) subParts.push(part.substring(subLast, bMatch.index));
          subParts.push(<strong key={`b-${lineIdx}-${partIdx}-${bMatch.index}`} className="font-semibold text-slate-900">{bMatch[1]}</strong>);
          subLast = bMatch.index + bMatch[0].length;
        }
        if (subLast < part.length) subParts.push(part.substring(subLast));
        return <React.Fragment key={`p-${partIdx}`}>{subParts}</React.Fragment>;
      });

      if (!line.trim()) return <div key={`empty-${lineIdx}`} className="h-1.5" />;

      return (
        <div key={`line-${lineIdx}`} className={`flex items-start gap-2 ${lineIdx > 0 ? "mt-1" : ""} ${isHeader ? "font-semibold text-slate-900 text-xs mt-2" : ""}`}>
          {isBullet && <span className="inline-block mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C85A3C]" />}
          <div className="flex-1 leading-relaxed">{formattedParts}</div>
        </div>
      );
    });
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed z-[70] flex flex-col bg-white shadow-[0_24px_60px_rgba(15,45,52,0.28)] border border-[#0F5960]/15 overflow-hidden transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 ${
        isExpanded
          ? "inset-3 sm:inset-auto sm:bottom-20 sm:right-6 sm:w-[540px] sm:max-w-[calc(100vw-2.5rem)] sm:h-[min(640px,calc(100dvh-6rem))] rounded-3xl"
          : "inset-x-3 bottom-20 top-16 sm:top-auto sm:bottom-20 sm:right-6 sm:inset-x-auto sm:w-[400px] sm:max-w-[calc(100vw-2.5rem)] sm:h-[min(540px,calc(100dvh-6rem))] rounded-3xl"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Kraviona AI Assistant"
    >
      {/* Clean Single-Row Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-[#132B31] via-[#1A3840] to-[#0F5960] text-white select-none border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/20 shadow-sm">
            <KravionaRobotIcon variant="dark" className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-[13.5px] font-bold tracking-tight text-white">
                Kraviona AI
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300 border border-emerald-400/25 shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            </div>
            <p className="truncate text-[10.5px] text-teal-100/80 leading-tight mt-0.5">
              Robot Engineering &amp; SEO Guide
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={startWelcomeTyping}
            title="Replay greeting"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-teal-100 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Replay greeting"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#F28C5E]" />
          </button>
          <button
            type="button"
            onClick={() => { onNewChat(); startWelcomeTyping(); }}
            title="New chat"
            className="inline-flex h-8 items-center gap-1 rounded-xl bg-white/10 px-2.5 text-[11px] font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap"
            aria-label="New chat"
          >
            <Plus className="w-3.5 h-3.5 text-[#F28C5E]" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? "Collapse" : "Expand"}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-xl text-teal-100 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Toggle window size"
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-teal-100 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close AI assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollbar-free Wrapping Quick Action Pills */}
      <div className="shrink-0 px-3.5 py-2.5 bg-[#F4F8F9] border-b border-[#0F5960]/10 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#1A3840]">
        <button
          type="button"
          onClick={onReadPage}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#0F5960]/15 hover:border-[#0F5960]/40 hover:bg-[#EAF3F5] hover:text-[#0F5960] transition-colors shadow-2xs"
        >
          <BookOpen className="w-3 h-3 text-[#0F5960]" />
          <span>Explain Page</span>
        </button>
        <button
          type="button"
          onClick={onSummarizePage}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#0F5960]/15 hover:border-[#C85A3C]/40 hover:bg-[#FFF2ED] hover:text-[#C85A3C] transition-colors shadow-2xs"
        >
          <FileText className="w-3 h-3 text-[#C85A3C]" />
          <span>Summarize</span>
        </button>
        <button
          type="button"
          onClick={() => handleSend("What services do you offer?")}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#0F5960]/15 hover:border-[#0F5960]/40 hover:bg-[#EAF3F5] hover:text-[#0F5960] transition-colors shadow-2xs"
        >
          <Briefcase className="w-3 h-3 text-[#0F5960]" />
          <span>Services</span>
        </button>
        <button
          type="button"
          onClick={() => handleSend("Tell me about your AI workflow automation and chatbot solutions.")}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#0F5960]/15 hover:border-[#0F5960]/40 hover:bg-[#EAF3F5] hover:text-[#0F5960] transition-colors shadow-2xs"
        >
          <Compass className="w-3 h-3 text-[#0F5960]" />
          <span>AI Automation</span>
        </button>
        <button
          type="button"
          onClick={() => handleSend("What are your pricing plans?")}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#0F5960]/15 hover:border-[#C85A3C]/40 hover:bg-[#FFF2ED] hover:text-[#C85A3C] transition-colors shadow-2xs"
        >
          <CreditCard className="w-3 h-3 text-[#C85A3C]" />
          <span>Pricing</span>
        </button>

        {activeFormField && (
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px]">
            <Edit3 className="w-3 h-3 text-amber-600" />
            <span>Guiding: {activeFormField.labelText}</span>
          </div>
        )}
      </div>

      {/* Messages Feed with Clean Subtle Scrollbar */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F8FAFB] [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300/80">
        {messages.map((msg) => {
          const isWelcome = msg.id === "welcome-msg";
          const welcomeText = isWelcome && isTypingWelcome ? msg.text.slice(0, welcomeCharCount) : msg.text;

          return (
            <div key={msg.id} className={`flex gap-2.5 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
              {msg.sender === "bot" && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#1A3840] shadow-xs mt-0.5">
                  <KravionaRobotIcon variant="dark" className="w-4.5 h-4.5" />
                </div>
              )}

              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                msg.sender === "user"
                  ? "bg-[#1A3840] text-white rounded-br-sm shadow-sm"
                  : msg.isError
                  ? "bg-red-50 text-red-700 border border-red-200 rounded-bl-sm shadow-xs"
                  : "bg-white text-slate-800 border border-slate-200/90 rounded-bl-sm shadow-xs"
              }`}>
                <div className="break-words space-y-1">
                  {msg.sender === "user" ? (
                    msg.text
                  ) : isWelcome ? (
                    <>
                      {renderFormattedText(welcomeText)}
                      {isTypingWelcome && <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#0f5960] animate-pulse align-middle" />}
                    </>
                  ) : (
                    <TypewriterMessage text={msg.text} animate={Boolean(msg.isNew)} renderFormattedText={renderFormattedText} />
                  )}
                </div>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                    <span className="text-[9.5px] text-slate-400 w-full font-bold uppercase tracking-wider flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Helpful Links
                    </span>
                    {msg.sources.map((src, idx) => (
                      <Link
                        key={`src-${idx}`}
                        href={src.url}
                        onClick={onClose}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold bg-[#F4F8F9] hover:bg-[#EAF3F5] text-[#0F5960] border border-[#0F5960]/15 hover:border-[#0F5960]/35 px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>{src.title}</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                      </Link>
                    ))}
                  </div>
                )}

                <div className={`mt-1.5 flex items-center justify-end text-[9.5px] font-medium ${msg.sender === "user" ? "text-teal-100/70" : "text-slate-400"}`}>
                  <span>{msg.timestamp}</span>
                </div>
              </div>

              {msg.sender === "user" && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#1A3840] text-white shadow-xs mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {messages.length === 1 && !isLoading && (
          <div className="pt-1 flex flex-wrap gap-1.5 pl-9">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="text-left text-[11px] font-medium text-[#0f5960] bg-[#EAF3F5] hover:bg-[#dcecef] border border-[#0F5960]/15 rounded-xl px-3 py-1.5 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {isLoading && (
          <div className="flex gap-2.5 justify-start items-center">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#1A3840] shadow-xs">
              <KravionaRobotIcon variant="dark" className="w-4.5 h-4.5" />
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-xs flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0f5960] animate-bounce" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#C85A3C] animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="h-1.5 w-1.5 rounded-full bg-[#0f5960] animate-bounce" style={{ animationDelay: "300ms" }} />
              <span className="text-[11px] text-slate-500 font-medium ml-1.5">Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Separated Pill Composer — zero inner focus outline, zero clipped footer */}
      <div className="shrink-0 px-3.5 pt-2.5 pb-3 bg-white border-t border-slate-200/90">
        <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-[#0F5960] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0F5960]/15 transition-all">
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              syncTextareaHeight(e.target);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask about services, SEO, or pricing..."
            maxLength={600}
            disabled={isLoading}
            style={{ outline: "none", boxShadow: "none" }}
            className="flex-1 min-w-0 border-0 bg-transparent py-1 text-[12.5px] leading-5 text-slate-900 placeholder:text-slate-400 outline-none focus:outline-none focus-visible:outline-none focus:ring-0 resize-none max-h-[92px] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!inputValue.trim() || isLoading}
            aria-label="Send message"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#C85A3C] hover:bg-[#B04D31] text-white disabled:opacity-35 disabled:hover:bg-[#C85A3C] transition-all shadow-xs"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-1 text-[9.5px] text-slate-400">
          <span>Kraviona AI • English / Hinglish</span>
          <span>Enter to send</span>
        </div>
      </div>
    </div>
  );
}
