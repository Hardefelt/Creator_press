import OpenAI from "openai";
import type { ContentType } from "@/lib/types";

const CONTENT_TYPES: ContentType[] = [
  "cooking",
  "diy_tutorial",
  "history",
  "business_finance",
  "commentary",
  "vlog_personal",
  "other",
];

export function getStructureTemplate(contentType: ContentType): string {
  const templates: Record<ContentType, string> = {
    cooking: "Structure with: introduction, ingredients list, numbered steps, tips/finishing notes.",
    diy_tutorial:
      "Structure with: introduction, materials/tools needed, numbered step-by-step instructions, safety notes if relevant.",
    history:
      "Structure with: contextual introduction, chronological narrative with dated sections, key figures/events, significance.",
    business_finance:
      "Structure with: executive summary, key insights/data points, actionable takeaways, conclusion.",
    commentary:
      "Structure with: hook/thesis, supporting arguments with evidence, counterpoints if relevant, conclusion.",
    vlog_personal:
      "Structure with: personal narrative opening, key moments/experiences, reflections, closing thoughts.",
    other:
      "Structure with: clear introduction, main body sections with H2 headings, conclusion.",
  };
  return templates[contentType];
}

export async function classifyContentType(
  transcript: string,
  title: string
): Promise<ContentType> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `Classify this video transcript into exactly one category. Respond with ONLY the category name, nothing else. Valid categories: ${CONTENT_TYPES.join(", ")}`,
      },
      {
        role: "user",
        content: `Title: ${title}\n\nTranscript excerpt:\n${transcript.slice(0, 3000)}`,
      },
    ],
    temperature: 0,
    max_tokens: 20,
  });

  const result = response.choices[0]?.message?.content?.trim().toLowerCase();

  if (result && CONTENT_TYPES.includes(result as ContentType)) {
    return result as ContentType;
  }

  return "other";
}
