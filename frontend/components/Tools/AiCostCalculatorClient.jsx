"use client";

import React, { useMemo, useState } from "react";
import { Calculator } from "lucide-react";

export default function AiCostCalculatorClient() {
  const [dailyRequests, setDailyRequests] = useState(500);
  const [inputTokens, setInputTokens] = useState(1800);
  const [outputTokens, setOutputTokens] = useState(450);
  const [inputRatePerMillionUsd, setInputRatePerMillionUsd] = useState(0.5);
  const [outputRatePerMillionUsd, setOutputRatePerMillionUsd] = useState(1.5);
  const [cacheHitPercent, setCacheHitPercent] = useState(25);
  const [retryOverheadPercent, setRetryOverheadPercent] = useState(8);
  const [usdToInr, setUsdToInr] = useState(86);

  const summary = useMemo(() => {
    const monthlyRuns = dailyRequests * 30;
    const effectiveRequests = monthlyRuns * (1 + retryOverheadPercent / 100);
    const cacheSavingsFactor = Math.max(0.1, 1 - (cacheHitPercent / 100) * 0.75);

    const monthlyInputTokens = effectiveRequests * inputTokens * cacheSavingsFactor;
    const monthlyOutputTokens = effectiveRequests * outputTokens * (1 - cacheHitPercent / 100);

    const inputCostUsd = (monthlyInputTokens / 1_000_000) * inputRatePerMillionUsd;
    const outputCostUsd = (monthlyOutputTokens / 1_000_000) * outputRatePerMillionUsd;
    const totalUsd = inputCostUsd + outputCostUsd;
    const totalInr = totalUsd * usdToInr;
    const costPerRequestInr = monthlyRuns > 0 ? totalInr / monthlyRuns : 0;

    return {
      monthlyRuns,
      monthlyInputTokens: Math.round(monthlyInputTokens),
      monthlyOutputTokens: Math.round(monthlyOutputTokens),
      totalUsd,
      totalInr,
      costPerRequestInr,
    };
  }, [dailyRequests, inputTokens, outputTokens, inputRatePerMillionUsd, outputRatePerMillionUsd, cacheHitPercent, retryOverheadPercent, usdToInr]);

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7 rounded-3xl border border-primary/15 bg-white p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
          <Calculator className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-black text-dark">Workflow &amp; Token Inputs</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ["Daily Workflow Runs", dailyRequests, setDailyRequests, 1, 1000000, 50],
            ["Avg Input Tokens / Run", inputTokens, setInputTokens, 100, 200000, 100],
            ["Avg Output Tokens / Run", outputTokens, setOutputTokens, 50, 32000, 50],
            ["Input Rate ($ / 1M tokens)", inputRatePerMillionUsd, setInputRatePerMillionUsd, 0.01, 50, 0.05],
            ["Output Rate ($ / 1M tokens)", outputRatePerMillionUsd, setOutputRatePerMillionUsd, 0.01, 150, 0.1],
            ["Exact Response Cache Hit %", cacheHitPercent, setCacheHitPercent, 0, 90, 5],
            ["Retry & Fallback Overhead %", retryOverheadPercent, setRetryOverheadPercent, 0, 50, 1],
            ["FX Rate (INR per 1 USD)", usdToInr, setUsdToInr, 70, 120, 0.5],
          ].map(([label, val, setter, min, max, step]) => (
            <label key={label} className="block rounded-2xl border border-slate-200 bg-surface p-3.5">
              <span className="block text-xs font-bold text-slate-700 mb-1.5">{label}</span>
              <input
                type="number"
                min={min}
                max={max}
                step={step}
                value={val}
                onChange={(e) => setter(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-dark outline-none focus:border-primary"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="lg:col-span-5 rounded-3xl border border-primary/20 bg-dark text-white p-6 sm:p-8 shadow-md flex flex-col justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-light">
            Estimated Monthly Model Usage
          </p>
          <p className="mt-4 text-4xl font-black text-white">
            ${summary.totalUsd.toFixed(2)}{" "}
            <span className="text-lg font-semibold text-white/75">/ month</span>
          </p>
          <p className="mt-1 text-xl font-bold text-accent-light">
            ₹{Math.round(summary.totalInr).toLocaleString("en-IN")} INR / month
          </p>

          <dl className="mt-8 space-y-3 border-t border-white/10 pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-white/75">Monthly Workflow Executions</dt>
              <dd className="font-bold">{summary.monthlyRuns.toLocaleString("en-IN")}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/75">Billed Input Tokens / Month</dt>
              <dd className="font-bold">{summary.monthlyInputTokens.toLocaleString("en-IN")}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/75">Billed Output Tokens / Month</dt>
              <dd className="font-bold">{summary.monthlyOutputTokens.toLocaleString("en-IN")}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/75">Cost per Workflow Run</dt>
              <dd className="font-bold">₹{summary.costPerRequestInr.toFixed(3)}</dd>
            </div>
          </dl>
        </div>

        <p className="mt-6 text-[11px] leading-relaxed text-white/65 border-t border-white/10 pt-4">
          Pure arithmetic estimate from the rates you supply above. Enter your actual LLM provider pricing tier before budgeting production workloads.
        </p>
      </div>
    </div>
  );
}
