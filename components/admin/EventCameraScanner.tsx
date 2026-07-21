"use client";

import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import jsQR from "jsqr";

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
        
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        
        timer = window.setInterval(() => {
          if (!videoRef.current || videoRef.current.readyState < 2 || !context) return;
          const video = videoRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          try {
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            if (code && code.data) {
              onCode(code.data);
              setMessage("QR terbaca. Tekan tombol validasi.");
            }
          } catch { /* continue scanning */ }
        }, 500);
      })
      .catch((err) => {
        console.error("Camera access error:", err);
        if (typeof window !== "undefined" && !window.isSecureContext) {
          setMessage("Kamera diblokir karena koneksi HTTP tidak aman. Gunakan domain localhost atau HTTPS.");
        } else {
          setMessage("Kamera tidak dapat diakses. Pastikan izin kamera aktif atau gunakan kode manual.");
        }
      });
    return () => { stopped = true; if (timer) window.clearInterval(timer); stream?.getTracks().forEach((track) => track.stop()); };
  }, [active, onCode]);

  if (!active) return <button type="button" onClick={onOpen} className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-primary-dark text-white"><Camera className="h-10 w-10 text-accent-light" /><span className="mt-3 text-sm font-bold">Aktifkan kamera</span><span className="mt-1 text-xs text-white/45">Atau masukkan kode manual</span></button>;
  return <div className="relative aspect-[4/3] overflow-hidden bg-primary-dark"><video ref={videoRef} muted playsInline className="h-full w-full object-cover" /><div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-accent/80" /><span className="absolute inset-x-4 bottom-4 rounded-full bg-primary-dark/75 px-4 py-2 text-center text-xs font-semibold text-white">{message}</span></div>;
}
