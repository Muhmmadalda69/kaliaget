import { getContent } from "@/lib/content";
import Navbar from "@/components/sections/Navbar";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Features from "@/components/sections/Features";
import Community from "@/components/sections/Community";
import Space from "@/components/sections/Space";
import Gallery from "@/components/sections/Gallery";
import Testimonials from "@/components/sections/Testimonials";
import CTA from "@/components/sections/CTA";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";
import { EventSection } from "@/components/events/EventSection";
import { EventPopup } from "@/components/events/EventPopup";

// Content is CMS-driven; always render the latest from the database.
export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ contact?: string }>;
}) {
  const content = await getContent();
  const sp = await searchParams;
  const contactSent = sp.contact === "sent";

  return (
    <>
      <Navbar content={content} />
      <main>
        <Hero content={content} />
        <About content={content} />
        <Features content={content} />
        <Community content={content} />
        <Space content={content} />
        <EventSection />
        <Gallery content={content} />
        <Testimonials content={content} />
        <CTA content={content} />
        <Contact content={content} initialSent={contactSent} />
      </main>
      <Footer content={content} />
      <EventPopup />
    </>
  );
}
