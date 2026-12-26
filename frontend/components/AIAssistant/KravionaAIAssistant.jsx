"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import AssistantChatPanel from "./AssistantChatPanel";
import AssistantLauncher from "./AssistantLauncher";
import { extractPageContext } from "./AssistantPageContext";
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
  const [messages, setMessages] = useState([INITIAL_WELCOME]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 20);
    return () => clearTimeout(t);
  }, []);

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

  if (!mounted) return null;

  if (pathname && (pathname.startsWith("/admin") || pathname.startsWith("/login"))) {
    return null;
  }

  return (
    <>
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
      />
    </>
  );
}