import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import { EventDetail } from "@/components/events/EventDetail";
import { getContent } from "@/lib/content";
import { getPublishedEventBySlug } from "@/lib/event-core";
import type { KaliagetEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = (await getPublishedEventBySlug(slug)) as KaliagetEvent | null;
  return event ? { title: event.title, description: event.summary } : { title: "Event tidak ditemukan" };
}

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = (await getPublishedEventBySlug(slug)) as KaliagetEvent | null;
  if (!event) notFound();
  const content = await getContent();
  return <><Navbar content={content} /><EventDetail event={event} /><Footer content={content} /></>;
}
