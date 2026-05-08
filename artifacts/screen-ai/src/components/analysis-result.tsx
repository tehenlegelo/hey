import React from "react";
import { AnalyzeScreenResult } from "@workspace/api-client-react";
import { CheckCircle2, AlertCircle, HelpCircle, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AnalysisResultProps {
  result: AnalyzeScreenResult;
}

export function AnalysisResult({ result }: AnalysisResultProps) {
  const { answer, explanation, confidence, questionText, options } = result;

  const getConfidenceColor = (conf: string) => {
    switch (conf) {
      case "high": return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200";
      case "medium": return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200";
      case "low": return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {questionText && (
        <div className="bg-card border shadow-sm rounded-xl p-5 mb-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2 font-medium">
            <HelpCircle size={16} />
            Question Detected
          </div>
          <h3 className="text-lg font-medium text-foreground leading-snug">
            {questionText}
          </h3>
        </div>
      )}

      {options && options.length > 0 ? (
        <div className="space-y-3">
          {options.map((option, index) => {
            const isCorrect = option.isCorrect;
            return (
              <div
                key={index}
                className={`relative overflow-hidden rounded-xl border p-4 transition-all duration-300 animate-in fade-in slide-in-from-left-4 ${
                  isCorrect 
                    ? "bg-accent/10 border-accent shadow-md shadow-accent/5" 
                    : "bg-card border-border opacity-70 hover:opacity-100"
                }`}
                style={{ animationDelay: `${index * 100}ms`, animationFillMode: "both" }}
              >
                {isCorrect && (
                  <div className="absolute top-0 right-0 bottom-0 w-1.5 bg-accent" />
                )}
                <div className="flex items-start gap-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                    isCorrect 
                      ? "bg-accent text-accent-foreground" 
                      : "bg-muted text-muted-foreground"
                  }`}>
                    {option.label}
                  </div>
                  <div className="flex-1 pt-1">
                    <p className={`font-medium ${isCorrect ? "text-foreground" : "text-muted-foreground"}`}>
                      {option.text}
                    </p>
                    {isCorrect && (
                      <p className="text-accent text-sm font-semibold mt-1 flex items-center gap-1">
                        <CheckCircle2 size={14} /> Correct Answer
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-accent/10 border border-accent rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-accent font-semibold mb-2">
            <CheckCircle2 size={20} />
            Answer Identified
          </div>
          <p className="text-xl font-medium text-foreground">{answer}</p>
        </div>
      )}

      <Card className="mt-4 border-border shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4 py-4 px-5 border-b flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <AlertCircle size={16} className="text-muted-foreground" />
            AI Explanation
          </CardTitle>
          <Badge variant="outline" className={`capitalize font-medium ${getConfidenceColor(confidence)}`}>
            <ShieldCheck size={12} className="mr-1" />
            {confidence} Confidence
          </Badge>
        </CardHeader>
        <CardContent className="p-5 text-sm text-foreground/80 leading-relaxed">
          {explanation}
        </CardContent>
      </Card>
    </div>
  );
}
