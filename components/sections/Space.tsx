import Image from "next/image";
import { Icon } from "@/components/Icon";
import type { SiteContent } from "@/lib/types";

export default function Space({ content }: { content: SiteContent }) {
  const { space } = content;
  return (
    <section
      id="space"
      className="scroll-mt-24 bg-primary-dark py-20 text-white lg:py-28"
    >
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-accent-light">
            {space.badge}
          </span>
          <h2 className="mt-3 text-balance font-heading text-3xl font-semibold sm:text-4xl">
            {space.heading}
          </h2>
          <p className="mt-4 text-white/80">{space.description}</p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {space.activities.map((activity, i) => (
            <article
              key={i}
              className="group overflow-hidden rounded-organic bg-white/5 ring-1 ring-white/10 transition-colors duration-200 hover:bg-white/10"
            >
              {activity.image && (
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={activity.image}
                    alt={activity.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/80 to-transparent" />
                </div>
              )}
              <div className="p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/20 text-accent-light">
                  <Icon name={activity.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-heading text-xl font-semibold">
                  {activity.title}
                </h3>
                <p className="mt-2 leading-relaxed text-white/70">
                  {activity.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
