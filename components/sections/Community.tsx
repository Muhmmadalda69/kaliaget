import { ArrowRight, Check } from "lucide-react";
import type { SiteContent } from "@/lib/types";

export default function Community({ content }: { content: SiteContent }) {
  const { community } = content;
  return (
    <section id="community" className="scroll-mt-24 py-20 lg:py-28">
      <div className="container-page">
        <div className="overflow-hidden rounded-organic bg-primary-dark text-white shadow-natural">
          <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-2 lg:items-center lg:p-16">
            <div>
              <span className="text-sm font-semibold uppercase tracking-wider text-accent-light">
                {community.badge}
              </span>
              <h2 className="mt-3 text-balance font-heading text-3xl font-semibold sm:text-4xl">
                {community.heading}
              </h2>
              <p className="mt-4 leading-relaxed text-white/80">
                {community.description}
              </p>

              <ul className="mt-6 space-y-3">
                {community.highlights.map((h, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary/30">
                      <Check className="h-4 w-4 text-secondary" aria-hidden="true" />
                    </span>
                    <span className="text-white/90">{h}</span>
                  </li>
                ))}
              </ul>

              <a
                href={community.cta.href}
                className="group mt-8 inline-flex cursor-pointer items-center gap-2 rounded-full bg-accent px-7 py-3.5 font-semibold text-white transition-colors duration-200 hover:bg-accent-light"
              >
                {community.cta.label}
                <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            </div>

            <dl className="grid grid-cols-3 gap-4">
              {community.stats.map((stat, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-white/10 p-5 text-center backdrop-blur"
                >
                  <dt className="font-heading text-3xl font-semibold text-accent-light">
                    {stat.value}
                  </dt>
                  <dd className="mt-1 text-xs text-white/70 sm:text-sm">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
