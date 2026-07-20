"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function DemoQr({ value, size = 168 }: { value: string; size?: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#14532D", light: "#FFFFFF" },
    }).then((url) => { if (active) setSrc(url); });
    return () => { active = false; };
  }, [size, value]);
  return src ? (
    <img src={src} width={size} height={size} alt={`QR tiket ${value}`} className="rounded-xl border-[10px] border-white bg-white shadow-sm" />
  ) : (
    <div style={{ width: size, height: size }} className="animate-pulse rounded-xl bg-primary/10" aria-label="Membuat QR tiket" />
  );
}
