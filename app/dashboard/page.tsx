import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import type { VideoWithArticles } from "@/lib/types";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  const { data: creditCosts } = await supabase.from("credit_costs").select("*");

  const { data: videos } = await supabase
    .from("videos")
    .select("*, articles(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const pastVideos = (videos ?? []).map((v) => ({
    id: v.id,
    youtube_title: v.youtube_title,
    youtube_video_id: v.youtube_video_id,
  }));

  return (
    <DashboardClient
      displayName={profile?.display_name ?? "Creator"}
      tier={profile?.tier ?? "free"}
      needsOnboarding={!profile?.brand_voice_notes}
      creditsRemaining={profile?.credits_remaining ?? 0}
      creditCosts={creditCosts ?? []}
      pastVideos={pastVideos}
      videos={(videos ?? []) as VideoWithArticles[]}
    />
  );
}
