import { z } from "zod";

// Reusable primitives
const link = z.object({ label: z.string(), href: z.string() }).passthrough();
const stat = z.object({ value: z.string(), label: z.string() }).passthrough();
const iconItem = z
  .object({
    icon: z.string(),
    title: z.string(),
    description: z.string(),
    image: z.string().optional(),
  })
  .passthrough();

// The content schema is deliberately permissive (.passthrough()) so the CMS can
// grow sections without breaking saves, while still rejecting non-objects and
// grossly malformed payloads.
export const contentSchema = z
  .object({
    site: z.object({}).passthrough(),
    nav: z.object({ links: z.array(link), cta: link }).passthrough(),
    hero: z
      .object({
        title: z.string(),
        description: z.string(),
        primaryCta: link,
        secondaryCta: link,
        stats: z.array(stat),
      })
      .passthrough(),
    about: z.object({ paragraphs: z.array(z.string()) }).passthrough(),
    features: z.object({ items: z.array(iconItem) }).passthrough(),
    community: z.object({ stats: z.array(stat) }).passthrough(),
    space: z.object({ activities: z.array(iconItem) }).passthrough(),
    gallery: z
      .object({
        images: z.array(
          z.object({ src: z.string(), alt: z.string() }).passthrough()
        ),
      })
      .passthrough(),
    testimonials: z.object({}).passthrough(),
    cta: z.object({}).passthrough(),
    contact: z.object({}).passthrough(),
    footer: z.object({}).passthrough(),
  })
  .passthrough();

export const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(200),
});
