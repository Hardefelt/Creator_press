import type { ArtifactType, ContentType, InspirationMode } from "@/lib/types";
import { getStructureTemplate } from "./classify";

interface PromptContext {
  transcript: string;
  title: string;
  artifactType: ArtifactType;
  contentType: ContentType;
  inspirationMode: InspirationMode;
  brandVoiceNotes: string | null;
  voiceSamples: string[];
  referenceTranscript: string | null;
}

const ARTIFACT_FORMATS: Record<ArtifactType, string> = {
  blog: `Format as a blog post with:
- One H1 title
- H2 section headings
- Paragraphs with <p> tags
- Bullet lists with <ul>/<li> where appropriate
- Aim for 800-1500 words`,

  newsletter: `Format as an email newsletter with:
- One H1 subject line / title
- A brief personal intro paragraph
- 2-4 sections with H2 headings
- Short, scannable paragraphs
- A clear CTA closing paragraph
- Aim for 400-800 words`,

  thread: `Format as a social media thread with:
- One H1 hook/title
- 5-10 short sections, each as an H2 with a number (1., 2., etc.)
- Each section is 1-3 sentences max
- End with a closing takeaway section
- Aim for 300-600 words total`,
};

export function buildGenerationPrompt(ctx: PromptContext): {
  system: string;
  user: string;
} {
  const structureHint = getStructureTemplate(ctx.contentType);
  const artifactFormat = ARTIFACT_FORMATS[ctx.artifactType];

  let voiceInstructions = "";

  if (ctx.inspirationMode === "reference_video" && ctx.referenceTranscript) {
    voiceInstructions = `VOICE MODE B — Reference Video Style:
Use the following reference transcript as your style guide. Match its tone, sentence rhythm, and vocabulary — but write about the NEW video's content, not the reference video's topic.

Reference transcript (style guide only):
---
${ctx.referenceTranscript.slice(0, 2000)}
---`;
  } else {
    const samples =
      ctx.voiceSamples.length > 0
        ? ctx.voiceSamples
            .map((s, i) => `Example ${i + 1}:\n${s.slice(0, 800)}`)
            .join("\n\n")
        : "No voice samples available — write in a clear, direct creator voice.";

    voiceInstructions = `VOICE MODE A — Creator's Own Voice:
${ctx.brandVoiceNotes ? `Brand voice notes: ${ctx.brandVoiceNotes}\n\n` : ""}Use these writing samples as few-shot style examples. Match their tone, sentence structure, and vocabulary:

${samples}`;
  }

  const system = `You are a skilled content writer for YouTube creators. Your job is to convert video transcripts into polished written content.

CRITICAL RULES:
1. Preserve concrete specifics from the transcript — numbers, examples, direct phrases, names, measurements. Do NOT abstract into generic summary language.
2. NEVER use generic AI filler phrases like "In today's video, we explore...", "In conclusion, as we've seen...", "Let's dive in", "Without further ado", or "In this article, we'll cover".
3. Write as if the creator wrote it themselves — first person where natural, their actual speaking style.
4. Output clean HTML only — use H1, H2, p, ul, li, blockquote tags. No markdown, no code fences.
5. ${structureHint}
6. ${artifactFormat}`;

  const user = `${voiceInstructions}

VIDEO TITLE: ${ctx.title}
CONTENT TYPE: ${ctx.contentType}

TRANSCRIPT:
---
${ctx.transcript}
---

Write the ${ctx.artifactType} article now. Output HTML only.`;

  return { system, user };
}

export function extractTitleFromHtml(html: string): string {
  const match = html.match(/<h1[^>]*>(.*?)<\/h1>/i);
  if (match) {
    return match[1].replace(/<[^>]+>/g, "").trim();
  }
  return "Untitled";
}

export function countWords(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.split(" ").length : 0;
}

export function generateSeoContent(title: string, html: string): string {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return `${title}. ${text.slice(0, 155)}…`;
}
