import { Router, type IRouter } from "express";
import { db, analysisHistoryTable } from "@workspace/db";
import {
  AnalyzeScreenBody,
  AnalyzeScreenResponse,
  ListAnalysisHistoryResponse,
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
When given a screenshot, you must:
1. Extract the question text from the image
2. Identify all answer options (A, B, C, D or numbered options)
3. Determine the correct answer with high confidence
4. Provide a brief, clear explanation

Always respond in valid JSON format with these exact fields:
{
  "answer": "the correct answer text",
  "explanation": "brief explanation of why this is correct",
  "confidence": "high" | "medium" | "low",
  "questionText": "the full question text from the image",
  "options": [
    { "label": "A", "text": "option text", "isCorrect": false },
    ...
  ]
}

If there is no clear question in the image, set confidence to "low" and explain what you see.`;

  const userMessage = question
    ? `Analyze this screenshot and identify the correct answer. Additional context: ${question}`
    : "Analyze this screenshot and identify the correct answer to the question shown.";

  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 2048,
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
