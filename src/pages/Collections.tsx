import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Plus, Folder, Trash2, Edit3, Check, X,
  MessageSquare, Image, FileText, MoreHorizontal
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

interface Collection {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  created_at: string | null;
  item_count?: number;
}

interface CollectionItem {
  id: string;
  item_type: string;
  item_id: string;
  item_content: string | null;
  item_metadata: any;
  created_at: string | null;
}

export default function Collections() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [userId, setUserId] = useState<string | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [items, setItems] = useState<CollectionItem[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) { navigate("/auth"); return; }
      setUserId(session.user.id);
      loadCollections(session.user.id);
    });
  }, []);

  const loadCollections = async (uid: string) => {
    setLoading(true);
    const { data } = await supabase.from("collections").select("*").eq("user_id", uid).order("updated_at", { ascending: false });
    
    if (data) {
      // Get item counts
      const collectionsWithCounts = await Promise.all(
        data.map(async (c) => {
          const { count } = await supabase.from("collection_items").select("*", { count: "exact", head: true }).eq("collection_id", c.id);
          return { ...c, item_count: count || 0 };
        })
      );
      setCollections(collectionsWithCounts);
    }
    setLoading(false);
  };

  const loadItems = async (collectionId: string) => {
    const { data } = await supabase.from("collection_items").select("*").eq("collection_id", collectionId).order("created_at", { ascending: false });
    setItems(data || []);
  };

  const createCollection = async () => {
    if (!userId || !newName.trim()) return;
    const { error } = await supabase.from("collections").insert({ user_id: userId, name: newName.trim(), description: newDesc.trim() || null });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Collection created" });
    setNewName(""); setNewDesc(""); setShowCreateDialog(false);
    loadCollections(userId);
  };

  const deleteCollection = async (id: string) => {
    await supabase.from("collection_items").delete().eq("collection_id", id);
    await supabase.from("collections").delete().eq("id", id);
    if (selectedCollection?.id === id) { setSelectedCollection(null); setItems([]); }
    toast({ title: "Collection deleted" });
    if (userId) loadCollections(userId);
  };

  const renameCollection = async (id: string) => {
    if (!editName.trim()) return;
    await supabase.from("collections").update({ name: editName.trim() }).eq("id", id);
    setEditingId(null);
    if (userId) loadCollections(userId);
  };

  const deleteItem = async (itemId: string) => {
    await supabase.from("collection_items").delete().eq("id", itemId);
    if (selectedCollection) loadItems(selectedCollection.id);
    toast({ title: "Item removed" });
  };

  const selectCollection = (c: Collection) => {
    setSelectedCollection(c);
    loadItems(c.id);
  };

  const getItemIcon = (type: string) => {
    switch (type) {
      case "message": return <MessageSquare size={16} />;
      case "image": return <Image size={16} />;
      default: return <FileText size={16} />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground/20" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-background border-b border-border px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => selectedCollection ? (setSelectedCollection(null), setItems([])) : navigate("/chat")} className="h-10 w-10 rounded-full">
            <ArrowLeft size={20} />
          </Button>
          <h1 className="text-lg font-medium text-foreground">
            {selectedCollection ? selectedCollection.name : "Collections"}
          </h1>
          {!selectedCollection && (
            <Button variant="ghost" size="icon" onClick={() => setShowCreateDialog(true)} className="ml-auto h-10 w-10 rounded-full">
              <Plus size={20} />
            </Button>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="max-w-2xl mx-auto p-4 space-y-3">
          {!selectedCollection ? (
            collections.length === 0 ? (
              <div className="text-center py-16">
                <Folder size={48} className="mx-auto mb-4 text-muted-foreground/30" />
                <p className="text-muted-foreground mb-1">No collections yet</p>
                <p className="text-xs text-muted-foreground mb-4">Save messages, images, and prompts into collections</p>
                <Button onClick={() => setShowCreateDialog(true)} className="rounded-full"><Plus size={16} className="mr-2" /> Create Collection</Button>
              </div>
            ) : (
              collections.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-4 rounded-2xl bg-secondary hover:bg-accent transition-colors cursor-pointer active:scale-[0.98]"
                  onClick={() => selectCollection(c)}>
                  <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
                    <Folder size={20} className="text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    {editingId === c.id ? (
                      <div className="flex items-center gap-2">
                        <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-8 text-sm rounded-lg" autoFocus
                          onKeyDown={(e) => e.key === "Enter" && renameCollection(c.id)} />
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); renameCollection(c.id); }}><Check size={14} /></Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setEditingId(null); }}><X size={14} /></Button>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-medium truncate">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{c.item_count || 0} items{c.description ? ` · ${c.description}` : ""}</p>
                      </>
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full"><MoreHorizontal size={16} /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-xl">
                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setEditingId(c.id); setEditName(c.name); }} className="rounded-lg">
                        <Edit3 size={14} className="mr-2" /> Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); deleteCollection(c.id); }} className="rounded-lg text-destructive">
                        <Trash2 size={14} className="mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))
            )
          ) : (
            items.length === 0 ? (
              <div className="text-center py-16">
                <FileText size={48} className="mx-auto mb-4 text-muted-foreground/30" />
                <p className="text-muted-foreground">No items in this collection</p>
                <p className="text-xs text-muted-foreground">Save messages from chat using the ⋯ menu</p>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex items-start gap-3 p-4 rounded-2xl bg-secondary">
                  <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center flex-shrink-0 mt-0.5 text-muted-foreground">
                    {getItemIcon(item.item_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{item.item_type}</p>
                    <p className="text-sm text-foreground whitespace-pre-wrap line-clamp-4">{item.item_content || "No content"}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{item.created_at ? new Date(item.created_at).toLocaleDateString() : ""}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-destructive flex-shrink-0" onClick={() => deleteItem(item.id)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))
            )
          )}
        </div>
      </ScrollArea>

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>New Collection</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Input placeholder="Collection name" value={newName} onChange={(e) => setNewName(e.target.value)} className="rounded-xl" />
            <Input placeholder="Description (optional)" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="rounded-xl" />
            <Button onClick={createCollection} className="w-full rounded-full" disabled={!newName.trim()}>Create</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
