"use client";

import React from "react";
import { motion } from "framer-motion";
import { MapPin, Clock, ExternalLink } from "lucide-react";

const ContactMap = () => {
  return (
    <section className="relative bg-surface py-12 md:py-14 font-sans">
      <div className="mx-auto max-w-[1340px] px-6 sm:px-8 lg:px-10">
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-primary/15 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent-dark">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary">
                Kraviona Tech Studio — East Delhi, Delhi NCR
              </h2>
              <p className="mt-0.5 flex flex-wrap items-center gap-3 text-sm text-brand-muted">
                <span>East Delhi, Delhi 110092, India</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-accent-dark" />
                  Mon–Sat · 10:00 AM – 7:00 PM IST (Remote Worldwide)
                </span>
              </p>
            </div>
          </div>

          <a
            href="https://maps.google.com/?q=East+Delhi+110092"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-primary/20 bg-primary-tint px-4 py-2.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
          >
            Open in Google Maps
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative h-[360px] w-full overflow-hidden rounded-3xl border border-primary/15 shadow-card md:h-[420px]"
        >
          <iframe
            title="Kraviona Tech Solutions Location in Delhi, India"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d112061.09262723145!2d77.19940381656894!3d28.632731557375252!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390cfd5b347eb62d%3A0x37205b715389640!2sDelhi!5e0!3m2!1sen!2sin!4v1710350000000!5m2!1sen!2sin"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen={false}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="grayscale-[30%] contrast-[1.02] transition-all duration-500 hover:grayscale-0"
          />
        </motion.div>
      </div>
    </section>
  );
};

export default ContactMap;
