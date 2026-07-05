"use client";

import Image from "next/image";
import type { VideoWithArticles, ArtifactType } from "@/lib/types";

interface VideoHistoryProps {
  videos: VideoWithArticles[];
  onUpdate: () => void;
}

const CONTENT_TYPE_LABELS: Record<string, string> = {
  cooking: "Cooking",
  diy_tutorial: "DIY",
  history: "History",
  business_finance: "Business",
  commentary: "Commentary",
  vlog_personal: "Vlog",
  other: "Other",
};

const ARTIFACT_TYPES: ArtifactType[] = ["blog", "newsletter", "thread"];

export function VideoHistory({ videos, onUpdate }: VideoHistoryProps) {
  async function handleRemoveFromHub(articleId: string) {
    await fetch(`/api/articles/${articleId}`, { method: "DELETE" });
    onUpdate();
  }

  if (videos.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="text-omni-text-muted">
          No videos converted yet. Paste a YouTube URL above to get started.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Your content history</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {videos.map((video) => (
          <div key={video.id} className="card p-0 overflow-hidden">
            {video.thumbnail_url && (
              <div className="relative aspect-video">
                <Image
                  src={video.thumbnail_url}
                  alt={video.youtube_title ?? "Video thumbnail"}
                  fill
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-4">
              <h3 className="font-medium text-sm line-clamp-2 mb-2">
                {video.youtube_title ?? video.youtube_video_id}
              </h3>
              {video.content_type && (
                <span className="inline-block rounded-full bg-omni-tag/10 px-2 py-0.5 text-xs text-omni-tag mb-3">
                  {CONTENT_TYPE_LABELS[video.content_type] ?? video.content_type}
                </span>
              )}
              <div className="space-y-2">
                {ARTIFACT_TYPES.map((type) => {
                  const article = video.articles?.find(
                    (a) => a.artifact_type === type
                  );
                  return (
                    <div
                      key={type}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="capitalize text-omni-text-muted">{type}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 ${
                            article?.published_at
                              ? "bg-green-100 text-green-700"
                              : article
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {article?.published_at
                            ? "Published"
                            : article
                              ? "Draft"
                              : "—"}
                        </span>
                        {article?.syndicated && (
                          <span className="text-omni-accent">Syndicated</span>
                        )}
                        {article?.syndicated && (
                          <button
                            type="button"
                            onClick={() => handleRemoveFromHub(article.id)}
                            className="text-red-600 hover:underline"
                          >
                            Remove from hub
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
