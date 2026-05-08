import React, { useState, useRef, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Scan, Image as ImageIcon, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalyzeScreen, getListAnalysisHistoryQueryKey, AnalyzeScreenResult } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { AnalysisResult } from "@/components/analysis-result";
import { HistorySidebar } from "@/components/history-sidebar";

export default function Home() {
  const [screenshotData, setScreenshotData] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeScreenResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", () => setIsInstalled(true));
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    const prompt = installPrompt as BeforeInstallPromptEvent;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setInstallPrompt(null);
  };
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const analyzeMutation = useAnalyzeScreen({
    mutation: {
      onSuccess: (data) => {
        setAnalysis(data);
        setIsScanning(false);
        queryClient.invalidateQueries({ queryKey: getListAnalysisHistoryQueryKey() });
        toast({
          title: "Analysis complete",
          description: "Answer identified successfully.",
        });
      },
      onError: () => {
        setIsScanning(false);
        toast({
          title: "Analysis failed",
          description: "There was an error analyzing the screen.",
          variant: "destructive"
        });
      }
    }
  });

  const captureScreen = async () => {
    try {
      setScreenshotData(null);
      setAnalysis(null);
      
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: { displaySurface: "window" } 
      });
      
      const video = document.createElement("video");
      video.srcObject = stream;
      
      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => {
          video.play();
          resolve();
        };
      });

      // Give it a tiny bit of time to render the frame
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/png");
        setScreenshotData(dataUrl);
        
        // Remove data:image/png;base64, prefix
        const base64Data = dataUrl.split(",")[1];
        
        setIsScanning(true);
        analyzeMutation.mutate({ data: { imageBase64: base64Data } });
      }
      
      // Stop all tracks to end screen sharing
      stream.getTracks().forEach(track => track.stop());
      
    } catch (error) {
      console.error("Screen capture error:", error);
      toast({
        title: "Capture cancelled",
        description: "Screen capture was cancelled or failed.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row overflow-hidden font-sans">
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 relative h-screen overflow-y-auto">
        <div className="w-full max-w-4xl mx-auto flex flex-col gap-8">
          
          <div className="flex justify-between items-center w-full">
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
                variant="outline" 
                onClick={() => setIsSidebarOpen(true)}
                className="md:hidden"
              >
                History
              </Button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-8 items-start w-full">
            {/* Left side: Capture & Preview */}
            <div className="flex-1 w-full space-y-6">
              <Card className="border-border shadow-sm overflow-hidden bg-card transition-all duration-300">
                <CardContent className="p-0">
                  <div className="p-8 flex flex-col items-center justify-center text-center border-b border-border/50">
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
                    <p className="text-sm text-muted-foreground mt-4">
                      Click to select a window or tab to analyze
                    </p>
                  </div>
                  
                  <div className="bg-muted/30 p-6 min-h-[300px] flex items-center justify-center relative">
                    {screenshotData ? (
                      <div className="relative group rounded-lg overflow-hidden border shadow-sm">
                        <img 
                          src={screenshotData} 
                          alt="Captured screen" 
                          className="max-w-full max-h-[400px] object-contain"
                        />
                        {isScanning && (
                          <div className="absolute inset-0 bg-primary/10 backdrop-blur-[1px] flex items-center justify-center">
                            <div className="w-full h-1 bg-primary/40 absolute top-0 left-0 animate-[scan_2s_ease-in-out_infinite] shadow-[0_0_15px_rgba(var(--primary),0.8)]" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-muted-foreground flex flex-col items-center gap-3 opacity-50">
                        <ImageIcon size={48} strokeWidth={1} />
                        <p>No screenshot captured yet</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right side: Results */}
            <div className="w-full md:w-[400px] lg:w-[450px] shrink-0">
              {isScanning ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <Skeleton className="h-32 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              ) : analysis ? (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 zoom-in-95">
                  <AnalysisResult result={analysis} />
                </div>
              ) : (
                <div className="h-full min-h-[400px] flex items-center justify-center border-2 border-dashed border-border rounded-xl bg-card/50 text-muted-foreground p-8 text-center">
                  <p>Capture a multiple-choice question to see the AI's analysis here.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* History Sidebar */}
      <HistorySidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
      />
    </div>
  );
}
