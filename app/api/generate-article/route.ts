import { NextResponse } from "next/server";
import { z } from "zod";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import {
  extractYouTubeVideoId,
  fetchYouTubeMetadata,
  extractTranscript,
  VideoInaccessibleError,
  TranscriptUnavailableError,
  YouTubeApiError,
} from "@/lib/generation/youtube";
import { assessTranscriptQuality } from "@/lib/generation/transcript-quality";
import { classifyContentType } from "@/lib/generation/classify";
import {
  buildGenerationPrompt,
  extractTitleFromHtml,
  countWords,
  generateSeoContent,
} from "@/lib/generation/prompts";
import { checkCredits, deductCredit } from "@/lib/generation/credits";
import { findExistingArticle } from "@/lib/generation/idempotency";
import { sanitizeHtml } from "@/lib/sanitize";
import type { Article, GenerationStage } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;

const requestSchema = z.object({
  youtube_url: z.string().url(),
  artifact_types: z.array(z.enum(["blog", "newsletter", "thread"])).min(1),
  inspiration_mode: z.enum(["own_back_catalog", "reference_video", "none"]).default("own_back_catalog"),
  reference_video_id: z.string().uuid().optional(),
});

async function updateVideoStage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  videoId: string,
  stage: GenerationStage
) {
  await supabase
    .from("videos")
    .update({ generation_stage: stage })
    .eq("id", videoId);
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  let body: z.infer<typeof requestSchema>;
  try {
    body = requestSchema.parse(await request.json());
  } catch {
    return NextResponse.json(
      { error: "Invalid request", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const videoId = extractYouTubeVideoId(body.youtube_url);
  if (!videoId) {
    return NextResponse.json(
      { error: "Invalid YouTube URL", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const creditCheck = await checkCredits(supabase, user.id, body.artifact_types);
  if (!creditCheck.sufficient) {
    return NextResponse.json(
      {
        error: "You're out of credits — upgrade to keep going",
        code: "INSUFFICIENT_CREDITS",
        required: creditCheck.required,
        available: creditCheck.available,
      },
      { status: 402 }
    );
  }

  try {
    const metadata = await fetchYouTubeMetadata(videoId);

    let { data: video } = await supabase
      .from("videos")
      .select("*")
      .eq("user_id", user.id)
      .eq("youtube_video_id", videoId)
      .maybeSingle();

    if (!video) {
      const { data: newVideo, error: insertError } = await supabase
        .from("videos")
        .insert({
          user_id: user.id,
          youtube_url: body.youtube_url,
          youtube_video_id: videoId,
          youtube_title: metadata.title,
          thumbnail_url: metadata.thumbnailUrl,
          published_at: metadata.publishedAt,
          status: "processing",
          generation_stage: "extracting_transcript",
        })
        .select()
        .single();

      if (insertError) throw insertError;
      video = newVideo;
    } else {
      await supabase
        .from("videos")
        .update({ status: "processing", generation_stage: "extracting_transcript" })
        .eq("id", video.id);
    }

    await updateVideoStage(supabase, video!.id, "extracting_transcript");

    const transcriptResult = await extractTranscript(videoId);
    const qualityFlag = assessTranscriptQuality(
      transcriptResult.text,
      transcriptResult.source
    );

    await updateVideoStage(supabase, video!.id, "classifying_content");

    const contentType = await classifyContentType(
      transcriptResult.text,
      metadata.title
    );

    await supabase
      .from("videos")
      .update({
        transcript: transcriptResult.text,
        transcript_source: transcriptResult.source,
        transcript_quality_flag: qualityFlag,
        content_type: contentType,
        generation_stage: "writing",
      })
      .eq("id", video!.id);

    const { data: profile } = await supabase
      .from("users")
      .select("brand_voice_notes")
      .eq("id", user.id)
      .single();

    const { data: voiceSamples } = await supabase
      .from("voice_samples")
      .select("sample_text")
      .eq("user_id", user.id)
      .limit(3);

    let referenceTranscript: string | null = null;
    if (body.inspiration_mode === "reference_video" && body.reference_video_id) {
      const { data: refVideo } = await supabase
        .from("videos")
        .select("transcript")
        .eq("id", body.reference_video_id)
        .eq("user_id", user.id)
        .single();
      referenceTranscript = refVideo?.transcript ?? null;
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const generatedArticles: Article[] = [];

    for (const artifactType of body.artifact_types) {
      const existing = await findExistingArticle(
        supabase,
        user.id,
        video!.id,
        artifactType
      );

      if (existing && existing.html_content) {
        generatedArticles.push(existing);
        continue;
      }

      const { system, user: userPrompt } = buildGenerationPrompt({
        transcript: transcriptResult.text,
        title: metadata.title,
        artifactType,
        contentType,
        inspirationMode: body.inspiration_mode,
        brandVoiceNotes: profile?.brand_voice_notes ?? null,
        voiceSamples: (voiceSamples ?? []).map((s) => s.sample_text),
        referenceTranscript,
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: system },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 4096,
      });

      const rawHtml = completion.choices[0]?.message?.content ?? "";
      const html = sanitizeHtml(rawHtml.replace(/```html\n?|\n?```/g, "").trim());
      const title = extractTitleFromHtml(html);
      const wordCount = countWords(html);
      const seoContent = generateSeoContent(title, html);

      const { data: article, error: articleError } = await supabase
        .from("articles")
        .upsert(
          {
            video_id: video!.id,
            user_id: user.id,
            artifact_type: artifactType,
            inspiration_mode: body.inspiration_mode,
            reference_video_id: body.reference_video_id ?? null,
            title,
            seo_content: seoContent,
            html_content: html,
            word_count: wordCount,
          },
          { onConflict: "user_id,video_id,artifact_type" }
        )
        .select()
        .single();

      if (articleError) throw articleError;

      try {
        await deductCredit(
          supabase,
          user.id,
          artifactType,
          video!.id,
          article!.id
        );
      } catch (creditErr) {
        await supabase.from("articles").delete().eq("id", article!.id);
        throw creditErr;
      }

      generatedArticles.push(article as Article);
    }

    await updateVideoStage(supabase, video!.id, "finalizing");

    await supabase
      .from("videos")
      .update({ status: "completed", generation_stage: "finalizing" })
      .eq("id", video!.id);

    return NextResponse.json({
      video_id: video!.id,
      articles: generatedArticles,
      transcript_quality_flag: qualityFlag,
      stage: "finalizing" as GenerationStage,
    });
  } catch (err) {
    if (err instanceof VideoInaccessibleError) {
      return NextResponse.json(
        { error: "This video is private, age-restricted, or unavailable.", code: "VIDEO_INACCESSIBLE" },
        { status: 422 }
      );
    }
    if (err instanceof TranscriptUnavailableError) {
      return NextResponse.json(
        { error: "No captions found and audio transcription is unavailable.", code: "TRANSCRIPT_UNAVAILABLE" },
        { status: 422 }
      );
    }
    if (err instanceof YouTubeApiError) {
      return NextResponse.json(
        { error: err.message, code: "GENERATION_FAILED" },
        { status: 502 }
      );
    }

    console.error("Generation error:", err);
    return NextResponse.json(
      { error: "Generation failed. Please try again.", code: "GENERATION_FAILED" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const videoId = new URL(request.url).searchParams.get("video_id");
  if (!videoId) {
    return NextResponse.json({ error: "video_id required" }, { status: 400 });
  }

  const { data: video } = await supabase
    .from("videos")
    .select("generation_stage, status, transcript_quality_flag")
    .eq("id", videoId)
    .eq("user_id", user.id)
    .single();

  return NextResponse.json(video ?? {});
}
