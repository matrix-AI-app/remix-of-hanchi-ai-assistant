import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface VoiceWaveformProps {
  isActive: boolean;
  className?: string;
}

export const VoiceWaveform = ({ isActive, className }: VoiceWaveformProps) => {
  const barsRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!isActive || !barsRef.current) return;

    const bars = barsRef.current.children;
    const animate = () => {
      for (let i = 0; i < bars.length; i++) {
        const bar = bars[i] as HTMLElement;
        const h = 20 + Math.random() * 80;
        bar.style.height = `${h}%`;
      }
      frameRef.current = requestAnimationFrame(animate);
    };

    const interval = setInterval(() => {
      frameRef.current = requestAnimationFrame(animate);
    }, 120);

    return () => {
      clearInterval(interval);
      cancelAnimationFrame(frameRef.current);
    };
  }, [isActive]);

  return (
    <div
      ref={barsRef}
      className={cn("flex items-end justify-center gap-[3px] h-8", className)}
    >
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="w-[3px] rounded-full bg-destructive transition-[height] duration-100 ease-out"
          style={{ height: "20%", animationDelay: `${i * 40}ms` }}
        />
      ))}
    </div>
  );
};
