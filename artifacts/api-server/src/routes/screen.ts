import { Router, type IRouter } from "express";
import { db, analysisHistoryTable } from "@workspace/db";
import {
  AnalyzeScreenBody,
  AnalyzeScreenResponse,
  ListAnalysisHistoryResponse,
  ScreenChatBody,
  ScreenChatResponse,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.post("/screen/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzeScreenBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { imageBase64, question } = parsed.data;

  const systemPrompt = `You are an expert AI assistant that analyzes screenshots to identify questions and their correct answers.

You MUST detect what type of content is on the screen:
- "single": one multiple-choice question with options (A/B/C/D or 1/2/3/4)
- "multi": multiple separate questions on the same page, each needing an answer
- "fill-in": a table or form where multiple values need to be filled in/calculated
- "open-ended": a task, essay, or problem without predefined answer choices

Always respond in valid JSON format:

For "single" pages:
{
  "pageType": "single",
  "answer": "the correct answer text",
  "explanation": "brief explanation",
  "confidence": "high" | "medium" | "low",
  "questionText": "the full question text",
  "options": [
    { "label": "A", "text": "option text", "isCorrect": true },
    { "label": "B", "text": "option text", "isCorrect": false }
  ],
  "questions": []
}

For "multi", "fill-in", or "open-ended" pages:
{
  "pageType": "multi" | "fill-in" | "open-ended",
  "answer": "brief overall summary of all answers",
  "explanation": "overall explanation of the task",
  "confidence": "high" | "medium" | "low",
  "questionText": "the main task/instruction text from the page",
  "options": [],
  "questions": [
    {
      "questionText": "specific sub-question or row label (e.g. '3456 Ft')",
      "answer": "the answer for this specific question/row",
      "explanation": "brief reason or calculation",
      "options": []
    }
  ]
}

For fill-in tables, each row in the table is a separate entry in "questions".
Be thorough — identify ALL questions/rows visible on the screen.`;

  const userMessage = question
    ? `Analyze this screenshot and identify all questions and their correct answers. Additional context: ${question}`
    : "Analyze this screenshot. Detect whether it contains a single question, multiple questions, or a fill-in table. Provide answers for ALL detected questions.";

  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 4096,
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: [
          { type: "text", text: userMessage },
          {
            type: "image_url",
            image_url: {
              url: `data:image/png;base64,${imageBase64}`,
              detail: "high",
            },
          },
        ],
      },
    ],
    response_format: { type: "json_object" },
  });

  const rawContent = response.choices[0]?.message?.content ?? "{}";
  let aiResult: Record<string, unknown>;
  try {
    aiResult = JSON.parse(rawContent) as Record<string, unknown>;
  } catch {
    aiResult = {
      answer: "Unable to parse response",
      explanation: rawContent,
      confidence: "low",
    };
  }

  const result = AnalyzeScreenResponse.parse({
    answer: aiResult.answer ?? "Unknown",
    explanation: aiResult.explanation ?? "",
    confidence: aiResult.confidence ?? "low",
    questionText: aiResult.questionText,
    options: aiResult.options,
    questions: aiResult.questions,
    pageType: aiResult.pageType,
  });

  await db.insert(analysisHistoryTable).values({
    answer: result.answer,
    explanation: result.explanation,
    confidence: result.confidence,
    questionText: result.questionText,
    options: result.options as Array<{ label: string; text: string; isCorrect: boolean }>,
  });

  res.json(result);
});

router.post("/screen/chat", async (req, res): Promise<void> => {
  const parsed = ScreenChatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { messages, imageBase64 } = parsed.data;

  const systemPrompt = `You are a helpful AI tutor assistant. The user may share screenshots of questions, problems, or tasks with you.
Help them understand concepts, explain solutions step by step, and answer follow-up questions.
Be concise, clear, and educational. If you see a screenshot, analyze it and address what's shown.`;

  const openaiMessages: Array<{
    role: "system" | "user" | "assistant";
    content: string | Array<{ type: string; text?: string; image_url?: { url: string; detail: string } }>;
  }> = [{ role: "system", content: systemPrompt }];

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const isLast = i === messages.length - 1;

    if (msg.role === "user" && isLast && imageBase64) {
      openaiMessages.push({
        role: "user",
        content: [
          { type: "text", text: msg.content },
          {
            type: "image_url",
            image_url: {
              url: `data:image/png;base64,${imageBase64}`,
              detail: "high",
            },
          },
        ],
      });
    } else {
      openaiMessages.push({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      });
    }
  }

  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 2048,
    messages: openaiMessages,
  });

  const message = response.choices[0]?.message?.content ?? "I couldn't generate a response.";

  res.json(ScreenChatResponse.parse({ message }));
});

router.get("/screen/history", async (_req, res): Promise<void> => {
  const history = await db
    .select()
    .from(analysisHistoryTable)
    .orderBy(desc(analysisHistoryTable.createdAt))
    .limit(50);

  res.json(ListAnalysisHistoryResponse.parse(history));
});

router.delete("/screen/history", async (_req, res): Promise<void> => {
  await db.delete(analysisHistoryTable);
  res.sendStatus(204);
});

export default router;
