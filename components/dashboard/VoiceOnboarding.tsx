"use client";

import { useState } from "react";

interface VoiceOnboardingProps {
  onComplete: () => void;
}

export function VoiceOnboarding({ onComplete }: VoiceOnboardingProps) {
  const [notes, setNotes] = useState("");
  const [samples, setSamples] = useState(["", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const voiceSamples = samples.filter((s) => s.trim().length >= 10);

    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brand_voice_notes: notes,
        voice_samples: voiceSamples.length > 0 ? voiceSamples : undefined,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to save");
      setLoading(false);
      return;
    }

    onComplete();
  }

  return (
    <div className="card mb-8">
      <h2 className="text-xl font-bold mb-2">Tell us about your voice</h2>
      <p className="text-omni-text-muted mb-6 text-sm">
        Help us match your writing style. This takes about a minute and makes
        your generated content sound like you.
      </p>

      {error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="voice-notes" className="block text-sm font-medium mb-1">
            Describe your brand voice
          </label>
          <textarea
            id="voice-notes"
            required
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="input-field"
            placeholder="e.g. Casual and conversational, uses humor, avoids jargon, speaks directly to the audience..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Past writing samples (optional, up to 3)
          </label>
          {samples.map((sample, i) => (
            <textarea
              key={i}
              rows={3}
              value={sample}
              onChange={(e) => {
                const next = [...samples];
                next[i] = e.target.value;
                setSamples(next);
              }}
              className="input-field mb-2"
              placeholder={`Sample ${i + 1}: paste a paragraph from a blog post, newsletter, or transcript...`}
            />
          ))}
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "Saving…" : "Save & continue"}
        </button>
      </form>
    </div>
  );
}
