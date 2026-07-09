import { Quote } from "lucide-react";
import type { SiteContent } from "@/lib/types";

export default function Testimonials({ content }: { content: SiteContent }) {
  const { testimonials } = content;
  return (
    <section className="bg-white/50 py-20 lg:py-28">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-accent">
            {testimonials.badge}
          </span>
          <h2 className="mt-3 font-heading text-3xl font-semibold text-primary-dark sm:text-4xl">
            {testimonials.heading}
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.items.map((t, i) => (
            <blockquote
              key={i}
              className="flex flex-col rounded-organic border border-primary/10 bg-cream p-7"
            >
              <Quote className="h-8 w-8 text-accent/60" aria-hidden="true" />
              <p className="mt-4 flex-1 italic leading-relaxed text-ink/80">
                “{t.quote}”
              </p>
              <footer className="mt-6 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/15 font-heading text-lg font-semibold text-primary">
                  {t.name.charAt(0)}
                </span>
                <div>
                  <cite className="not-italic font-semibold text-primary-dark">
                    {t.name}
                  </cite>
                  <p className="text-sm text-ink/60">{t.role}</p>
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
