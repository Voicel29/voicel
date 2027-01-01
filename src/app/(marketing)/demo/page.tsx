import CalendarBookingPublic from "@/components/CalendarBookingPublic";
import { Check, Video, Zap } from "lucide-react";

export default function DemoPage() {
  return (
    <main className="border-t border-white/8 bg-[#0B0D10] px-4 py-14 text-white sm:px-6 lg:px-8 lg:py-20">
      <div className="mx-auto mb-10 max-w-5xl text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#2DD4BF]">
          Live Voicel Demo
        </p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
          See the 1-Tap demo before you buy.
        </h1>
        <div className="mt-5 flex flex-wrap justify-center gap-3 text-xs text-slate-300">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
            <Zap className="h-4 w-4 text-[#2DD4BF]" /> AI Zoe calls in under 15 seconds
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
            <Video className="h-4 w-4 text-[#2DD4BF]" /> 1-Tap browser video
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
            <Check className="h-4 w-4 text-[#2DD4BF]" /> Live Chrome Extractor walkthrough
          </span>
        </div>
      </div>
      <CalendarBookingPublic slug="voicel-demo" demo />
    </main>
  );
}
