import Image from "next/image";
import type { SiteContent } from "@/lib/types";

export default function Gallery({ content }: { content: SiteContent }) {
  const { gallery } = content;
  return (
    <section id="gallery" className="scroll-mt-24 py-20 lg:py-28">
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-accent">
            {gallery.badge}
          </span>
          <h2 className="mt-3 text-balance font-heading text-3xl font-semibold text-primary-dark sm:text-4xl">
            {gallery.heading}
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">
          {gallery.images.map((img, i) => (
            <figure
              key={i}
              className={`group relative overflow-hidden rounded-organic ${
                i % 5 === 0 ? "col-span-2 row-span-2" : ""
              }`}
            >
              <Image
                src={img.src}
                alt={img.alt}
                width={800}
                height={800}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary-dark/70 to-transparent p-4 text-sm font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                {img.alt}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
