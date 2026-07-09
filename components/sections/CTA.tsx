import { ArrowRight } from "lucide-react";
import type { SiteContent } from "@/lib/types";

export default function CTA({ content }: { content: SiteContent }) {
  const { cta } = content;
  return (
    <section className="py-16">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-organic bg-gradient-to-br from-accent to-accent-light p-10 text-center shadow-natural sm:p-14">
          <div
            className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/20 blur-2xl"
            aria-hidden="true"
          />
          <h2 className="relative text-balance font-heading text-3xl font-semibold text-white sm:text-4xl">
            {cta.heading}
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-white/90">
            {cta.description}
          </p>
          <a
            href={cta.button.href}
            className="group relative mt-8 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-8 py-3.5 font-semibold text-accent transition-transform duration-200 hover:gap-3"
          >
            {cta.button.label}
            <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
          </a>
        </div>
      </div>
    </section>
  );
}
