import Image from "next/image";
import { Check } from "lucide-react";
import type { SiteContent } from "@/lib/types";

export default function About({ content }: { content: SiteContent }) {
  const { about } = content;
  return (
    <section id="about" className="scroll-mt-24 py-20 lg:py-28">
      <div className="container-page grid items-center gap-12 lg:grid-cols-2">
        <div className="relative">
          <div className="overflow-hidden rounded-organic shadow-natural">
            <Image
              src={about.image}
              alt={about.heading}
              width={1200}
              height={900}
              className="h-full w-full object-cover"
            />
          </div>
          <div
            className="absolute -bottom-6 -right-4 hidden h-24 w-24 rounded-blob bg-accent/80 sm:block"
            aria-hidden="true"
          />
        </div>

        <div>
          <span className="text-sm font-semibold uppercase tracking-wider text-accent">
            {about.badge}
          </span>
          <h2 className="mt-3 text-balance font-heading text-3xl font-semibold text-primary-dark sm:text-4xl">
            {about.heading}
          </h2>
          <div className="mt-5 space-y-4 text-ink/75">
            {about.paragraphs.map((p, i) => (
              <p key={i} className="leading-relaxed">
                {p}
              </p>
            ))}
          </div>

          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {about.points.map((point, i) => (
              <li
                key={i}
                className="rounded-2xl border border-primary/10 bg-white/60 p-4"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-heading text-base font-semibold text-primary-dark">
                  {point.title}
                </h3>
                <p className="mt-1 text-sm text-ink/65">{point.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
