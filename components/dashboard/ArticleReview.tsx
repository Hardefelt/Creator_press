"use client";

import { useState } from "react";
import type { ArtifactType } from "@/lib/types";
import { RichTextEditor } from "./RichTextEditor";

interface ArticleReviewProps {
  article: {
    id: string;
    artifact_type: ArtifactType;
    title: string;
    html_content: string;
  };
  onPublished: () => void;
}

const TYPE_LABELS: Record<ArtifactType, string> = {
  blog: "Blog post",
  newsletter: "Newsletter",
  thread: "Thread",
};

function extractIntro(html: string): string {
  const match = html.match(/<p[^>]*>(.*?)<\/p>/i);
  return match ? match[1].replace(/<[^>]+>/g, "") : "";
}

function extractBodyPreview(html: string): string {
  const withoutH1 = html.replace(/<h1[^>]*>.*?<\/h1>/i, "");
  const text = withoutH1.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.slice(0, 300) + (text.length > 300 ? "…" : "");
}

export function ArticleReview({ article, onPublished }: ArticleReviewProps) {
  const [title, setTitle] = useState(article.title);
  const [intro, setIntro] = useState(extractIntro(article.html_content));
  const [htmlContent, setHtmlContent] = useState(article.html_content);
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingIntro, setEditingIntro] = useState(false);
  const [showFullEditor, setShowFullEditor] = useState(false);
  const [syndicated, setSyndicated] = useState(false);
  const [publishing, setPublishing] = useState(false);

  async function handlePublish() {
    setPublishing(true);

    await fetch(`/api/articles/${article.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        html_content: htmlContent,
        syndicated,
        published: true,
      }),
    });

    setPublishing(false);
    onPublished();
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <span className="rounded-full bg-omni-tag/10 px-3 py-1 text-xs font-medium text-omni-tag">
          {TYPE_LABELS[article.artifact_type]}
        </span>
        <button
          type="button"
          onClick={() => setShowFullEditor(!showFullEditor)}
          className="text-sm text-omni-accent hover:underline"
        >
          {showFullEditor ? "Back to quick review" : "Switch to full editor"}
        </button>
      </div>

      {showFullEditor ? (
        <RichTextEditor content={htmlContent} onChange={setHtmlContent} />
      ) : (
        <div className="space-y-4 mb-6">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-omni-text-muted uppercase tracking-wide">
                Headline
              </span>
              <button
                type="button"
                onClick={() => setEditingTitle(!editingTitle)}
                className="text-xs text-omni-accent"
              >
                {editingTitle ? "Done" : "Edit"}
              </button>
            </div>
            {editingTitle ? (
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field text-lg font-bold"
              />
            ) : (
              <h3 className="text-xl font-bold">{title}</h3>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-omni-text-muted uppercase tracking-wide">
                Intro
              </span>
              <button
                type="button"
                onClick={() => setEditingIntro(!editingIntro)}
                className="text-xs text-omni-accent"
              >
                {editingIntro ? "Done" : "Edit"}
              </button>
            </div>
            {editingIntro ? (
              <textarea
                value={intro}
                onChange={(e) => setIntro(e.target.value)}
                rows={3}
                className="input-field"
              />
            ) : (
              <p className="text-omni-text">{intro}</p>
            )}
          </div>

          <div>
            <span className="text-xs font-medium text-omni-text-muted uppercase tracking-wide">
              Body preview
            </span>
            <p className="text-omni-text-muted mt-1">{extractBodyPreview(htmlContent)}</p>
          </div>
        </div>
      )}

      <div className="border-t border-omni-border/10 pt-4 mb-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={syndicated}
            onChange={(e) => setSyndicated(e.target.checked)}
            className="mt-1"
          />
          <span>
            <span className="font-medium text-sm">
              Also publish to CreatorPress News
            </span>
            <span className="block text-xs text-omni-text-muted mt-0.5">
              Opt-in syndication with attribution and a link back to your channel.
              You can remove it from the hub at any time.
            </span>
          </span>
        </label>
      </div>

      <button
        type="button"
        onClick={handlePublish}
        disabled={publishing}
        className="btn-primary w-full"
      >
        {publishing ? "Publishing…" : "Approve & Publish"}
      </button>
    </div>
  );
}
