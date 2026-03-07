import { useState, useEffect } from "react";
import { ArrowLeft, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MessageBubbleV2 } from "@/components/MessageBubbleV2";

interface SharedMessage {
  role: string;
  content: string;
}

export default function SharedChat() {
  const [messages, setMessages] = useState<SharedMessage[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  useEffect(() => {
    if (token) loadSharedChat(token);
    else setError("No share token provided");
  }, [token]);

  const loadSharedChat = async (shareToken: string) => {
    try {
      const { data: shared } = await supabase
        .from('shared_conversations')
        .select('*, conversations(*)')
        .eq('share_token', shareToken)
        .eq('is_public', true)
        .single();

      if (!shared) { setError("Conversation not found or link expired"); setLoading(false); return; }

      // Increment view count
      await supabase.from('shared_conversations').update({ view_count: (shared.view_count || 0) + 1 }).eq('id', shared.id);

      const conv = shared.conversations as any;
      if (conv) setTitle(conv.title || "Shared Conversation");

      const { data: msgs } = await supabase
        .from('messages')
        .select('role, content')
        .eq('conversation_id', shared.conversation_id!)
        .order('created_at', { ascending: true });

      setMessages(msgs || []);
    } catch {
      setError("Failed to load conversation");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="h-14 flex items-center gap-3 px-4 border-b border-border">
        <Button variant="ghost" size="icon" onClick={() => navigate("/chat")} className="rounded-full h-10 w-10">
          <ArrowLeft size={20} />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-sm font-semibold text-foreground truncate">{title || "Shared Chat"}</h1>
          <p className="text-[11px] text-muted-foreground">Shared conversation • Read only</p>
        </div>
        <Share2 size={18} className="text-muted-foreground" />
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {loading ? (
          <div className="text-center py-20"><p className="text-sm text-muted-foreground">Loading...</p></div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="ghost" onClick={() => navigate("/chat")} className="mt-4">Go to Chat</Button>
          </div>
        ) : (
          messages.map((msg, i) => (
            <MessageBubbleV2 key={i} role={msg.role as 'user' | 'assistant'} content={msg.content} language="en" />
          ))
        )}
      </div>
    </div>
  );
}
