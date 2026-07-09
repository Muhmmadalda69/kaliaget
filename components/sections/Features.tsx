import { Icon } from "@/components/Icon";
import type { SiteContent } from "@/lib/types";

export default function Features({ content }: { content: SiteContent }) {
  const { features } = content;
  return (
    <section
      id="features"
      className="scroll-mt-24 bg-white/50 py-20 lg:py-28"
    >
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-accent">
            {features.badge}
          </span>
          <h2 className="mt-3 text-balance font-heading text-3xl font-semibold text-primary-dark sm:text-4xl">
            {features.heading}
          </h2>
          <p className="mt-4 text-ink/70">{features.subheading}</p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.items.map((item, i) => (
            <article
              key={i}
              className="group rounded-organic border border-primary/10 bg-cream p-7 transition-colors duration-200 hover:border-primary/30"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white">
                <Icon name={item.icon} className="h-7 w-7" />
              </span>
              <h3 className="mt-5 font-heading text-xl font-semibold text-primary-dark">
                {item.title}
              </h3>
              <p className="mt-2 leading-relaxed text-ink/70">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
