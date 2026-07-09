import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import Navbar from "@/components/sections/Navbar";
import Booking from "@/components/sections/Booking";
import Footer from "@/components/sections/Footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pinjam Tempat | Kaliaget Organik Farm",
  description: "Cek ketersediaan dan ajukan booking ruang di Kaliaget.",
};

export default async function BookingPage() {
  const content = await getContent();

  return (
    <>
      <Navbar content={content} />
      <main>
        <Booking />
      </main>
      <Footer content={content} />
    </>
  );
}
