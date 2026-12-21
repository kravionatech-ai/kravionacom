"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Swal from "sweetalert2";
import {
  ArrowRight,
  Calendar,
  Mail,
  MapPin,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";
import { API_URL } from "@/utils/api";
import { trackGenerateLead } from "@/lib/analytics";
import CaptchaBox from "@/components/Common/CaptchaBox";

const QUICK_TOPICS = [
  "AI Agents & Automation",
  "Custom Web / SaaS App",
  "MERN Stack",
  "Technical SEO & Speed",
  "AI Chatbot",
];

const PLAN_SUBJECTS = {
  starter: "Starter Plan Inquiry (₹25,000+)",
  growth: "Growth Plan Inquiry (₹75,000+)",
  enterprise: "Enterprise Custom Architecture Inquiry",
};

const NEXT_STEPS = [
  {
    step: "01",
    title: "Review (<24h)",
    text: "Lead engineer reviews your goals & stack.",
  },
  {
    step: "02",
    title: "30m Discovery",
    text: "Align on architecture & clear milestones.",
  },
  {
    step: "03",
    title: "Fixed Quote",
    text: "Written scope, timeline & upfront estimate.",
  },
];

const ContactFormDetails = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [captchaState, setCaptchaState] = useState({ token: "", answer: "" });
  const [captchaRefreshTrigger, setCaptchaRefreshTrigger] = useState(0);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const plan = (params.get("plan") || "").toLowerCase();
    const topic = params.get("topic") || "";
    const prefill = PLAN_SUBJECTS[plan] || topic;
    if (prefill) {
      const timer = setTimeout(() => {
        setFormData((prev) => (prev.subject ? prev : { ...prev, subject: prefill }));
      }, 0);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleTopicPick = (topic) => {
    setFormData((prev) => ({ ...prev, subject: topic }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!captchaState.token || !captchaState.answer) {
      Swal.fire({
        icon: "warning",
        title: "Security Check Required",
        text: "Please enter the 6-character security code shown below before submitting.",
        confirmButtonColor: "#C85A3C",
      });
      return;
    }

    const parts = formData.fullName.trim().split(/\s+/).filter(Boolean);
    const firstName = parts[0] || "";
    const lastName = parts.slice(1).join(" ");

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/messages`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName,
          lastName,
          name: formData.fullName.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          subject: formData.subject.trim() || "Service Inquiry",
          message: formData.message.trim(),
          captchaToken: captchaState.token,
          captchaAnswer: captchaState.answer,
        }),
      });

      const responseData = await response.json();

      if (response.ok && responseData.success !== false) {
        trackGenerateLead({
          form_location: "contact_form",
          lead_subject: formData.subject.trim() || "Service Inquiry",
        });
        Swal.fire({
          icon: "success",
          title: "Inquiry Received",
          text:
            responseData.message ||
            "Thanks for reaching out. Your inquiry has been sent.",
          confirmButtonColor: "#C85A3C",
        });
        setFormData({
          fullName: "",
          email: "",
          phone: "",
          subject: "",
          message: "",
        });
        setCaptchaRefreshTrigger((prev) => prev + 1);
      } else {
        setCaptchaRefreshTrigger((prev) => prev + 1);
        throw new Error(
          responseData.error ||
            responseData.message ||
            "Unable to send message right now.",
        );
      }
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("Contact form error:", error);
      }
      setCaptchaRefreshTrigger((prev) => prev + 1);
      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text:
          error.message ||
          "Something went wrong. Please email contact@kraviona.com directly.",
        confirmButtonColor: "#C85A3C",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="contact-form"
      className="relative bg-primary-tint py-8 text-primary md:py-10 font-sans"
    >
      <div className="mx-auto max-w-[1340px] px-6 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-9 items-stretch">
          {/* Left Side: Direct Channels & Compact 3-Step Roadmap */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-5 flex flex-col justify-between gap-4"
          >
            <div>
              <span className="inline-block w-fit rounded-full bg-accent-tint px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-accent-dark border border-accent-dark/15">
                Direct Engineering Access
              </span>

              <h2 className="mt-3 text-2xl font-black leading-[1.15] text-primary sm:text-3xl lg:text-4xl">
                Tell us what you&apos;re building or improving.
              </h2>

              <p className="mt-2.5 text-sm leading-relaxed text-brand-muted sm:text-[15px]">
                Launching an AI product, upgrading to Next.js, fixing Core Web Vitals, or automating workflows? Share your goals and get a practical technical plan.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <ContactChannelCard
                  icon={Mail}
                  label="Email"
                  value="contact@kraviona.com"
                  href="mailto:contact@kraviona.com"
                  hint="Briefs, RFPs & NDAs"
                />
                <ContactChannelCard
                  icon={PhoneCall}
                  label="Phone"
                  value="+91 96085 53167"
                  href="tel:+919608553167"
                  hint="Ask about availability"
                />
                <ContactChannelCard
                  icon={MessageCircle}
                  label="WhatsApp"
                  value="Chat on WhatsApp"
                  href="https://wa.me/919608553167"
                  external
                  hint="Quick scope & pricing"
                />
                <ContactChannelCard
                  icon={MapPin}
                  label="Studio"
                  value="East Delhi, 110092"
                  href="https://maps.google.com/?q=East+Delhi+110092"
                  external
                  hint="Delhi NCR & Worldwide"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-primary/15 bg-white/90 p-4 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent-dark">
                What Happens Next
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {NEXT_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="rounded-xl border border-primary/10 bg-primary-tint/55 p-3"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white text-[11px] font-black text-accent-dark shadow-2xs">
                      {item.step}
                    </span>
                    <p className="mt-2 text-xs font-extrabold text-primary">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-brand-muted">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right Side: Highlighted Focal Consultation Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
            style={{ backgroundColor: "#FFFFFF" }}
            className="lg:col-span-7 relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 border-[#0F5960]/25 ring-4 ring-[#E8622A]/12 shadow-[0_22px_55px_rgba(26,56,64,0.16)]"
          >
            {/* Top Accent Highlight Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1A3840] via-[#2D6E7A] to-[#E8622A]" />

            <div className="p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xl font-black text-[#1A3840] sm:text-2xl">
                    Request a Technical Consultation
                  </h3>
                  <p className="mt-0.5 text-xs text-brand-muted sm:text-sm">
                    Select a topic or describe the problem you need to solve.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E8622A]/25 bg-[#FFF2ED] px-3 py-1 text-[11px] font-bold text-[#C85A3C]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Free 30m Scope Review
                </span>
              </div>

              {/* Compact Topic Chips */}
              <div className="mb-4 flex flex-wrap gap-1.5">
                {QUICK_TOPICS.map((topic) => {
                  const active = formData.subject === topic;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => handleTopicPick(topic)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                        active
                          ? "bg-[#E8622A] text-white shadow-xs"
                          : "border border-[#0F5960]/15 bg-[#F4F8F9] text-[#1A3840] hover:border-[#0F5960]/40 hover:bg-[#EAF3F5]"
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormInput
                    label="Full Name *"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Rohan Sharma"
                    required
                  />
                  <FormInput
                    label="Work Email *"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="rohan@company.com"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormInput
                    label="Phone / WhatsApp (Optional)"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                  />
                  <FormInput
                    label="Project Topic *"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="e.g. Custom SaaS MVP, SEO, n8n..."
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[#1A3840]/85"
                  >
                    Project Details *
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Share your goals, website URL (if any), and target launch timeline."
                    rows={2}
                    minLength={5}
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm font-medium text-[#1A3840] outline-none transition-all placeholder-slate-400 focus:border-[#0F5960] focus:bg-white focus:ring-2 focus:ring-[#0F5960]/20"
                    required
                  />
                </div>

                <p className="text-sm text-brand-muted">
                  Describe the task using sample data. Leave out passwords, API keys and customer records.
                  By submitting, you agree we may use your details to respond. Phone is optional. See our <Link className="underline" href="/privacy-policy">privacy policy</Link> for data requests.
                </p>
                <CaptchaBox
                  onCaptchaChange={setCaptchaState}
                  refreshTrigger={captchaRefreshTrigger}
                  className="pt-0.5"
                  inputClassName="!py-2 text-sm"
                />

                <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all ${
                      isSubmitting
                        ? "cursor-not-allowed bg-gray-400 shadow-none"
                        : "bg-gradient-to-r from-[#E8622A] to-[#C85A3C] hover:brightness-105 hover:shadow-lg"
                    }`}
                  >
                    {isSubmitting ? "Sending..." : "Send Project Inquiry"}
                    {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                  </button>

                  <a
                    href="https://calendly.com/kravionatech"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#0F5960]/25 bg-[#F4F8F9] px-4 py-2.5 text-sm font-bold text-[#1A3840] transition-colors hover:bg-[#1A3840] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5960]"
                  >
                    <Calendar className="h-4 w-4 text-[#E8622A]" />
                    Book 30-Min Call
                  </a>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

const FormInput = ({ label, name, required = false, ...props }) => (
  <div>
    <label
      htmlFor={name}
      className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[#1A3840]/85"
    >
      {label}
    </label>
    <input
      id={name}
      name={name}
      required={required}
      {...props}
      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm font-medium text-[#1A3840] outline-none transition-all placeholder-slate-400 focus:border-[#0F5960] focus:bg-white focus:ring-2 focus:ring-[#0F5960]/20"
    />
  </div>
);

const ContactChannelCard = ({ icon: Icon, label, value, href, hint, external }) => (
  <a
    href={href}
    target={external ? "_blank" : undefined}
    rel={external ? "noopener noreferrer" : undefined}
    className="group flex items-start gap-2.5 rounded-2xl border border-primary/15 bg-white p-3 shadow-xs transition-all hover:border-primary/40 hover:shadow-brand-sm"
  >
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-tint text-primary transition-colors group-hover:bg-primary group-hover:text-white">
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-wider text-brand-muted">
        {label}
      </p>
      <p className="truncate text-xs sm:text-sm font-bold text-primary group-hover:text-accent-dark transition-colors">
        {value}
      </p>
      {hint && <p className="mt-0.5 truncate text-[11px] text-brand-muted">{hint}</p>}
    </div>
  </a>
);

export default ContactFormDetails;
