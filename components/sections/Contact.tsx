"use client";

import { useState } from "react";
import { MapPin, Mail, Phone, Send, Instagram, Facebook, Youtube, Loader2 } from "lucide-react";
import type { SiteContent } from "@/lib/types";
import { cleanWhatsapp } from "@/lib/whatsapp";

const SOCIAL_ICONS: Record<string, typeof Instagram> = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
};

export default function Contact({
  content,
  initialSent = false,
}: {
  content: SiteContent;
  initialSent?: boolean;
}) {
  const { contact } = content;
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    initialSent ? "sent" : "idle"
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="contact" className="scroll-mt-24 py-20 lg:py-28">
      <div className="container-page grid gap-12 lg:grid-cols-2">
        <div>
          <span className="text-sm font-semibold uppercase tracking-wider text-accent">
            {contact.badge}
          </span>
          <h2 className="mt-3 font-heading text-3xl font-semibold text-primary-dark sm:text-4xl">
            {contact.heading}
          </h2>
          <p className="mt-4 text-ink/70">{contact.description}</p>

          <ul className="mt-8 space-y-4">
            <li className="flex items-center gap-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-ink/80">{contact.address}</span>
            </li>
            <li className="flex items-center gap-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <a
                href={`mailto:${contact.email}`}
                className="cursor-pointer text-ink/80 hover:text-primary"
              >
                {contact.email}
              </a>
            </li>
            <li className="flex items-center gap-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </span>
              <a
                href={`https://wa.me/${cleanWhatsapp(contact.phone)}`}
                className="cursor-pointer text-ink/80 hover:text-primary"
              >
                {contact.phone}
              </a>
            </li>
          </ul>

          <div className="mt-8 flex gap-3">
            {contact.socials.map((s, i) => {
              const SocialIcon = SOCIAL_ICONS[s.platform.toLowerCase()] ?? Mail;
              return (
                <a
                  key={i}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.platform}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-primary/20 text-primary transition-colors duration-200 hover:bg-primary hover:text-white"
                >
                  <SocialIcon className="h-5 w-5" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          action="/api/contact"
          method="post"
          className="rounded-organic border border-primary/10 bg-white/70 p-7 shadow-glass"
        >
          <div className="grid gap-4">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink">
                Nama
              </label>
              <input
                id="name"
                name="name"
                required
                maxLength={120}
                className="w-full rounded-xl border border-primary/20 bg-cream px-4 py-3 text-ink outline-none transition-colors focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                maxLength={200}
                className="w-full rounded-xl border border-primary/20 bg-cream px-4 py-3 text-ink outline-none transition-colors focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="message" className="mb-1.5 block text-sm font-medium text-ink">
                Pesan
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={4}
                maxLength={2000}
                className="w-full resize-none rounded-xl border border-primary/20 bg-cream px-4 py-3 text-ink outline-none transition-colors focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={status === "sending"}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 font-semibold text-white transition-colors duration-200 hover:bg-accent-light disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === "sending" ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-5 w-5" aria-hidden="true" />
              )}
              {status === "sending" ? "Mengirim…" : "Kirim Pesan"}
            </button>

            {status === "sent" && (
              <p role="status" className="text-sm font-medium text-primary">
                Terima kasih! Pesan Anda telah terkirim.
              </p>
            )}
            {status === "error" && (
              <p role="alert" className="text-sm font-medium text-red-600">
                Maaf, terjadi kesalahan. Coba lagi nanti.
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
