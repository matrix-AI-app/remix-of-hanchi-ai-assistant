import { Shimmer } from "./ai-elements/shimmer";

export const ThinkingIndicatorV2 = () => {
  return (
    <div className="flex items-center gap-3 py-2 text-sm text-muted-foreground">
      <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-[10px] font-bold text-primary animate-pulse">M</span>
      <Shimmer className="text-sm" duration={1.8}>Thinking through it</Shimmer>
    </div>
  );
};
