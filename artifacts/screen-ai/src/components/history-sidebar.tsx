import React from "react";
import { X, Clock, Trash2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useListAnalysisHistory, useClearAnalysisHistory, getListAnalysisHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HistorySidebar({ isOpen, onClose }: HistorySidebarProps) {
  const { data: history, isLoading } = useListAnalysisHistory();
  const queryClient = useQueryClient();
  
  const clearMutation = useClearAnalysisHistory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAnalysisHistoryQueryKey() });
      }
    }
  });

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside 
        className={`fixed md:static inset-y-0 right-0 z-50 w-full md:w-80 lg:w-96 bg-sidebar border-l border-border transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-semibold flex items-center gap-2 text-sidebar-foreground">
            <Clock size={18} className="text-muted-foreground" />
            History
          </h2>
          <div className="flex items-center gap-2">
            {history && history.length > 0 && (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => clearMutation.mutate()}
                disabled={clearMutation.isPending}
                title="Clear history"
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 size={16} />
              </Button>
            )}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onClose}
              className="md:hidden"
            >
              <X size={18} />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-2 p-3 border rounded-lg">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))
            ) : history && history.length > 0 ? (
              history.map((record) => (
                <div 
                  key={record.id} 
                  className="p-4 bg-card border border-border rounded-xl shadow-sm hover:shadow-md transition-shadow group relative overflow-hidden"
                >
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary/20 group-hover:bg-primary transition-colors" />
                  
                  {record.questionText && (
                    <p className="text-sm font-medium line-clamp-2 mb-3 text-card-foreground">
                      {record.questionText}
                    </p>
                  )}
                  
                  <div className="flex items-start gap-2 bg-accent/10 text-accent-foreground p-2 rounded-md mb-2">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-accent" />
                    <p className="text-sm font-semibold">{record.answer}</p>
                  </div>
                  
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                    {record.explanation}
                  </p>
                  
                  <div className="flex justify-between items-center text-[10px] text-muted-foreground font-mono">
                    <span>
                      {formatDistanceToNow(new Date(record.createdAt), { addSuffix: true })}
                    </span>
                    <span className="capitalize bg-muted px-1.5 py-0.5 rounded">
                      {record.confidence} conf.
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center p-8 text-muted-foreground flex flex-col items-center gap-2">
                <Clock size={32} className="opacity-20" />
                <p>No history yet</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </aside>
    </>
  );
}
