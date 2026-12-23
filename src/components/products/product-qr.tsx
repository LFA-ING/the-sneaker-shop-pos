"use client";

import { useEffect, useRef } from "react";
import QRCode from "qrcode";

type Props = {
  sku: string;
  size?: number;
};

export function ProductQRCode({ sku, size = 200 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, sku, {
      width: size,
      margin: 1,
      color: {
        dark: "#0A0A0A",
        light: "#FFFFFF",
      },
    });
  }, [sku, size]);

  return (
    <div className="inline-block bg-white p-3 rounded-lg">
      <canvas ref={canvasRef} />
    </div>
  );
}
