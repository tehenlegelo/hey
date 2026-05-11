import React, { useState } from "react";
import { Scan, KeyRound, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth-context";

export default function KeyGate() {
  const { login } = useAuth();
  const [key, setKey] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = key.trim();
    if (!trimmed) return;

    setError(null);
    setIsLoading(true);
    const result = await login(trimmed);
    setIsLoading(false);

    if (!result.success) {
      setError(result.error ?? "Invalid key. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-4 shadow-lg">
            <Scan size={28} className="text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Screen AI</h1>
          <p className="text-muted-foreground mt-1 text-sm">Enter your access key to continue</p>
        </div>

        <div className="bg-card border rounded-2xl shadow-sm p-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-5">
            <Lock size={14} />
            <span>Access Restricted</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground" htmlFor="access-key">
                Access Key
              </label>
              <div className="relative">
                <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="access-key"
                  type="text"
                  value={key}
                  onChange={(e) => { setKey(e.target.value); setError(null); }}
                  placeholder="Enter your access key…"
                  className="pl-9 font-mono text-sm"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              {error && (
                <p className="text-sm text-destructive flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                  {error}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={!key.trim() || isLoading}>
              {isLoading ? (
                <><Loader2 size={15} className="animate-spin mr-2" /> Validating…</>
              ) : (
                "Unlock"
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Need access?{" "}
          <span className="text-primary">Contact the administrator</span>
        </p>
      </div>
    </div>
  );
}
