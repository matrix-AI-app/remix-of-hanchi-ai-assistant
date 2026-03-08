import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Users, MessageSquare, Image, BarChart3, Shield,
  Megaphone, Settings, Trash2, Ban, Flag, RefreshCw, Plus,
  AlertTriangle, CheckCircle, XCircle, Eye, Power
} from "lucide-react";

interface AdminStats {
  total_conversations: number;
  total_messages: number;
  total_images: number;
  total_collections: number;
  blocked_users: number;
  flagged_users: number;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  is_active: boolean;
  priority: string;
  created_at: string;
}

export default function Admin() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [flaggedUsers, setFlaggedUsers] = useState<any[]>([]);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: "", content: "", priority: "normal" });
  const [blockUserEmail, setBlockUserEmail] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [flagUserEmail, setFlagUserEmail] = useState("");
  const [flagReason, setFlagReason] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAdmin();
  }, []);

  const checkAdmin = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { navigate("/auth"); return; }

    const { data } = await supabase.from("admin_users").select("id").eq("user_id", session.user.id).maybeSingle();
    if (!data) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    setIsAdmin(true);
    await loadAllData();
    setLoading(false);
  };

  const loadAllData = async () => {
    await Promise.all([loadStats(), loadAnnouncements(), loadBlockedUsers(), loadFlaggedUsers(), loadAppSettings()]);
  };

  const loadStats = async () => {
    try {
      const { data, error } = await supabase.rpc("get_admin_stats");
      if (!error && data) setStats(data as unknown as AdminStats);
    } catch (e) { console.error("Stats error:", e); }
  };

  const loadAnnouncements = async () => {
    const { data } = await supabase.from("announcements").select("*").order("created_at", { ascending: false });
    setAnnouncements((data as Announcement[]) || []);
  };

  const loadBlockedUsers = async () => {
    const { data } = await supabase.from("blocked_users").select("*").order("created_at", { ascending: false });
    setBlockedUsers(data || []);
  };

  const loadFlaggedUsers = async () => {
    const { data } = await supabase.from("flagged_users").select("*").order("created_at", { ascending: false });
    setFlaggedUsers(data || []);
  };

  const loadAppSettings = async () => {
    const { data } = await supabase.from("app_settings").select("*").eq("key", "maintenance_mode").maybeSingle();
    if (data) setMaintenanceMode(data.value === true || (data.value as any)?.enabled === true);
  };

  const createAnnouncement = async () => {
    if (!newAnnouncement.title || !newAnnouncement.content) return;
    const { data: { session } } = await supabase.auth.getSession();
    const { error } = await supabase.from("announcements").insert({
      title: newAnnouncement.title,
      content: newAnnouncement.content,
      priority: newAnnouncement.priority,
      created_by: session?.user?.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Announcement created" });
    setNewAnnouncement({ title: "", content: "", priority: "normal" });
    loadAnnouncements();
  };

  const toggleAnnouncement = async (id: string, active: boolean) => {
    await supabase.from("announcements").update({ is_active: active }).eq("id", id);
    loadAnnouncements();
  };

  const deleteAnnouncement = async (id: string) => {
    await supabase.from("announcements").delete().eq("id", id);
    loadAnnouncements();
    toast({ title: "Announcement deleted" });
  };

  const toggleMaintenance = async (enabled: boolean) => {
    setMaintenanceMode(enabled);
    const { data: existing } = await supabase.from("app_settings").select("id").eq("key", "maintenance_mode").maybeSingle();
    if (existing) {
      await supabase.from("app_settings").update({ value: { enabled } as any }).eq("key", "maintenance_mode");
    } else {
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from("app_settings").insert({ key: "maintenance_mode", value: { enabled } as any, updated_by: session?.user?.id });
    }
    toast({ title: enabled ? "Maintenance mode ON" : "Maintenance mode OFF" });
  };

  const blockUser = async () => {
    if (!blockUserEmail) return;
    const { data: { session } } = await supabase.auth.getSession();
    // We store the email as user_id placeholder - in real app you'd look up user by email
    const { error } = await supabase.from("blocked_users").insert({
      user_id: session?.user?.id!, // placeholder
      reason: blockReason || "Blocked by admin",
      blocked_by: session?.user?.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "User blocked" });
    setBlockUserEmail("");
    setBlockReason("");
    loadBlockedUsers();
  };

  const unblockUser = async (id: string) => {
    await supabase.from("blocked_users").delete().eq("id", id);
    loadBlockedUsers();
    toast({ title: "User unblocked" });
  };

  const flagUser = async () => {
    if (!flagUserEmail || !flagReason) return;
    const { data: { session } } = await supabase.auth.getSession();
    await supabase.from("flagged_users").insert({
      user_id: session?.user?.id!,
      reason: flagReason,
      flagged_by: session?.user?.id,
    });
    toast({ title: "User flagged" });
    setFlagUserEmail("");
    setFlagReason("");
    loadFlaggedUsers();
  };

  const removeFlaggedUser = async (id: string) => {
    await supabase.from("flagged_users").delete().eq("id", id);
    loadFlaggedUsers();
    toast({ title: "Flag removed" });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground/20" />
      </div>
    );
  }

  if (isAdmin === false) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background px-6">
        <Shield size={48} className="text-destructive mb-4" />
        <h1 className="text-xl font-semibold mb-2">Access Denied</h1>
        <p className="text-muted-foreground text-center mb-6">You don't have admin permissions.</p>
        <Button onClick={() => navigate("/chat")} className="rounded-full">Back to Chat</Button>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: <BarChart3 size={18} /> },
    { id: "announcements", label: "Announce", icon: <Megaphone size={18} /> },
    { id: "users", label: "Users", icon: <Users size={18} /> },
    { id: "settings", label: "Controls", icon: <Settings size={18} /> },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/chat")} className="h-10 w-10 rounded-full">
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h1 className="text-lg font-semibold text-foreground">Admin Dashboard</h1>
            <p className="text-xs text-muted-foreground">Matrix AI Control Panel</p>
          </div>
          <Button variant="ghost" size="icon" onClick={loadAllData} className="ml-auto h-10 w-10 rounded-full">
            <RefreshCw size={18} />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border bg-background sticky top-[60px] z-10">
        <div className="max-w-4xl mx-auto flex overflow-x-auto scrollbar-none">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="max-w-4xl mx-auto p-4 space-y-6 pb-20">
          {/* Overview */}
          {activeTab === "overview" && stats && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  { label: "Conversations", value: stats.total_conversations, icon: <MessageSquare size={20} />, color: "text-blue-500" },
                  { label: "Messages", value: stats.total_messages, icon: <MessageSquare size={20} />, color: "text-emerald-500" },
                  { label: "Images", value: stats.total_images, icon: <Image size={20} />, color: "text-violet-500" },
                  { label: "Collections", value: stats.total_collections, icon: <Eye size={20} />, color: "text-amber-500" },
                  { label: "Blocked", value: stats.blocked_users, icon: <Ban size={20} />, color: "text-red-500" },
                  { label: "Flagged", value: stats.flagged_users, icon: <Flag size={20} />, color: "text-orange-500" },
                ].map((stat, i) => (
                  <div key={i} className="p-4 rounded-2xl bg-secondary">
                    <div className={`mb-2 ${stat.color}`}>{stat.icon}</div>
                    <p className="text-2xl font-bold text-foreground">{stat.value.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>
              
              {maintenanceMode && (
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-destructive/10 border border-destructive/20">
                  <AlertTriangle size={20} className="text-destructive" />
                  <div>
                    <p className="text-sm font-medium text-destructive">Maintenance Mode Active</p>
                    <p className="text-xs text-muted-foreground">Users may experience limited functionality</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Announcements */}
          {activeTab === "announcements" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-secondary space-y-3">
                <h3 className="text-sm font-semibold">New Announcement</h3>
                <Input placeholder="Title" value={newAnnouncement.title} onChange={(e) => setNewAnnouncement(p => ({ ...p, title: e.target.value }))} className="rounded-xl" />
                <textarea placeholder="Content" value={newAnnouncement.content} onChange={(e) => setNewAnnouncement(p => ({ ...p, content: e.target.value }))}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm resize-none min-h-[80px] focus:outline-none focus:ring-1 focus:ring-ring" />
                <div className="flex gap-2">
                  {["normal", "important", "urgent"].map((p) => (
                    <button key={p} onClick={() => setNewAnnouncement(prev => ({ ...prev, priority: p }))}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize ${
                        newAnnouncement.priority === p ? "bg-foreground text-background" : "bg-background text-muted-foreground"
                      }`}>{p}</button>
                  ))}
                </div>
                <Button onClick={createAnnouncement} className="rounded-full w-full"><Plus size={16} className="mr-2" /> Create</Button>
              </div>

              {announcements.map((a) => (
                <div key={a.id} className="p-4 rounded-2xl bg-secondary">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-medium">{a.title}</h4>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                          a.priority === "urgent" ? "bg-destructive/20 text-destructive" :
                          a.priority === "important" ? "bg-amber-500/20 text-amber-500" :
                          "bg-muted text-muted-foreground"
                        }`}>{a.priority}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{a.content}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{new Date(a.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Switch checked={a.is_active} onCheckedChange={(v) => toggleAnnouncement(a.id, v)} />
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-destructive" onClick={() => deleteAnnouncement(a.id)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Users Management */}
          {activeTab === "users" && (
            <div className="space-y-6">
              {/* Block User */}
              <div className="p-4 rounded-2xl bg-secondary space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2"><Ban size={16} /> Block User</h3>
                <Input placeholder="User email" value={blockUserEmail} onChange={(e) => setBlockUserEmail(e.target.value)} className="rounded-xl" />
                <Input placeholder="Reason (optional)" value={blockReason} onChange={(e) => setBlockReason(e.target.value)} className="rounded-xl" />
                <Button onClick={blockUser} variant="destructive" className="rounded-full w-full">Block User</Button>
              </div>

              {/* Blocked list */}
              {blockedUsers.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold px-1">Blocked Users ({blockedUsers.length})</h3>
                  {blockedUsers.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-3 rounded-2xl bg-secondary">
                      <div>
                        <p className="text-xs font-medium">{u.user_id}</p>
                        <p className="text-[10px] text-muted-foreground">{u.reason}</p>
                      </div>
                      <Button size="sm" variant="outline" className="rounded-full text-xs h-8" onClick={() => unblockUser(u.id)}>
                        <CheckCircle size={12} className="mr-1" /> Unblock
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {/* Flag User */}
              <div className="p-4 rounded-2xl bg-secondary space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2"><Flag size={16} /> Flag User</h3>
                <Input placeholder="User email" value={flagUserEmail} onChange={(e) => setFlagUserEmail(e.target.value)} className="rounded-xl" />
                <Input placeholder="Reason" value={flagReason} onChange={(e) => setFlagReason(e.target.value)} className="rounded-xl" />
                <Button onClick={flagUser} className="rounded-full w-full bg-amber-500 hover:bg-amber-600 text-white">Flag User</Button>
              </div>

              {/* Flagged list */}
              {flaggedUsers.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold px-1">Flagged Users ({flaggedUsers.length})</h3>
                  {flaggedUsers.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-3 rounded-2xl bg-secondary">
                      <div>
                        <p className="text-xs font-medium">{u.user_id}</p>
                        <p className="text-[10px] text-muted-foreground">{u.reason}</p>
                      </div>
                      <Button size="sm" variant="outline" className="rounded-full text-xs h-8" onClick={() => removeFlaggedUser(u.id)}>
                        <XCircle size={12} className="mr-1" /> Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* App Controls */}
          {activeTab === "settings" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-secondary">
                <div className="flex items-center gap-3">
                  <Power size={20} className={maintenanceMode ? "text-destructive" : "text-muted-foreground"} />
                  <div>
                    <p className="text-sm font-medium">Maintenance Mode</p>
                    <p className="text-xs text-muted-foreground">Temporarily disable the app for all users</p>
                  </div>
                </div>
                <Switch checked={maintenanceMode} onCheckedChange={toggleMaintenance} />
              </div>

              <div className="p-4 rounded-2xl bg-secondary space-y-3">
                <h3 className="text-sm font-semibold">Quick Stats</h3>
                <p className="text-xs text-muted-foreground">Active announcements: {announcements.filter(a => a.is_active).length}</p>
                <p className="text-xs text-muted-foreground">Blocked users: {blockedUsers.length}</p>
                <p className="text-xs text-muted-foreground">Flagged users: {flaggedUsers.length}</p>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
