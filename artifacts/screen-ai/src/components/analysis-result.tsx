import React, { useState } from "react";
import { AnalyzeScreenResult } from "@workspace/api-client-react";
import { CheckCircle2, AlertCircle, HelpCircle, ShieldCheck, TableProperties, List, Copy, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface AnalysisResultProps {
  result: AnalyzeScreenResult;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
      onClick={handleCopy}
      title="Copy answer"
    >
      {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
    </Button>
  );
}

export function AnalysisResult({ result }: AnalysisResultProps) {
  const { answer, explanation, confidence, questionText, options, questions, pageType } = result;

  const getConfidenceColor = (conf: string) => {
    switch (conf) {
      case "high": return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200";
      case "medium": return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200";
      case "low": return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const isMultiQuestion = questions && questions.length > 0;

  const correctOption = options?.find((o) => o.isCorrect);

  return (
    <div className="flex flex-col gap-4">
      {/* Question / task header */}
      {questionText && (
        <div className="bg-card border shadow-sm rounded-xl p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2 font-medium">
            {isMultiQuestion ? <TableProperties size={16} /> : <HelpCircle size={16} />}
            {isMultiQuestion ? "Task Detected" : "Question Detected"}
            {pageType && (
              <Badge variant="outline" className="ml-auto text-xs capitalize">
                {pageType}
              </Badge>
            )}
          </div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-medium text-foreground leading-snug flex-1">
              {questionText}
            </h3>
            <CopyButton text={questionText} />
          </div>
        </div>
      )}

      {/* Multi-question / fill-in view */}
      {isMultiQuestion ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground px-1">
            <List size={15} className="text-primary" />
            {questions.length} {pageType === "fill-in" ? "rows" : "questions"} detected
          </div>
          {questions.map((q, i) => (
            <div
              key={i}
              className="rounded-xl border bg-card overflow-hidden animate-in fade-in slide-in-from-left-4"
              style={{ animationDelay: `${i * 60}ms`, animationFillMode: "both" }}
            >
              <div className="flex items-start gap-3 p-4">
                <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground mb-2 leading-snug">
                    {q.questionText}
                  </p>
                  {q.options && q.options.length > 0 ? (
                    <div className="space-y-1.5 mb-2">
                      {q.options.map((opt, oi) => (
                        <div
                          key={oi}
                          className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${
                            opt.isCorrect
                              ? "bg-accent/15 border border-accent/30 font-medium text-foreground"
                              : "bg-muted/40 text-muted-foreground"
                          }`}
                        >
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            opt.isCorrect ? "bg-accent text-accent-foreground" : "bg-muted"
                          }`}>
                            {opt.label}
                          </span>
                          {opt.text}
                          {opt.isCorrect && (
                            <>
                              <CheckCircle2 size={13} className="ml-auto text-accent shrink-0" />
                              <CopyButton text={opt.text} />
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-accent/15 border border-accent/30 text-foreground rounded-lg px-3 py-1.5 text-sm font-semibold mb-2 w-fit">
                      <CheckCircle2 size={13} className="text-accent shrink-0" />
                      <span>{q.answer}</span>
                      <CopyButton text={q.answer} />
                    </div>
                  )}
                  {q.explanation && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {q.explanation}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Single question view */
        options && options.length > 0 ? (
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
                      isCorrect ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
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
                    {isCorrect && <CopyButton text={`${option.label}: ${option.text}`} />}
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
            <div className="flex items-center gap-2">
              <p className="text-xl font-medium text-foreground flex-1">{answer}</p>
              <CopyButton text={answer} />
            </div>
          </div>
        )
      )}

      {/* Explanation + confidence */}
      <Card className="border-border shadow-sm overflow-hidden">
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
          <div className="flex items-start gap-2">
            <span className="flex-1">{explanation}</span>
            <CopyButton text={explanation} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
