import { z } from "zod";

export const ticketSchema = z.object({ id: z.string().optional(), name: z.string().trim().min(1).max(120), price: z.number().min(0), quota: z.number().int().min(1), active: z.boolean().default(true), salesStart: z.coerce.date().nullable().optional(), salesEnd: z.coerce.date().nullable().optional() });

export const eventSchema = z.object({
  title: z.string().trim().min(2).max(160), slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  summary: z.string().trim().min(2).max(300), description: z.string().trim().min(2).max(10000), banner: z.string().trim().min(1).max(1000), bannerAlt: z.string().trim().min(1).max(300),
  location: z.string().trim().min(1).max(200), address: z.string().trim().max(500).default(""), startAt: z.coerce.date(), endAt: z.coerce.date(), registrationStart: z.coerce.date(), registrationEnd: z.coerce.date(),
  pricingMode: z.enum(["free", "paid"]), lifecycle: z.enum(["draft", "published", "closed", "archived"]).default("draft"), featured: z.boolean().default(false), popupEligible: z.boolean().default(false),
  highlights: z.array(z.string().trim().min(1).max(200)).max(12).default([]), contact: z.string().trim().max(200).optional().default(""), terms: z.string().trim().max(5000).optional().default(""), ticketTypes: z.array(ticketSchema).min(1).max(20),
}).superRefine((value, ctx) => {
  if (value.endAt <= value.startAt) ctx.addIssue({ code: "custom", path: ["endAt"], message: "Waktu selesai harus setelah mulai." });
  if (value.registrationEnd <= value.registrationStart) ctx.addIssue({ code: "custom", path: ["registrationEnd"], message: "Periode registrasi tidak valid." });
  if (value.pricingMode === "free" && value.ticketTypes.some((ticket) => ticket.price !== 0)) ctx.addIssue({ code: "custom", path: ["ticketTypes"], message: "Tiket event gratis harus bernilai 0." });
});
