/**
 * Seed hub content with CC BY 3.0 licensed videos only.
 *
 * Usage:
 *   SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... npx tsx scripts/seed-hub-content.ts
 *
 * IMPORTANT: Only add videos with documented CC BY 3.0 license.
 * Do NOT seed with arbitrary scraped videos lacking permission basis.
 */

import { createClient } from "@supabase/supabase-js";

const SEED_VIDEOS: Array<{
  youtube_url: string;
  youtube_video_id: string;
  youtube_title: string;
  content_license: string;
  thumbnail_url: string;
}> = [
  // Replace with real CC BY 3.0 licensed YouTube video IDs before running.
  // Example placeholder structure — DO NOT use without verifying license:
  // {
  //   youtube_url: "https://www.youtube.com/watch?v=XXXXXXXXXXX",
  //   youtube_video_id: "XXXXXXXXXXX",
  //   youtube_title: "Example CC BY 3.0 Video Title",
  //   content_license: "CC BY 3.0",
  //   thumbnail_url: "https://i.ytimg.com/vi/XXXXXXXXXXX/hqdefault.jpg",
  // },
];

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  if (SEED_VIDEOS.length === 0) {
    console.log("No seed videos configured.");
    console.log("Add CC BY 3.0 licensed videos to SEED_VIDEOS array before running.");
    process.exit(0);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Use a dedicated seed user or the first admin user
  const seedUserId = process.env.SEED_USER_ID;
  if (!seedUserId) {
    console.error("Set SEED_USER_ID to the UUID of the user who owns seed content.");
    process.exit(1);
  }

  for (const seed of SEED_VIDEOS) {
    if (!seed.content_license || seed.content_license === "placeholder") {
      console.error(`Skipping ${seed.youtube_video_id}: missing valid content_license`);
      continue;
    }

    console.log(`Seeding: ${seed.youtube_title} (${seed.content_license})`);

    const { data: video, error: videoError } = await supabase
      .from("videos")
      .upsert(
        {
          user_id: seedUserId,
          youtube_url: seed.youtube_url,
          youtube_video_id: seed.youtube_video_id,
          youtube_title: seed.youtube_title,
          thumbnail_url: seed.thumbnail_url,
          content_license: seed.content_license,
          status: "completed",
        },
        { onConflict: "user_id,youtube_video_id" }
      )
      .select()
      .single();

    if (videoError) {
      console.error(`  Video error: ${videoError.message}`);
      continue;
    }

    const { error: articleError } = await supabase.from("articles").upsert(
      {
        video_id: video.id,
        user_id: seedUserId,
        artifact_type: "blog",
        title: seed.youtube_title,
        html_content: `<h1>${seed.youtube_title}</h1><p>Seed content placeholder — replace with generated article.</p>`,
        seo_content: seed.youtube_title,
        word_count: 10,
        syndicated: true,
        syndicated_at: new Date().toISOString(),
        published_at: new Date().toISOString(),
      },
      { onConflict: "user_id,video_id,artifact_type" }
    );

    if (articleError) {
      console.error(`  Article error: ${articleError.message}`);
    } else {
      console.log(`  ✓ Seeded successfully`);
    }
  }

  const { count } = await supabase
    .from("articles")
    .select("*", { count: "exact", head: true })
    .eq("syndicated", true);

  console.log(`\nTotal syndicated articles: ${count ?? 0}`);
  if ((count ?? 0) >= 50) {
    console.log("Hub threshold reached — set NEXT_PUBLIC_HUB_PUBLIC=true to show in nav.");
  }
}

main().catch(console.error);
