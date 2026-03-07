import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import Prompts from "./pages/Prompts";
import Help from "./pages/Help";
import Discover from "./pages/Discover";
import CustomGPT from "./pages/CustomGPT";
import NotFound from "./pages/NotFound";
import Projects from "./pages/Projects";
import Apps from "./pages/Apps";
import StoryStudio from "./pages/StoryStudio";
import Gallery from "./pages/Gallery";
import WhatsNew from "./pages/WhatsNew";
import StickerStudio from "./pages/StickerStudio";
import SharedChat from "./pages/SharedChat";

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const pageTransition = {
  type: "tween" as const,
  ease: "easeInOut" as const,
  duration: 0.25,
};

const AnimatedPage = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    variants={pageVariants}
    initial="initial"
    animate="animate"
    exit="exit"
    transition={pageTransition}
    className="h-full"
  >
    {children}
  </motion.div>
);

const App = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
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
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

export default App;
