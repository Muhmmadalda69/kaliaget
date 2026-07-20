import { Leaf } from "lucide-react";
import type { SiteContent } from "@/lib/types";

export default function Footer({ content }: { content: SiteContent }) {
  const { footer, site } = content;
  const year = 2026;
  const hrefFor = (href: string) => {
    if (href === "#booking") return "/booking";
    if (href.startsWith("#")) return `/${href}`;
    return href;
  };

  return (
    <footer className="bg-primary-dark text-white/80">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary-dark">
                <img src="/img/logo.jpeg" alt="Kaliaget" className="h-full w-full rounded-full object-cover" />
              </span>
              <span className="font-heading text-lg font-semibold text-white">
                {site.name}
              </span>
            </div>
            <p className="mt-4 max-w-sm leading-relaxed text-white/70">
              {footer.description}
            </p>
          </div>

          {footer.columns.map((col, ci) => (
            <div key={ci}>
              <h3 className="font-heading text-base font-semibold text-white">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2">
                {col.links.map((link, i) => (
                  <li key={`${link.label}-${i}`}>
                    <a
                      href={hrefFor(link.href)}
                      className="cursor-pointer text-sm text-white/70 transition-colors duration-200 hover:text-accent-light"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-center text-sm text-white/60">
          © {year} {footer.copyright}
        </div>
      </div>
    </footer>
  );
}
