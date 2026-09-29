export const ThinkingIndicatorV2 = () => {
  return (
    <div className="flex items-center gap-3 py-2 text-sm text-muted-foreground">
      <div className="flex gap-1.5">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
      <span className="animate-pulse-soft">Thinking through it</span>
    </div>
  );
};
