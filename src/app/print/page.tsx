"use client";

import { QRCodeSVG } from "qrcode.react";

const QUIZ_URL = "https://live-quiz-dun.vercel.app";

export default function PrintQrPage() {
  return (
    <main className="min-h-screen bg-white text-black flex flex-col items-center justify-center p-10">
      <div className="flex flex-col items-center text-center space-y-6 max-w-md w-full border-4 border-black rounded-3xl p-10">
        {/* Top UGAP Logo */}
        <img
          src="/ugap-logo.png"
          alt="UGAP Logo"
          className="h-16 object-contain grayscale contrast-125"
        />

        {/* High-contrast B&W QR code with centered logo */}
        <div className="relative flex items-center justify-center p-4 bg-white">
          <QRCodeSVG
            value={QUIZ_URL}
            size={280}
            bgColor="#FFFFFF"
            fgColor="#000000"
            level="H"
            includeMargin={false}
          />
          <div className="absolute flex items-center justify-center w-16 h-16 rounded-full bg-white p-1.5 border-2 border-black">
            <img
              src="/ugap-logo.png"
              alt="UGAP"
              className="w-full h-full object-contain grayscale contrast-125"
            />
          </div>
        </div>

        {/* Clean text below QR */}
        <div className="space-y-1">
          <h1 className="text-4xl font-black tracking-[0.15em]">SCAN ME</h1>
          <p className="text-sm font-bold uppercase tracking-widest text-neutral-700">
            For A Surprise!
          </p>
          <p className="text-lg font-mono font-bold pt-2">
            live-quiz-dun.vercel.app
          </p>
        </div>
      </div>

      {/* Print button (hidden automatically when printing) */}
      <button
        onClick={() => window.print()}
        className="mt-8 px-8 py-3 rounded-full bg-black text-white font-bold print:hidden"
      >
        Print / Save as PDF
      </button>
    </main>
  );
}
