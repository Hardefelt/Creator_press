"use client";

import { useState } from "react";
import type { ArtifactType, InspirationMode, Video } from "@/lib/types";
import { ProgressStepper } from "./ProgressStepper";
import { ArticleReview } from "./ArticleReview";

interface CreditCost {
  artifact_type: ArtifactType;
  cost: number;
}

interface GenerateFormProps {
  creditsRemaining: number;
  creditCosts: CreditCost[];
  pastVideos: Pick<Video, "id" | "youtube_title" | "youtube_video_id">[];
  onGenerated: () => void;
}

const ARTIFACT_LABELS: Record<ArtifactType, string> = {
  blog: "Blog post",
  newsletter: "Newsletter",
  thread: "Thread",
};

export function GenerateForm({
  creditsRemaining,
  creditCosts,
  pastVideos,
  onGenerated,
}: GenerateFormProps) {
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [inspirationMode, setInspirationMode] = useState<InspirationMode>("own_back_catalog");
  const [referenceVideoId, setReferenceVideoId] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<ArtifactType[]>(["blog"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentStage, setCurrentStage] = useState<string | null>(null);
  const [generatedArticles, setGeneratedArticles] = useState<
    Array<{ id: string; artifact_type: ArtifactType; title: string; html_content: string }>
  >([]);
  const [qualityFlag, setQualityFlag] = useState(false);
  const [pollVideoId, setPollVideoId] = useState<string | null>(null);

  const costMap = Object.fromEntries(
    creditCosts.map((c) => [c.artifact_type, c.cost])
  ) as Record<ArtifactType, number>;

  const totalCost = selectedTypes.reduce(
    (sum, t) => sum + (costMap[t] ?? 1),
    0
  );
  const insufficientCredits = creditsRemaining < totalCost;

  function toggleType(type: ArtifactType) {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  }

  async function pollStatus(videoId: string) {
    const interval = setInterval(async () => {
      const res = await fetch(`/api/generate-article?video_id=${videoId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.generation_stage) setCurrentStage(data.generation_stage);
        if (data.status === "completed" || data.status === "failed") {
          clearInterval(interval);
        }
      }
    }, 2000);
    return () => clearInterval(interval);
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (insufficientCredits || selectedTypes.length === 0) return;

    setLoading(true);
    setError(null);
    setGeneratedArticles([]);
    setCurrentStage("extracting_transcript");

    const res = await fetch("/api/generate-article", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        youtube_url: youtubeUrl,
        artifact_types: selectedTypes,
        inspiration_mode: inspirationMode,
        reference_video_id:
          inspirationMode === "reference_video" ? referenceVideoId : undefined,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Generation failed");
      setLoading(false);
      setCurrentStage(null);
      return;
    }

    setPollVideoId(data.video_id);
    pollStatus(data.video_id);
    setQualityFlag(data.transcript_quality_flag);
    setGeneratedArticles(data.articles);
    setCurrentStage("finalizing");
    setLoading(false);
    onGenerated();
  }

  return (
    <div className="space-y-8">
      <div className="card">
        <h2 className="text-xl font-bold mb-4">Generate content</h2>

        <form onSubmit={handleGenerate} className="space-y-6">
          <div>
            <label htmlFor="youtube-url" className="block text-sm font-medium mb-1">
              YouTube URL
            </label>
            <input
              id="youtube-url"
              type="url"
              required
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              className="input-field"
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>

          <fieldset>
            <legend className="text-sm font-medium mb-2">Style inspiration</legend>
            <div className="space-y-2">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="inspiration"
                  checked={inspirationMode === "own_back_catalog"}
                  onChange={() => setInspirationMode("own_back_catalog")}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">Use my usual voice</span>
                  <span className="block text-sm text-omni-text-muted">
                    Draws on your voice samples for consistent personal tone
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="inspiration"
                  checked={inspirationMode === "reference_video"}
                  onChange={() => setInspirationMode("reference_video")}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">Use a specific video as reference</span>
                  <span className="block text-sm text-omni-text-muted">
                    One-off style guide from a past video
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          {inspirationMode === "reference_video" && pastVideos.length > 0 && (
            <div>
              <label htmlFor="ref-video" className="block text-sm font-medium mb-1">
                Reference video
              </label>
              <select
                id="ref-video"
                required
                value={referenceVideoId}
                onChange={(e) => setReferenceVideoId(e.target.value)}
                className="input-field"
              >
                <option value="">Select a video…</option>
                {pastVideos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.youtube_title ?? v.youtube_video_id}
                  </option>
                ))}
              </select>
            </div>
          )}

          <fieldset>
            <legend className="text-sm font-medium mb-2">Artifact types</legend>
            <div className="flex flex-wrap gap-3">
              {(["blog", "newsletter", "thread"] as ArtifactType[]).map((type) => (
                <label
                  key={type}
                  className={`flex items-center gap-2 rounded-md border px-4 py-2 cursor-pointer transition-colors ${
                    selectedTypes.includes(type)
                      ? "border-omni-accent bg-omni-accent/5"
                      : "border-omni-border/20"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type)}
                    onChange={() => toggleType(type)}
                  />
                  <span className="text-sm">
                    {ARTIFACT_LABELS[type]} ({costMap[type] ?? 1} credit)
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-omni-text-muted">
              Total cost: {totalCost} credit{totalCost !== 1 ? "s" : ""}
            </p>
          </fieldset>

          {insufficientCredits && (
            <div className="rounded-md border border-omni-accent/30 bg-omni-accent/5 px-4 py-3 text-sm">
              You&apos;re out of credits — upgrade to keep going. You need{" "}
              {totalCost} credits but have {creditsRemaining}.
            </div>
          )}

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || insufficientCredits || selectedTypes.length === 0}
            className="btn-primary"
          >
            {loading ? "Generating…" : "Generate"}
          </button>
        </form>
      </div>

      <ProgressStepper currentStage={currentStage} isActive={loading || !!pollVideoId} />

      {qualityFlag && generatedArticles.length > 0 && (
        <div className="rounded-md border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          This video&apos;s transcript was hard to process — double check the
          article before publishing.
        </div>
      )}

      {generatedArticles.map((article) => (
        <ArticleReview
          key={article.id}
          article={article}
          onPublished={onGenerated}
        />
      ))}
    </div>
  );
}
