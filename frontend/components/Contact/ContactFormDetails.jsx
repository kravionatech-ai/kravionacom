"use client";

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
} from "lucide-react";
import { API_URL } from "@/utils/api";
import { trackGenerateLead } from "@/lib/analytics";
import CaptchaBox from "@/components/Common/CaptchaBox";

const QUICK_TOPICS = [
  "AI Agents & Automation",
  "Custom Web / SaaS App",
  "MERN Stack Development",
  "Technical SEO & Speed Audit",
  "AI Chatbot Setup",
];

const PLAN_SUBJECTS = {
  starter: "Starter Plan Inquiry (₹25,000+)",
  growth: "Growth Plan Inquiry (₹75,000+)",
  enterprise: "Enterprise Custom Architecture Inquiry",
};

const NEXT_STEPS = [
  {
    step: "01",
    title: "Technical Review",
    text: "Our lead engineer reviews your goals and current stack within 24 hours.",
  },
  {
    step: "02",
    title: "30-Min Discovery Call",
    text: "We align on architecture, milestones, and trade-offs with zero sales fluff.",
  },
  {
    step: "03",
    title: "Clear Scope & Quote",
    text: "You receive a written timeline, milestone breakdown, and fixed estimate.",
  },
];

const ContactFormDetails = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [captchaState, setCaptchaState] = useState({ token: "", answer: "" });
  const [captchaRefreshTrigger, setCaptchaRefreshTrigger] = useState(0);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    subject: "",
    message: "",
    phone: "",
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

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/messages`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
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
            "Thanks for reaching out. Our engineering team will reply within 1 business day.",
          confirmButtonColor: "#C85A3C",
        });
        setFormData({
          firstName: "",
          lastName: "",
          email: "",
          subject: "",
          message: "",
          phone: "",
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
    <section className="relative bg-primary-tint py-10 text-primary md:py-14 font-sans">
      <div className="mx-auto max-w-[1340px] px-6 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 items-stretch">
          {/* Left Side: Direct Channels & Process */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="lg:col-span-5 flex flex-col"
          >
            <span className="inline-block w-fit rounded-full bg-accent-tint px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-accent-dark">
              Direct Engineering Access
            </span>

            <h2 className="mt-4 text-3xl font-extrabold leading-[1.15] text-primary sm:text-4xl">
              Tell us what you&apos;re building or improving.
            </h2>

            <p className="mt-4 text-base leading-relaxed text-brand-muted">
              Whether you are launching an AI product, migrating to Next.js, fixing Core Web Vitals, or automating internal workflows, share your goals and we&apos;ll map out the cleanest technical path.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ContactChannelCard
                icon={Mail}
                label="Email"
                value="contact@kraviona.com"
                href="mailto:contact@kraviona.com"
                hint="Best for project briefs, RFPs & NDAs"
              />
              <ContactChannelCard
                icon={PhoneCall}
                label="Phone"
                value="+91 96085 53167"
                href="tel:+919608553167"
                hint="Mon–Sat, 10:00 AM – 7:00 PM IST"
              />
              <ContactChannelCard
                icon={MessageCircle}
                label="WhatsApp"
                value="Chat on WhatsApp"
                href="https://wa.me/919608553167"
                external
                hint="Fastest for quick scope & timeline checks"
              />
              <ContactChannelCard
                icon={MapPin}
                label="Studio"
                value="East Delhi, Delhi 110092, India"
                href="https://maps.google.com/?q=East+Delhi+110092"
                external
                hint="Working with teams across India & globally"
              />
            </div>

            <div className="mt-5 rounded-2xl border border-primary/15 bg-white/85 p-5 shadow-xs flex-1 flex flex-col justify-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-dark">
                What Happens Next
              </p>
              <div className="mt-4 space-y-4">
                {NEXT_STEPS.map((item) => (
                  <div key={item.step} className="flex items-start gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-tint text-xs font-black text-primary">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-primary">{item.title}</p>
                      <p className="text-xs leading-relaxed text-brand-muted">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right Side: Structured Inquiry Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
            className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-primary/15 bg-white p-6 shadow-card sm:p-8"
          >
            <div className="mb-6">
              <h3 className="text-2xl font-extrabold text-primary">
                Request a Technical Consultation
              </h3>
              <p className="mt-1.5 text-sm text-brand-muted">
                Pick a topic below or describe your project requirements in detail.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {QUICK_TOPICS.map((topic) => {
                  const active = formData.subject === topic;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => handleTopicPick(topic)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? "bg-primary text-white shadow-xs"
                          : "border border-primary/15 bg-surface text-primary hover:border-primary/40 hover:bg-primary-tint"
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  label="First Name *"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="Rohan"
                  required
                />
                <FormInput
                  label="Last Name (Optional)"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Sharma"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  label="Work Email *"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="rohan@company.com"
                  required
                />
                <FormInput
                  label="Phone / WhatsApp (Optional)"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                />
              </div>

              <FormInput
                label="Project Topic *"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="e.g. Custom SaaS MVP, n8n Automation, or Technical SEO Audit"
                required
              />

              <div>
                <label
                  htmlFor="message"
                  className="mb-2 block text-xs font-bold uppercase tracking-wide text-primary/80"
                >
                  Project Details *
                </label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Share your goals, current website URL (if any), and target launch timeline."
                  rows={3}
                  minLength={5}
                  className="w-full resize-none rounded-xl border border-primary/15 bg-surface px-4 py-2.5 text-sm font-medium text-primary outline-none transition-all placeholder-gray-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
                  required
                />
              </div>

              <CaptchaBox
                onCaptchaChange={setCaptchaState}
                refreshTrigger={captchaRefreshTrigger}
                className="pt-1"
              />

              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-brand-sm transition-all ${
                    isSubmitting
                      ? "cursor-not-allowed bg-gray-400 shadow-none"
                      : "bg-accent-dark hover:brightness-95 hover:shadow-md"
                  }`}
                >
                  {isSubmitting ? "Sending..." : "Send Project Inquiry"}
                  {!isSubmitting && <ArrowRight className="h-4 w-4" />}
                </button>

                <a
                  href="https://calendly.com/kravionatech"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary-tint px-5 py-2.5 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Calendar className="h-4 w-4" />
                  Book 30-Min Call
                </a>
              </div>
            </form>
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
      className="mb-2 block text-xs font-bold uppercase tracking-wide text-primary/80"
    >
      {label}
    </label>
    <input
      id={name}
      name={name}
      required={required}
      {...props}
      className="w-full rounded-xl border border-primary/15 bg-surface px-4 py-2.5 text-sm font-medium text-primary outline-none transition-all placeholder-gray-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
    />
  </div>
);

const ContactChannelCard = ({ icon: Icon, label, value, href, hint, external }) => (
  <a
    href={href}
    target={external ? "_blank" : undefined}
    rel={external ? "noopener noreferrer" : undefined}
    className="group flex items-start gap-3 rounded-2xl border border-primary/15 bg-white p-3.5 shadow-xs transition-all hover:border-primary/40 hover:shadow-brand-sm"
  >
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-tint text-primary transition-colors group-hover:bg-primary group-hover:text-white">
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-wider text-brand-muted">
        {label}
      </p>
      <p className="truncate text-sm font-bold text-primary group-hover:text-accent-dark transition-colors">
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-brand-muted">{hint}</p>}
    </div>
  </a>
);

export default ContactFormDetails;
