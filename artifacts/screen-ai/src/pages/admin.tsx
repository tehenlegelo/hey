import React, { useState, useEffect } from "react";
import { Scan, ShieldCheck, KeyRound, Plus, Trash2, Copy, Check, Clock, Infinity, Eye, EyeOff, Loader2, LogOut, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const ADMIN_PASSWORD = "tehenlegelo";

interface AccessKey {
  id: number;
  key: string;
  type: string;
  label: string | null;
  createdAt: string;
  expiresAt: string | null;
  isActive: boolean;
  usageCount: number;
  lastUsedAt: string | null;
}

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-6 w-6 shrink-0"
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
    </Button>
  );
}

function KeyRow({ accessKey, onRevoke }: { accessKey: AccessKey; onRevoke: (id: number) => void }) {
  const [showKey, setShowKey] = useState(false);
  const isExpired = accessKey.expiresAt && new Date(accessKey.expiresAt) < new Date();
  const status = !accessKey.isActive ? "revoked" : isExpired ? "expired" : "active";

  const statusColors = {
    active: "bg-emerald-500/10 text-emerald-600 border-emerald-200",
    expired: "bg-amber-500/10 text-amber-600 border-amber-200",
    revoked: "bg-red-500/10 text-red-600 border-red-200",
  };

  const timeLeft = () => {
    if (!accessKey.expiresAt) return null;
    const diff = new Date(accessKey.expiresAt).getTime() - Date.now();
    if (diff <= 0) return "Expired";
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `${h}h ${m}m left`;
  };

  return (
    <div className={`bg-card border rounded-xl p-4 space-y-2 ${!accessKey.isActive || isExpired ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className={`capitalize text-xs ${statusColors[status]}`}>
            {status}
          </Badge>
          {accessKey.type === "master" ? (
            <Badge variant="outline" className="text-xs bg-purple-500/10 text-purple-600 border-purple-200">
              <Infinity size={11} className="mr-1" /> Master
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-600 border-blue-200">
              <Clock size={11} className="mr-1" /> Temporary
            </Badge>
          )}
          {accessKey.label && (
            <span className="text-sm text-muted-foreground font-medium">{accessKey.label}</span>
          )}
        </div>
        {accessKey.isActive && !isExpired && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRevoke(accessKey.id)}
          >
            <Trash2 size={13} />
          </Button>
        )}
      </div>

      <div className="flex items-center gap-1 bg-muted/50 rounded-lg px-3 py-1.5">
        <code className="text-xs font-mono flex-1 truncate text-foreground">
          {showKey ? accessKey.key : "•".repeat(Math.min(accessKey.key.length, 32))}
        </code>
        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => setShowKey(v => !v)}>
          {showKey ? <EyeOff size={12} /> : <Eye size={12} />}
        </Button>
        <CopyBtn text={accessKey.key} />
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
        <span>Created {new Date(accessKey.createdAt).toLocaleString()}</span>
        {accessKey.expiresAt && (
          <span className={isExpired ? "text-red-500" : "text-amber-600"}>
            {timeLeft()}
          </span>
        )}
        <span className="flex items-center gap-1 ml-auto font-medium text-foreground/70">
          <Activity size={11} />
          {accessKey.usageCount} {accessKey.usageCount === 1 ? "use" : "uses"}
        </span>
        {accessKey.lastUsedAt && (
          <span>Last used {new Date(accessKey.lastUsedAt).toLocaleString()}</span>
        )}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [keys, setKeys] = useState<AccessKey[]>([]);
  const [isLoadingKeys, setIsLoadingKeys] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [createType, setCreateType] = useState<"temporary" | "master">("temporary");
  const [latestCreated, setLatestCreated] = useState<AccessKey | null>(null);

  const adminHeaders = {
    "Content-Type": "application/json",
    "x-admin-password": ADMIN_PASSWORD,
  };

  const fetchKeys = async () => {
    setIsLoadingKeys(true);
    try {
      const res = await fetch("/api/admin/keys", { headers: adminHeaders });
      const data = await res.json() as AccessKey[];
      setKeys(data);
    } finally {
      setIsLoadingKeys(false);
    }
  };

  useEffect(() => {
    if (authed) fetchKeys();
  }, [authed]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setAuthed(true);
      setPasswordError("");
    } else {
      setPasswordError("Incorrect password.");
    }
  };

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      const res = await fetch("/api/admin/keys", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({ type: createType, label: newLabel.trim() || undefined }),
      });
      const created = await res.json() as AccessKey;
      setLatestCreated(created);
      setNewLabel("");
      await fetchKeys();
    } finally {
      setIsCreating(false);
    }
  };

  const handleRevoke = async (id: number) => {
    await fetch(`/api/admin/keys/${id}`, { method: "DELETE", headers: adminHeaders });
    await fetchKeys();
  };

  if (!authed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-4 shadow-lg">
              <ShieldCheck size={28} className="text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
            <p className="text-muted-foreground mt-1 text-sm">Screen AI — Restricted access</p>
          </div>

          <div className="bg-card border rounded-2xl shadow-sm p-6">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="admin-pass">Admin Password</label>
                <Input
                  id="admin-pass"
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setPasswordError(""); }}
                  placeholder="Enter admin password…"
                  autoFocus
                />
                {passwordError && (
                  <p className="text-sm text-destructive animate-in fade-in">{passwordError}</p>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={!password}>
                <ShieldCheck size={15} className="mr-2" /> Unlock Admin Panel
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const activeKeys = keys.filter(k => k.isActive && (!k.expiresAt || new Date(k.expiresAt) > new Date()));
  const inactiveKeys = keys.filter(k => !k.isActive || (k.expiresAt && new Date(k.expiresAt) <= new Date()));

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <ShieldCheck size={18} className="text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Admin Panel</h1>
              <p className="text-xs text-muted-foreground">Screen AI Key Management</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a href="/" className="text-sm text-primary hover:underline flex items-center gap-1">
              <Scan size={13} /> App
            </a>
            <Button variant="ghost" size="sm" onClick={() => setAuthed(false)} className="text-muted-foreground">
              <LogOut size={13} className="mr-1" /> Sign out
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Keys", value: keys.length },
            { label: "Active", value: activeKeys.length },
            { label: "Revoked / Expired", value: inactiveKeys.length },
          ].map((s) => (
            <div key={s.label} className="bg-card border rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Create new key */}
        <div className="bg-card border rounded-2xl p-5 space-y-4">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <Plus size={16} className="text-primary" /> Create New Key
          </h2>

          <div className="grid grid-cols-2 gap-2">
            {(["temporary", "master"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setCreateType(t)}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-sm font-medium transition-all ${
                  createType === t
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {t === "temporary" ? <Clock size={18} /> : <Infinity size={18} />}
                <span className="capitalize">{t}</span>
                <span className="text-xs font-normal opacity-70">
                  {t === "temporary" ? "Expires in 12 hours" : "Valid forever"}
                </span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Label (optional)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="flex-1"
            />
            <Button onClick={handleCreate} disabled={isCreating} className="shrink-0">
              {isCreating ? <Loader2 size={14} className="animate-spin mr-1" /> : <KeyRound size={14} className="mr-1" />}
              Generate
            </Button>
          </div>

          {latestCreated && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 animate-in fade-in slide-in-from-bottom-2">
              <p className="text-xs font-semibold text-emerald-700 mb-2 flex items-center gap-1">
                <Check size={13} /> Key created — copy it now
              </p>
              <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-lg px-3 py-2">
                <code className="text-sm font-mono flex-1 text-foreground break-all">{latestCreated.key}</code>
                <CopyBtn text={latestCreated.key} />
              </div>
            </div>
          )}
        </div>

        {/* Active keys */}
        <div className="space-y-3">
          <h2 className="font-semibold flex items-center gap-2 text-foreground">
            <KeyRound size={15} className="text-primary" /> Active Keys
            <span className="text-muted-foreground font-normal text-sm">({activeKeys.length})</span>
          </h2>
          {isLoadingKeys ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground gap-2">
              <Loader2 size={16} className="animate-spin" /> Loading…
            </div>
          ) : activeKeys.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border rounded-xl">
              No active keys yet. Create one above.
            </div>
          ) : (
            activeKeys.map(k => <KeyRow key={k.id} accessKey={k} onRevoke={handleRevoke} />)
          )}
        </div>

        {/* Inactive / expired keys */}
        {inactiveKeys.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold flex items-center gap-2 text-muted-foreground text-sm">
              Revoked / Expired
              <span className="font-normal">({inactiveKeys.length})</span>
            </h2>
            {inactiveKeys.map(k => <KeyRow key={k.id} accessKey={k} onRevoke={handleRevoke} />)}
          </div>
        )}
      </div>
    </div>
  );
}
