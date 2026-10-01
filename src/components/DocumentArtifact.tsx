import { useMemo, useState } from "react";
import { Check, Copy, Download, FileText, Printer } from "lucide-react";
import { Button } from "./ui/button";
import { MarkdownMessage } from "./MarkdownMessage";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface DocumentArtifactProps {
  content: string;
}

const getTitle = (content: string) => {
  const heading = content.match(/^#{1,2}\s+(.+)$/m)?.[1]?.trim();
  return heading || "Matrix document";
};

const downloadFile = (content: string, name: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

export const isDocumentLike = (content: string) => {
  const hasStructure = /^#{1,3}\s|^```|^\|.+\|$|^\s*[-*]\s/m.test(content);
  return content.length > 900 && hasStructure;
};

export const DocumentArtifact = ({ content }: DocumentArtifactProps) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const title = useMemo(() => getTitle(content), [content]);
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 220));

  const copy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    toast({ title: "Document copied" });
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="my-4 overflow-hidden rounded-2xl border border-border bg-card shadow-md animate-fade-in">
      <div className="flex items-center gap-3 border-b border-border bg-secondary/70 px-4 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
          <FileText size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{words.toLocaleString()} words · {minutes} min read</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={copy} title="Copy document">
            {copied ? <Check size={16} className="text-primary" /> : <Copy size={16} />}
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full" onClick={() => downloadFile(content, `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "matrix-document"}.md`, "text/markdown")} title="Download Markdown">
            <Download size={16} />
          </Button>
          <Button variant="ghost" size="icon" className="hidden h-9 w-9 rounded-full sm:inline-flex" onClick={() => window.print()} title="Print or save PDF">
            <Printer size={16} />
          </Button>
        </div>
      </div>
      <div className="max-h-[28rem] overflow-y-auto px-4 py-4 text-[1rem] leading-7 text-foreground">
        <MarkdownMessage content={content} />
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span>Editable Markdown artifact</span>
        <button className={cn("font-medium text-primary transition-colors hover:text-primary/80")} onClick={() => downloadFile(content, `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "matrix-document"}.txt`, "text/plain")}>Download .txt</button>
      </div>
    </section>
  );
};