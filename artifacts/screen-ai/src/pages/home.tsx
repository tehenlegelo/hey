import React, { useState, useEffect, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Scan, Image as ImageIcon, Download, MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalyzeScreen, getListAnalysisHistoryQueryKey, AnalyzeScreenResult } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { AnalysisResult } from "@/components/analysis-result";
import { HistorySidebar } from "@/components/history-sidebar";
import { ChatPanel } from "@/components/chat-panel";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function getAnswerAtIndex(analysis: AnalyzeScreenResult, idx: number): string | null {
  if (analysis.questions && analysis.questions.length > idx) {
    return analysis.questions[idx].answer;
  }
  if (analysis.options && analysis.options.length > 0) {
    const correct = analysis.options.find((o) => o.isCorrect);
    if (idx === 0 && correct) return `${correct.label}: ${correct.text}`;
    const opt = analysis.options[idx];
    if (opt) return `${opt.label}: ${opt.text}`;
  }
  if (idx === 0) return analysis.answer;
  return null;
}

export default function Home() {
  const [screenshotData, setScreenshotData] = useState<string | null>(null);
  const [screenshotBase64, setScreenshotBase64] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeScreenResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const analysisRef = useRef<AnalyzeScreenResult | null>(null);
  analysisRef.current = analysis;

  const analyzeMutation = useAnalyzeScreen({
    mutation: {
      onSuccess: (data) => {
        setAnalysis(data);
        setIsScanning(false);
        queryClient.invalidateQueries({ queryKey: getListAnalysisHistoryQueryKey() });
        const count = data.questions?.length ?? 0;
        toast({
          title: "Analysis complete",
          description: count > 1
            ? `${count} questions identified. Use Alt+1–${Math.min(count, 9)} to copy answers.`
            : "Answer identified. Press Alt+1 to copy it.",
        });
      },
      onError: () => {
        setIsScanning(false);
        toast({
          title: "Analysis failed",
          description: "There was an error analyzing the screen.",
          variant: "destructive",
        });
      },
    },
  });

  const captureScreen = useCallback(async () => {
    try {
      setScreenshotData(null);
      setScreenshotBase64(null);
      setAnalysis(null);

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "window" } as MediaTrackConstraints,
      });

      const video = document.createElement("video");
      video.srcObject = stream;

      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => { video.play(); resolve(); };
      });

      await new Promise((resolve) => setTimeout(resolve, 300));

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");

      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/png");
        setScreenshotData(dataUrl);
        const base64Data = dataUrl.split(",")[1];
        setScreenshotBase64(base64Data);
        setIsScanning(true);
        analyzeMutation.mutate({ data: { imageBase64: base64Data } });
      }

      stream.getTracks().forEach((track) => track.stop());
    } catch {
      toast({
        title: "Capture cancelled",
        description: "Screen capture was cancelled or failed.",
        variant: "destructive",
      });
    }
  }, [analyzeMutation, toast]);

  const captureScreenRef = useRef(captureScreen);
  captureScreenRef.current = captureScreen;

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => setIsInstalled(true));
    if (window.matchMedia("(display-mode: standalone)").matches) setIsInstalled(true);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;

      // Alt+1–9: copy Nth answer (works even in text areas)
      if (e.altKey && e.key >= "1" && e.key <= "9") {
        const current = analysisRef.current;
        if (!current) return;
        e.preventDefault();
        const idx = parseInt(e.key) - 1;
        const text = getAnswerAtIndex(current, idx);
        if (text) {
          navigator.clipboard.writeText(text).then(() => {
            toast({
              title: `Answer ${idx + 1} copied`,
              description: text.length > 80 ? text.slice(0, 80) + "…" : text,
            });
          });
        } else {
          toast({ title: `No answer ${idx + 1}`, description: "That slot has no answer.", variant: "destructive" });
        }
        return;
      }

      // ú: capture screen (skip if typing)
      if (!isTyping && e.key === "ú") {
        e.preventDefault();
        captureScreenRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toast]);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setInstallPrompt(null);
  };

  return (
    <div className="h-screen overflow-hidden bg-background flex font-sans">
      <main className="flex-1 flex flex-col h-full overflow-hidden">

        {/* Header */}
        <div className="flex-shrink-0 flex justify-between items-center px-6 pt-5 pb-2">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Scan size={18} />
            </span>
            Screen AI
          </h1>
          <div className="flex items-center gap-2">
            {installPrompt && !isInstalled && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleInstall}
                className="flex items-center gap-1.5 text-primary border-primary/40 hover:bg-primary/5"
              >
                <Download size={15} />
                Install App
              </Button>
            )}
            <Button
              variant={showChat ? "default" : "outline"}
              size="sm"
              onClick={() => setShowChat((v) => !v)}
              className="flex items-center gap-1.5"
            >
              <MessageSquare size={15} />
              {showChat ? "Hide Chat" : "Chat"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden"
            >
              History
            </Button>
          </div>
        </div>

        {/* Shortcut hints */}
        <div className="flex-shrink-0 flex flex-wrap items-center gap-x-4 gap-y-1 px-6 pb-3 text-xs text-muted-foreground">
          <span>
            <kbd className="bg-muted px-1.5 py-0.5 rounded font-mono">ú</kbd>
            {" "}capture screen
            <span className="text-muted-foreground/50 ml-1">(app tab must be active)</span>
          </span>
          <span>
            <kbd className="bg-muted px-1.5 py-0.5 rounded font-mono">Alt+1</kbd>
            –
            <kbd className="bg-muted px-1.5 py-0.5 rounded font-mono">9</kbd>
            {" "}copy answer
          </span>
        </div>

        {/* Two-column body */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row gap-6 px-6 pb-6">

          {/* Left: Capture + Screenshot preview */}
          <div className="flex-1 flex flex-col gap-4 overflow-hidden">
            <Card className="border-border shadow-sm overflow-hidden bg-card flex-shrink-0">
              <CardContent className="p-0">
                <div className="p-6 flex flex-col items-center justify-center text-center border-b border-border/50">
                  <Button
                    size="lg"
                    onClick={captureScreen}
                    disabled={isScanning}
                    className="rounded-full px-8 py-6 text-lg font-medium shadow-md hover:shadow-lg transition-all active:scale-95 group"
                  >
                    {isScanning ? (
                      <>
                        <div className="animate-spin mr-2 w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Scan className="mr-2 group-hover:scale-110 transition-transform" />
                        Capture Screen
                      </>
                    )}
                  </Button>
                  <p className="text-sm text-muted-foreground mt-3">
                    Click to select a window or tab to analyze
                  </p>
                </div>

                <div className="bg-muted/30 p-5 min-h-[180px] max-h-[260px] flex items-center justify-center relative overflow-hidden">
                  {screenshotData ? (
                    <div className="relative rounded-lg overflow-hidden border shadow-sm">
                      <img
                        src={screenshotData}
                        alt="Captured screen"
                        className="max-w-full max-h-[220px] object-contain"
                      />
                      {isScanning && (
                        <div className="absolute inset-0 bg-primary/10 backdrop-blur-[1px] flex items-center justify-center">
                          <div className="w-full h-1 bg-primary/40 absolute top-0 left-0 animate-[scan_2s_ease-in-out_infinite]" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-muted-foreground flex flex-col items-center gap-3 opacity-50">
                      <ImageIcon size={40} strokeWidth={1} />
                      <p className="text-sm">No screenshot captured yet</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Results (scrollable internally) */}
          <div className="w-full lg:w-[420px] xl:w-[460px] shrink-0 flex flex-col gap-4 overflow-hidden">
            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              {isScanning ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <Skeleton className="h-28 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              ) : analysis ? (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 zoom-in-95">
                  <AnalysisResult result={analysis} />
                </div>
              ) : (
                <div className="min-h-[180px] flex items-center justify-center border-2 border-dashed border-border rounded-xl bg-card/50 text-muted-foreground p-8 text-center">
                  <p>Capture a screen to see the AI's analysis here.</p>
                </div>
              )}
            </div>

            {/* Chat panel on desktop */}
            {showChat && (
              <div className="hidden lg:flex flex-col h-[340px] flex-shrink-0">
                <ChatPanel screenshotBase64={screenshotBase64} />
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Chat panel on mobile — fixed overlay */}
      {showChat && (
        <div className="fixed inset-x-0 bottom-0 z-50 h-[400px] bg-background border-t shadow-2xl flex flex-col lg:hidden animate-in slide-in-from-bottom duration-300">
          <div className="flex items-center justify-between px-4 py-2 border-b">
            <span className="text-sm font-semibold flex items-center gap-2">
              <MessageSquare size={15} className="text-primary" />
              Chat
              {screenshotBase64 && (
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Screen attached</span>
              )}
            </span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowChat(false)}>
              <X size={15} />
            </Button>
          </div>
          <div className="flex-1 overflow-hidden">
            <ChatPanel screenshotBase64={screenshotBase64} embedded />
          </div>
        </div>
      )}

      <HistorySidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
    </div>
  );
}
