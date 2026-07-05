import type { SupabaseClient } from "@supabase/supabase-js";
import type { ArtifactType, Article } from "@/lib/types";

export async function findExistingArticle(
  supabase: SupabaseClient,
  userId: string,
  videoId: string,
  artifactType: ArtifactType
): Promise<Article | null> {
  const { data } = await supabase
    .from("articles")
    .select("*")
    .eq("user_id", userId)
    .eq("video_id", videoId)
    .eq("artifact_type", artifactType)
    .maybeSingle();

  return data as Article | null;
}

export async function findExistingArticles(
  supabase: SupabaseClient,
  userId: string,
  videoId: string,
  artifactTypes: ArtifactType[]
): Promise<Article[]> {
  const { data } = await supabase
    .from("articles")
    .select("*")
    .eq("user_id", userId)
    .eq("video_id", videoId)
    .in("artifact_type", artifactTypes);

  return (data ?? []) as Article[];
}
