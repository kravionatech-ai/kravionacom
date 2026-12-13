"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import RobotCursorFollower from "./RobotCursorFollower";
import AssistantChatPanel from "./AssistantChatPanel";
import AssistantLauncher from "./AssistantLauncher";
import AssistantTextExplainer from "./AssistantTextExplainer";
import { extractPageContext } from "./AssistantPageContext";
import { attachFormObserver } from "./AssistantFormGuide";
import { getFallbackChatResponse } from "@/components/Chatbot/fallbackKnowledge";

const INITIAL_WELCOME = {
  id: "welcome-msg",
  sender: "bot",
  text: `Hi! I'm **Kraviona AI** — your interactive assistant.

Ask me about **Web & App Development**, **AI Automation**, **Technical SEO**, **Pricing**, or ask me to **summarize this page**. How can I help today?`,
  sources: [],
  timestamp: "Just now",
};

export default function KravionaAIAssistant() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [expression, setExpression] = useState("idle");
  const [speechBubble, setSpeechBubble] = useState(null);
  const [overrideGaze, setOverrideGaze] = useState(null);
  const [viseme] = useState(0);
  const [tooltipBounds, setTooltipBounds] = useState(null);

  const [messages, setMessages] = useState([INITIAL_WELCOME]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeFormField, setActiveFormField] = useState(null);

  const bubbleTimeoutRef = useRef(null);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const showTemporaryBubble = useCallback((text, durationMs = 4500) => {
    setSpeechBubble(text);
    if (bubbleTimeoutRef.current) clearTimeout(bubbleTimeoutRef.current);
    bubbleTimeoutRef.current = setTimeout(() => {
      setSpeechBubble(null);
    }, durationMs);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 20);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const cleanup = attachFormObserver({
      onFieldFocus: (meta) => {
        setActiveFormField(meta);
        setExpression("curious");
        if (typeof window !== "undefined") {
          const rx = (meta.fieldCenterX - window.innerWidth / 2) / (window.innerWidth / 2);
          const ry = (meta.fieldCenterY - window.innerHeight / 2) / (window.innerHeight / 2);
          setOverrideGaze({ x: rx, y: ry });
        }
        showTemporaryBubble(meta.guidance, 4500);
      },
      onFieldBlur: () => {
        setActiveFormField(null);
        setOverrideGaze(null);
        setExpression("idle");
      },
      onValidationNotice: (msg) => {
        showTemporaryBubble(`Notice: ${msg}`, 4000);
      },
    });

    return () => cleanup();
  }, [mounted, showTemporaryBubble]);

  const handleSendMessage = async (textToSend) => {
    const query = String(textToSend || "").trim();
    if (!query || isLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const currentHistory = messagesRef.current.slice(-6);
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);
    setExpression("thinking");

    const pageContext = extractPageContext();
    let replyText = null;
    let replySources = [];

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          pageContext,
          history: currentHistory,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.reply) {
          replyText = json.data.reply;
          replySources = json.data.sources || [];
        }
      }
    } catch {
      // Fall back cleanly
    }

    if (!replyText) {
      const fallback = getFallbackChatResponse(query, pageContext);
      replyText = fallback.reply;
      replySources = fallback.sources || [];
    }

    const botMsg = {
      id: `bot-${Date.now()}`,
      sender: "bot",
      text: replyText,
      sources: replySources,
      isNew: true,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, botMsg]);
    setIsLoading(false);
    setExpression("happy");
    setTimeout(() => setExpression("idle"), 2500);
  };

  const handleReadPage = () => {
    setIsOpen(true);
    const context = extractPageContext();
    handleSendMessage(`Please explain this page: "${context.h1 || context.title}".`);
  };

  const handleSummarizePage = () => {
    setIsOpen(true);
    const context = extractPageContext();
    handleSendMessage(`Please summarize this page: "${context.h1 || context.title}".`);
  };

  const handleAskFromSelection = (selectedText) => {
    setIsOpen(true);
    handleSendMessage(`Explain "${selectedText}" in the context of this page.`);
  };

  if (!mounted) return null;

  if (pathname && (pathname.startsWith("/admin") || pathname.startsWith("/login"))) {
    return null;
  }

  return (
    <>
      <AssistantTextExplainer
        disabled={isOpen}
        onBoundsChange={setTooltipBounds}
        onAskAdvisor={handleAskFromSelection}
        onActiveChange={(active) => {
          setExpression(active ? "curious" : "idle");
        }}
      />

      <RobotCursorFollower
        expression={expression}
        isSpeaking={false}
        viseme={viseme}
        speechBubble={speechBubble}
        overrideGaze={overrideGaze}
        activeTooltipBounds={tooltipBounds}
        isOpen={isOpen}
        onClick={() => {
          setIsOpen((prev) => !prev);
        }}
      />

      <AssistantLauncher
        isOpen={isOpen}
        onToggle={() => setIsOpen((prev) => !prev)}
      />

      <AssistantChatPanel
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        messages={messages}
        onSendMessage={handleSendMessage}
        isLoading={isLoading}
        onNewChat={() => setMessages([INITIAL_WELCOME])}
        onClearChat={() => setMessages([INITIAL_WELCOME])}
        onReadPage={handleReadPage}
        onSummarizePage={handleSummarizePage}
        activeFormField={activeFormField}
      />
    </>
  );
}