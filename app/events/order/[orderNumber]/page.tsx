import type { Metadata } from "next";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import { EventOrderStatus } from "@/components/events/EventOrderStatus";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Status Pesanan Event", robots: { index: false, follow: false } };

export default async function EventOrderPage({ params, searchParams }: { params: Promise<{ orderNumber: string }>; searchParams: Promise<{ token?: string }> }) {
  const { orderNumber } = await params;
  const { token = "" } = await searchParams;
  const content = await getContent();
  return <><Navbar content={content} /><EventOrderStatus orderNumber={orderNumber} initialToken={token} /><Footer content={content} /></>;
}
