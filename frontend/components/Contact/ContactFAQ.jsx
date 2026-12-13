"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { CONTACT_FAQS } from "@/lib/contactFaqs";

const ContactFAQ = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  const toggleFAQ = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  return (
    <section className="border-t border-primary/10 bg-white py-14 md:py-16 font-sans">
      <div className="mx-auto max-w-4xl px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-accent-dark">
            Common Questions
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
            Frequently Asked{" "}
            <span className="text-accent-dark">Questions</span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-brand-muted sm:text-base">
            Straightforward answers on delivery timelines, confidentiality, payments, and post-launch support.
          </p>
        </div>

        <div className="space-y-3.5">
          {CONTACT_FAQS.map((faq, index) => {
            const isOpen = activeIndex === index;
            return (
              <div
                key={faq.question}
                className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                  isOpen
                    ? "border-primary/40 bg-surface"
                    : "border-primary/15 bg-white hover:border-primary/30"
                }`}
              >
                <h3>
                  <button
                    type="button"
                    onClick={() => toggleFAQ(index)}
                    aria-expanded={isOpen}
                    aria-controls={`contact-faq-answer-${index}`}
                    className="group flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                  >
                    <span
                      className={`text-base sm:text-lg font-bold transition-colors ${
                        isOpen
                          ? "text-accent-dark"
                          : "text-primary group-hover:text-primary-hover"
                      }`}
                    >
                      {faq.question}
                    </span>

                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isOpen
                          ? "bg-accent-dark text-white"
                          : "bg-primary-tint text-primary group-hover:bg-primary group-hover:text-white"
                      }`}
                      aria-hidden="true"
                    >
                      {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                </h3>

                <div
                  id={`contact-faq-answer-${index}`}
                  className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-5 pb-5 sm:px-6 sm:pb-6 text-sm leading-relaxed text-brand-muted">
                      {faq.answer}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ContactFAQ;
