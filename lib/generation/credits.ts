import type { SupabaseClient } from "@supabase/supabase-js";
import type { ArtifactType } from "@/lib/types";

export async function getCreditCosts(
  supabase: SupabaseClient
): Promise<Record<ArtifactType, number>> {
  const { data } = await supabase.from("credit_costs").select("*");
  const costs: Record<string, number> = { blog: 1, newsletter: 1, thread: 1 };
  for (const row of data ?? []) {
    costs[row.artifact_type] = row.cost;
  }
  return costs as Record<ArtifactType, number>;
}

export async function checkCredits(
  supabase: SupabaseClient,
  userId: string,
  artifactTypes: ArtifactType[]
): Promise<{ sufficient: boolean; required: number; available: number }> {
  const costs = await getCreditCosts(supabase);
  const required = artifactTypes.reduce((sum, t) => sum + (costs[t] ?? 1), 0);

  const { data: user } = await supabase
    .from("users")
    .select("credits_remaining")
    .eq("id", userId)
    .single();

  const available = user?.credits_remaining ?? 0;
  return { sufficient: available >= required, required, available };
}

export async function deductCredit(
  supabase: SupabaseClient,
  userId: string,
  artifactType: ArtifactType,
  videoId: string,
  articleId: string
): Promise<void> {
  const costs = await getCreditCosts(supabase);
  const cost = costs[artifactType] ?? 1;

  const { error } = await supabase.rpc("apply_credit_transaction", {
    p_user_id: userId,
    p_amount: -cost,
    p_reason: `Generated ${artifactType}`,
    p_video_id: videoId,
    p_article_id: articleId,
  });

  if (error) throw new Error(`Credit deduction failed: ${error.message}`);
}

export async function refundCredit(
  supabase: SupabaseClient,
  userId: string,
  artifactType: ArtifactType,
  videoId: string,
  articleId?: string
): Promise<void> {
  const costs = await getCreditCosts(supabase);
  const cost = costs[artifactType] ?? 1;

  await supabase.rpc("refund_credit", {
    p_user_id: userId,
    p_amount: cost,
    p_reason: `Refund: ${artifactType} generation failed`,
    p_video_id: videoId,
    p_article_id: articleId ?? null,
  });
}
