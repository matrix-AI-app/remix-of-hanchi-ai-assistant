import { Routes, Route, Navigate } from "react-router-dom";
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

const App = () => (
  <Routes>
    <Route path="/" element={<Auth />} />
    <Route path="/chat" element={<Index />} />
    <Route path="/auth" element={<Auth />} />
    <Route path="/settings" element={<Settings />} />
    <Route path="/profile" element={<Profile />} />
    <Route path="/prompts" element={<Prompts />} />
    <Route path="/help" element={<Help />} />
    <Route path="/discover" element={<Discover />} />
    <Route path="/custom-gpt" element={<CustomGPT />} />
    <Route path="/projects" element={<Projects />} />
    <Route path="/apps" element={<Apps />} />
    <Route path="/story-studio" element={<StoryStudio />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default App;
