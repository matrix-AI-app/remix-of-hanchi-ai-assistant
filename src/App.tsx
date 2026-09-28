import { lazy, Suspense, type ComponentType } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

const lazyWithRecovery = (loader: () => Promise<{ default: ComponentType }>) => lazy(async () => {
  try {
    const page = await loader();
    sessionStorage.removeItem("matrix_chunk_reload");
    return page;
  } catch (error) {
    const message = String(error);
    if (/dynamically imported module|loading chunk|importing a module script/i.test(message) && !sessionStorage.getItem("matrix_chunk_reload")) {
      sessionStorage.setItem("matrix_chunk_reload", "1");
      window.location.reload();
      return new Promise<{ default: ComponentType }>(() => {});
    }
    throw error;
  }
});

const Settings = lazyWithRecovery(() => import("./pages/Settings"));
const Profile = lazyWithRecovery(() => import("./pages/Profile"));
const Prompts = lazyWithRecovery(() => import("./pages/Prompts"));
const Help = lazyWithRecovery(() => import("./pages/Help"));
const Discover = lazyWithRecovery(() => import("./pages/Discover"));
const CustomGPT = lazyWithRecovery(() => import("./pages/CustomGPT"));
const Projects = lazyWithRecovery(() => import("./pages/Projects"));
const Apps = lazyWithRecovery(() => import("./pages/Apps"));
const StoryStudio = lazyWithRecovery(() => import("./pages/StoryStudio"));
const Gallery = lazyWithRecovery(() => import("./pages/Gallery"));
const WhatsNew = lazyWithRecovery(() => import("./pages/WhatsNew"));
const StickerStudio = lazyWithRecovery(() => import("./pages/StickerStudio"));
const SharedChat = lazyWithRecovery(() => import("./pages/SharedChat"));
const Collections = lazyWithRecovery(() => import("./pages/Collections"));
const Admin = lazyWithRecovery(() => import("./pages/Admin"));

const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

const pageTransition = {
  type: "tween" as const,
  ease: "easeOut" as const,
  duration: 0.15,
};

const PageFallback = () => (
  <div className="flex h-screen items-center justify-center bg-background">
    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-foreground/20" />
  </div>
);

const AnimatedPage = ({ children }: { children: React.ReactNode }) => (
  <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" transition={pageTransition} className="h-full">
    <Suspense fallback={<PageFallback />}>{children}</Suspense>
  </motion.div>
);

const App = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="popLayout">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Navigate to="/chat" replace />} />
        <Route path="/chat" element={<Index />} />
        <Route path="/auth" element={<AnimatedPage><Auth /></AnimatedPage>} />
        <Route path="/settings" element={<AnimatedPage><Settings /></AnimatedPage>} />
        <Route path="/profile" element={<AnimatedPage><Profile /></AnimatedPage>} />
        <Route path="/prompts" element={<AnimatedPage><Prompts /></AnimatedPage>} />
        <Route path="/help" element={<AnimatedPage><Help /></AnimatedPage>} />
        <Route path="/discover" element={<AnimatedPage><Discover /></AnimatedPage>} />
        <Route path="/custom-gpt" element={<AnimatedPage><CustomGPT /></AnimatedPage>} />
        <Route path="/projects" element={<AnimatedPage><Projects /></AnimatedPage>} />
        <Route path="/apps" element={<AnimatedPage><Apps /></AnimatedPage>} />
        <Route path="/story-studio" element={<AnimatedPage><StoryStudio /></AnimatedPage>} />
        <Route path="/gallery" element={<AnimatedPage><Gallery /></AnimatedPage>} />
        <Route path="/whats-new" element={<AnimatedPage><WhatsNew /></AnimatedPage>} />
        <Route path="/sticker-studio" element={<AnimatedPage><StickerStudio /></AnimatedPage>} />
        <Route path="/shared" element={<AnimatedPage><SharedChat /></AnimatedPage>} />
        <Route path="/collections" element={<AnimatedPage><Collections /></AnimatedPage>} />
        <Route path="/admin" element={<AnimatedPage><Admin /></AnimatedPage>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

export default App;
