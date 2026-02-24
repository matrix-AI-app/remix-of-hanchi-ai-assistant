import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, Bell, LogOut, ChevronRight, Brain, Trash2, MessageSquare } from "lucide-react";
import { BottomNavBar } from "@/components/BottomNavBar";
import { useToast } from "@/hooks/use-toast";
import { useUserMemory } from "@/hooks/useUserMemory";
import { User } from "@supabase/supabase-js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface UserStats {
  chatCount: number;
  messageCount: number;
}

export default function Profile() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<UserStats>({ chatCount: 0, messageCount: 0 });
  const [loading, setLoading] = useState(true);
  
  const { memories, deleteMemory, loading: memoriesLoading } = useUserMemory(user?.id || null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) {
        navigate("/auth");
        return;
      }
      setUser(session.user);
      loadUserStats(session.user.id);
    });
  }, [navigate]);

  const loadUserStats = async (userId: string) => {
    try {
      const { count: chatCount } = await supabase
        .from("conversations")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId);

      const { data: conversations } = await supabase
        .from("conversations")
        .select("id")
        .eq("user_id", userId);

      let messageCount = 0;
      if (conversations && conversations.length > 0) {
        const { count } = await supabase
          .from("messages")
          .select("*", { count: "exact", head: true })
          .in("conversation_id", conversations.map(c => c.id));
        messageCount = count || 0;
      }

      setStats({
        chatCount: chatCount || 0,
        messageCount,
      });
    } catch (error) {
      console.error("Error loading user stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const handleDeleteMemory = async (memoryId: string) => {
    await deleteMemory(memoryId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground/20" />
      </div>
    );
  }

  const userName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";
  const userAvatar = user?.user_metadata?.avatar_url;

  return (
    <div className="flex flex-col min-h-screen bg-background pb-16 md:pb-0">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/chat")}
            className="h-9 w-9"
          >
            <ArrowLeft size={18} />
          </Button>
          <h1 className="text-lg font-semibold text-foreground">Profile</h1>
        </div>
      </div>
      
      {/* Profile Content */}
      <div className="px-4 py-6 max-w-2xl mx-auto w-full">
        {/* Avatar & Name */}
        <div className="flex flex-col items-center mb-8">
          {userAvatar ? (
            <img 
              src={userAvatar} 
              alt="Profile" 
              className="w-20 h-20 rounded-full border-2 border-border"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center text-foreground text-2xl font-semibold">
              {userName.charAt(0).toUpperCase()}
            </div>
          )}
          
          <h2 className="mt-3 text-xl font-semibold text-foreground">{userName}</h2>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-secondary rounded-lg p-4 text-center">
            <MessageSquare size={18} className="mx-auto mb-1.5 text-muted-foreground" />
            <span className="text-2xl font-semibold text-foreground block">{stats.chatCount}</span>
            <span className="text-muted-foreground text-xs">Conversations</span>
          </div>
          <div className="bg-secondary rounded-lg p-4 text-center">
            <span className="text-lg block mb-1">💬</span>
            <span className="text-2xl font-semibold text-foreground block">{stats.messageCount}</span>
            <span className="text-muted-foreground text-xs">Messages sent</span>
          </div>
        </div>

        {/* Memory Section */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Brain size={18} className="text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">What Matrix AI Remembers</h3>
          </div>
          <div className="bg-background rounded-lg border border-border overflow-hidden">
            {memoriesLoading ? (
              <div className="p-6 text-center text-muted-foreground text-sm">
                Loading memories...
              </div>
            ) : memories.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                <Brain size={24} className="mx-auto mb-2 opacity-40" />
                <p className="text-sm">No memories yet.</p>
                <p className="text-xs">As you chat, Matrix AI will remember important details.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {memories.map((memory) => (
                  <div key={memory.id} className="p-3 flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{memory.memory_key}</p>
                      <p className="text-xs text-muted-foreground truncate">{memory.memory_value}</p>
                      {memory.category && (
                        <span className="inline-block mt-1 text-[10px] bg-secondary text-muted-foreground px-2 py-0.5 rounded">
                          {memory.category}
                        </span>
                      )}
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="shrink-0 h-7 w-7 text-muted-foreground hover:text-destructive">
                          <Trash2 size={14} />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this memory?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Matrix AI will forget "{memory.memory_key}". This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteMemory(memory.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Menu Items */}
        <div className="bg-background rounded-lg border border-border overflow-hidden">
          <button className="w-full p-3.5 flex items-center justify-between hover:bg-secondary transition-colors border-b border-border">
            <div className="flex items-center gap-3 text-foreground text-sm font-medium">
              <Shield size={18} className="text-muted-foreground" /> Security
            </div>
            <ChevronRight size={16} className="text-muted-foreground" />
          </button>
          
          <button 
            onClick={() => navigate("/settings")}
            className="w-full p-3.5 flex items-center justify-between hover:bg-secondary transition-colors border-b border-border"
          >
            <div className="flex items-center gap-3 text-foreground text-sm font-medium">
              <Bell size={18} className="text-muted-foreground" /> Settings
            </div>
            <ChevronRight size={16} className="text-muted-foreground" />
          </button>
          
          <button 
            onClick={handleSignOut}
            className="w-full p-3.5 flex items-center justify-between hover:bg-secondary text-destructive transition-colors"
          >
            <div className="flex items-center gap-3 text-sm font-medium">
              <LogOut size={18} /> Log Out
            </div>
          </button>
        </div>
      </div>
      <BottomNavBar />
    </div>
  );
}
