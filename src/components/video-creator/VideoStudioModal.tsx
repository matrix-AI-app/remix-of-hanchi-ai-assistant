import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Clapperboard, Download, Film, Play, Pause, Share2, Send, SlidersHorizontal } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import videoArtwork from "@/assets/video-motion.jpg";
import { useToast } from "@/hooks/use-toast";

type CameraMove = "Pan left" | "Pan right" | "Zoom in" | "Zoom out" | "Orbit" | "Static";
const cameraMoves: CameraMove[] = ["Pan left", "Pan right", "Zoom in", "Zoom out", "Orbit", "Static"];
const ratios = ["16:9", "9:16", "1:1"] as const;
const styles = ["Photorealistic cinema", "Anime neo-Tokyo", "3D render", "Sci-fi noir"];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPrompt?: string;
  onSendToChat: (prompt: string) => void;
}

export function VideoStudioModal({ open, onOpenChange, initialPrompt = "", onSendToChat }: Props) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [ratio, setRatio] = useState<(typeof ratios)[number]>("16:9");
  const [camera, setCamera] = useState<CameraMove>("Pan right");
  const [style, setStyle] = useState(styles[0]);
  const [intensity, setIntensity] = useState(45);
  const [duration, setDuration] = useState(4);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [recording, setRecording] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const reducedMotion = useReducedMotion();
  const { toast } = useToast();

  useEffect(() => { setPrompt(initialPrompt); }, [initialPrompt]);

  useEffect(() => {
    const image = new Image();
    image.src = videoArtwork;
    image.onload = () => { imageRef.current = image; };
    return () => { imageRef.current = null; };
  }, []);

  const drawFrame = (time: number) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const image = imageRef.current;
    if (!canvas || !context || !image) return;
    const w = canvas.width, h = canvas.height;
    const base = Math.max(w / image.width, h / image.height);
    const strength = intensity / 100;
    const phase = time / duration;
    const scale = base * (1.12 + (camera === "Zoom in" ? phase : camera === "Zoom out" ? 1 - phase : 0) * strength * .3);
    const imageW = image.width * scale, imageH = image.height * scale;
    const offset = (camera === "Pan left" ? -1 : camera === "Pan right" ? 1 : 0) * (phase - .5) * strength * w * .2;
    const orbit = camera === "Orbit" ? Math.sin(phase * Math.PI * 2) * strength * w * .08 : 0;
    context.clearRect(0, 0, w, h);
    context.drawImage(image, (w - imageW) / 2 + offset + orbit, (h - imageH) / 2, imageW, imageH);
  };

  useEffect(() => {
    if (!open) return;
    let frame = 0;
    let last = performance.now();
    let elapsed = progress * duration;
    const tick = (now: number) => {
      if (playing && !reducedMotion) {
        elapsed = (elapsed + Math.min((now - last) / 1000, .1)) % duration;
        setProgress(elapsed / duration);
      }
      last = now;
      drawFrame(elapsed);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [open, playing, duration, camera, intensity, ratio, reducedMotion]);

  const exportPreview = async () => {
    const canvas = canvasRef.current;
    if (!canvas?.captureStream || typeof MediaRecorder === "undefined") {
      toast({ title: "Recording isn't supported on this device", variant: "destructive" });
      return;
    }
    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      toast({ title: "Recording isn't supported on this device", variant: "destructive" });
      return;
    }
    setRecording(true);
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      setRecording(false);
      if (!chunks.length) return;
      const url = URL.createObjectURL(new Blob(chunks, { type: mimeType }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "matrix-motion-preview.webm";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    };
    recorder.onerror = () => { setRecording(false); toast({ title: "Preview recording failed", variant: "destructive" }); };
    recorder.start();
    window.setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, duration * 1000);
  };

  const sendBrief = () => {
    if (!prompt.trim()) return;
    onSendToChat(`Create a detailed cinematic storyboard and shot list for: ${prompt.trim()}. Style: ${style}. Camera: ${camera}. Format: ${ratio}. Duration: ${duration} seconds. Motion intensity: ${intensity}%.`);
    onOpenChange(false);
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="w-[calc(100vw-24px)] max-w-5xl max-h-[92dvh] overflow-y-auto p-0 gap-0 rounded-lg bg-background">
      <div className="px-5 pt-5 pb-4 border-b border-border">
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold"><Clapperboard className="text-primary" /> Video & Motion Studio</DialogTitle>
          <DialogDescription>Design a shot and preview camera movement. AI video rendering is not connected.</DialogDescription>
        </DialogHeader>
      </div>
      <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] gap-0">
        <div className="p-5 space-y-4 min-w-0">
          <div className="flex items-center justify-between text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><Film size={15} /> Motion preview</span><span>{ratio} · {duration}s</span></div>
          <motion.div layout className="relative mx-auto max-h-[42dvh] w-full overflow-hidden rounded-md bg-card border border-border shadow-md" style={{ aspectRatio: ratio.replace(":", "/"), maxWidth: ratio === "9:16" ? 245 : "100%" }}>
            <canvas ref={canvasRef} width={ratio === "9:16" ? 540 : 960} height={ratio === "16:9" ? 540 : ratio === "1:1" ? 960 : 960} className="w-full h-full object-cover" aria-label="Motion preview canvas" />
            <span className="absolute top-3 left-3 rounded-sm bg-background/80 px-2 py-1 text-[10px] font-semibold text-foreground">CONCEPT PREVIEW</span>
          </motion.div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" aria-label={playing ? "Pause preview" : "Play preview"} onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}</Button>
            <input aria-label="Preview position" type="range" min="0" max="100" value={Math.round(progress * 100)} onChange={e => { setPlaying(false); setProgress(Number(e.target.value) / 100); drawFrame(Number(e.target.value) / 100 * duration); }} className="flex-1 accent-primary" />
            <span className="text-xs tabular-nums text-muted-foreground">{(progress * duration).toFixed(1)}s</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportPreview} disabled={recording} className="gap-2"><Download size={15} /> {recording ? "Recording…" : "Download preview"}</Button>
            <Button variant="outline" size="sm" disabled title="MP4 export requires a video generation service" className="gap-2"><Download size={15} /> MP4 unavailable</Button>
            <Button variant="outline" size="sm" disabled title="Share becomes available when video rendering is connected"><Share2 size={15} /> Share video</Button>
          </div>
          <p className="text-xs text-muted-foreground">The downloadable WebM is a camera-motion preview of the concept artwork, not AI-generated footage.</p>
        </div>
        <div className="p-5 border-t md:border-t-0 md:border-l border-border space-y-5">
          <label className="block space-y-2 text-sm font-medium">Your scene
            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="A city at dusk, seen from above…" rows={3} className="mt-2 w-full resize-none rounded-md border border-input bg-card p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30" />
          </label>
          <div className="space-y-2"><span className="text-sm font-medium">Frame</span><div className="flex gap-2">{ratios.map(item => <Button key={item} size="sm" variant={ratio === item ? "default" : "outline"} onClick={() => setRatio(item)} className="flex-1">{item}</Button>)}</div></div>
          <div className="space-y-2"><label htmlFor="camera-move" className="text-sm font-medium">Camera movement</label><select id="camera-move" value={camera} onChange={e => setCamera(e.target.value as CameraMove)} className="w-full h-10 rounded-md border border-input bg-card px-3 text-sm">{cameraMoves.map(item => <option key={item}>{item}</option>)}</select></div>
          <div className="space-y-2"><label htmlFor="video-style" className="text-sm font-medium">Visual style</label><select id="video-style" value={style} onChange={e => setStyle(e.target.value)} className="w-full h-10 rounded-md border border-input bg-card px-3 text-sm">{styles.map(item => <option key={item}>{item}</option>)}</select></div>
          <div className="space-y-3"><div className="flex justify-between text-sm"><span className="flex items-center gap-1.5"><SlidersHorizontal size={15} /> Motion intensity</span><span className="text-muted-foreground">{intensity}%</span></div><Slider value={[intensity]} onValueChange={([value]) => setIntensity(value)} min={0} max={100} step={5} /></div>
          <div className="space-y-3"><div className="flex justify-between text-sm"><span>Duration</span><span className="text-muted-foreground">{duration}s</span></div><Slider value={[duration]} onValueChange={([value]) => setDuration(value)} min={3} max={5} step={1} /></div>
          <Button onClick={sendBrief} disabled={!prompt.trim()} className="w-full gap-2"><Send size={16} /> Send storyboard to chat</Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}