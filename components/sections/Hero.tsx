import Image from "next/image";
import { ArrowRight, Sparkles, ShieldCheck, Leaf } from "lucide-react";
import type { SiteContent } from "@/lib/types";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1400&q=80";

export default function Hero({ content }: { content: SiteContent }) {
  const { hero } = content;
  const mainImage = hero.image || FALLBACK_IMAGE;

  return (
    <section
      id="hero"
      className="relative overflow-hidden pt-32 pb-20 lg:pt-40 lg:pb-28"
    >
      {/* Ambient organic background shapes */}
      <div
        className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-secondary/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="container-page grid items-center gap-12 lg:grid-cols-2">
        {/* Left: copy */}
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/60 px-4 py-1.5 text-sm font-medium text-primary-dark">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {hero.badge}
          </span>

          <h1 className="mt-6 text-balance font-heading text-4xl font-semibold leading-tight text-primary-dark sm:text-5xl lg:text-6xl">
            {hero.title}
          </h1>

          <p className="mt-4 text-lg font-medium text-primary">{hero.subtitle}</p>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/75">
            {hero.description}
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href={hero.primaryCta.href}
              className="group inline-flex cursor-pointer items-center gap-2 rounded-full bg-accent px-7 py-3.5 font-semibold text-white shadow-natural transition-colors duration-200 hover:bg-accent-light"
            >
              {hero.primaryCta.label}
              <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
            </a>
            <a
              href={hero.secondaryCta.href}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-primary/30 bg-white/60 px-7 py-3.5 font-semibold text-primary-dark transition-colors duration-200 hover:border-primary hover:bg-primary/5"
            >
              {hero.secondaryCta.label}
            </a>
          </div>

          <dl className="mt-12 grid grid-cols-3 gap-4 border-t border-primary/10 pt-8">
            {hero.stats.map((stat, i) => (
              <div key={i}>
                <dt className="font-heading text-2xl font-semibold text-primary sm:text-3xl">
                  {stat.value}
                </dt>
                <dd className="mt-1 text-xs text-ink/60 sm:text-sm">
                  {stat.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Right: modern photo collage */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          {/* soft blob backdrop */}
          <div
            className="absolute inset-4 -z-10 rounded-blob bg-gradient-to-br from-secondary/40 to-accent/30 blur-2xl"
            aria-hidden="true"
          />

          {/* Main image */}
          <div className="relative aspect-[4/5] overflow-hidden rounded-organic shadow-natural ring-1 ring-primary/10">
            <Image
              src={mainImage}
              alt={hero.imageAlt || "Kebun organik Kaliaget"}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-primary-dark/25 via-transparent to-transparent"
              aria-hidden="true"
            />
          </div>

          {/* Floating "organic" glass card — top left */}
          <div className="absolute -left-3 top-8 flex items-center gap-3 rounded-2xl glass border border-white/60 p-3 pr-4 shadow-glass sm:-left-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-heading text-sm font-semibold leading-tight text-primary-dark">
                {hero.floatingCard?.title || "100% Organik"}
              </p>
              <p className="text-xs text-ink/60">
                {hero.floatingCard?.subtitle || "Tanpa pestisida kimia"}
              </p>
            </div>
          </div>

          {/* Secondary image — bottom right, overlapping */}
          {hero.image2 && (
            <div className="absolute -bottom-6 -right-3 h-32 w-32 overflow-hidden rounded-2xl ring-4 ring-cream shadow-natural sm:-right-6 sm:h-40 sm:w-40">
              <Image
                src={hero.image2}
                alt={hero.image2Alt || "Hasil panen organik"}
                fill
                sizes="160px"
                className="object-cover"
              />
            </div>
          )}

          {/* Small leaf badge — bottom left */}
          <div className="absolute bottom-6 left-4 hidden items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 shadow-glass sm:flex">
            <Leaf className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-xs font-semibold text-primary-dark">
              Segar dari kebun
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
