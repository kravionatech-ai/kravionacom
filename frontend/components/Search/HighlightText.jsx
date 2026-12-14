"use client";

import React from "react";
import { splitHighlightSegments } from "@/lib/searchApi";

export default function HighlightText({ text = "", terms = [], className = "" }) {
  const segments = splitHighlightSegments(text, terms);
  if (!segments.length) return null;

  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.match ? (
          <mark
            key={`${idx}-${seg.text}`}
            className="rounded-[2px] bg-[#EAF3F5] px-0.5 font-semibold text-[#1A3840]"
          >
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={`${idx}-${seg.text}`}>{seg.text}</React.Fragment>
        ),
      )}
    </span>
  );
}
