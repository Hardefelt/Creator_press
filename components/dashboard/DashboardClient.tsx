"use client";

import { useState } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { VoiceOnboarding } from "@/components/dashboard/VoiceOnboarding";
import { GenerateForm } from "@/components/dashboard/GenerateForm";
import { VideoHistory } from "@/components/dashboard/VideoHistory";
import type { VideoWithArticles, ArtifactType } from "@/lib/types";

interface DashboardClientProps {
  displayName: string;
  tier: string;
  needsOnboarding: boolean;
  creditsRemaining: number;
  creditCosts: { artifact_type: ArtifactType; cost: number }[];
  pastVideos: { id: string; youtube_title: string | null; youtube_video_id: string }[];
  videos: VideoWithArticles[];
}

export function DashboardClient({
  displayName,
  tier,
  needsOnboarding: initialNeedsOnboarding,
  creditsRemaining: initialCredits,
  creditCosts,
  pastVideos,
  videos: initialVideos,
}: DashboardClientProps) {
  const [needsOnboarding, setNeedsOnboarding] = useState(initialNeedsOnboarding);
  const [videos] = useState(initialVideos);
  const [credits] = useState(initialCredits);

  function handleRefresh() {
    window.location.reload();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <DashboardHeader
        displayName={displayName}
        creditsRemaining={credits}
        tier={tier}
      />

      {needsOnboarding ? (
        <VoiceOnboarding onComplete={() => setNeedsOnboarding(false)} />
      ) : (
        <>
          <GenerateForm
            creditsRemaining={credits}
            creditCosts={creditCosts}
            pastVideos={pastVideos}
            onGenerated={handleRefresh}
          />

          <div className="mt-12">
            <VideoHistory videos={videos} onUpdate={handleRefresh} />
          </div>
        </>
      )}
    </div>
  );
}
