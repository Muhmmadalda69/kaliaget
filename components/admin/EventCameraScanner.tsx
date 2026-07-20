"use client";

import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";

export function EventCameraScanner({ active, onOpen, onCode }: { active: boolean; onOpen: () => void; onCode: (value: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState("Arahkan kamera ke QR tiket");

  useEffect(() => {
    if (!active) return;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let stopped = false;
    void navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
      .then(async (nextStream) => {
        if (stopped) { nextStream.getTracks().forEach((track) => track.stop()); return; }
        stream = nextStream;
        if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
        const Detector = (window as any).BarcodeDetector;
        if (!Detector) { setMessage("Pemindaian otomatis tidak didukung browser ini. Gunakan kode manual."); return; }
        const detector = new Detector({ formats: ["qr_code"] });
        timer = window.setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const results = await detector.detect(videoRef.current);
            const value = results?.[0]?.rawValue;
            if (value) { onCode(String(value)); setMessage("QR terbaca. Tekan tombol validasi."); }
          } catch { /* continue scanning */ }
        }, 500);
      })
      .catch(() => setMessage("Kamera tidak dapat diakses. Gunakan kode manual."));
    return () => { stopped = true; if (timer) window.clearInterval(timer); stream?.getTracks().forEach((track) => track.stop()); };
  }, [active, onCode]);

  if (!active) return <button type="button" onClick={onOpen} className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-primary-dark text-white"><Camera className="h-10 w-10 text-accent-light" /><span className="mt-3 text-sm font-bold">Aktifkan kamera</span><span className="mt-1 text-xs text-white/45">Atau masukkan kode manual</span></button>;
  return <div className="relative aspect-[4/3] overflow-hidden bg-primary-dark"><video ref={videoRef} muted playsInline className="h-full w-full object-cover" /><div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-accent/80" /><span className="absolute inset-x-4 bottom-4 rounded-full bg-primary-dark/75 px-4 py-2 text-center text-xs font-semibold text-white">{message}</span></div>;
}
