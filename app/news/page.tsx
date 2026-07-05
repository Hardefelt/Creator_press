import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "CreatorPress News",
  description: "Syndicated articles from creators across the platform.",
};

export default async function NewsPage() {
  const supabase = await createClient();

  const { data: articles } = await supabase
    .from("articles")
    .select("id, title, seo_content, syndicated_at, published_at, user_id, video_id")
    .eq("syndicated", true)
    .not("published_at", "is", null)
    .order("syndicated_at", { ascending: false });

  const enriched = await Promise.all(
    (articles ?? []).map(async (article) => {
      const [{ data: user }, { data: video }] = await Promise.all([
        supabase.from("users").select("display_name").eq("id", article.user_id).single(),
        supabase.from("videos").select("thumbnail_url, youtube_title").eq("id", article.video_id).single(),
      ]);
      return { ...article, user, video };
    })
  );

  return (
    <div className="py-8 md:py-12">
      <div className="mx-auto max-w-4xl px-4">
        <header className="mb-10 pb-6 border-b border-omni-border/10">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">CreatorPress News</h1>
          <p className="text-omni-text-muted">
            Articles syndicated by creators, with attribution and links back to their channels.
          </p>
        </header>

        {enriched.length === 0 ? (
          <p className="text-omni-text-muted text-center py-12">
            No syndicated articles yet. Check back soon.
          </p>
        ) : (
          <div className="space-y-8">
            {enriched.map((article) => (
              <article
                key={article.id}
                className="group flex flex-col sm:flex-row gap-4 pb-8 border-b border-omni-border/10 last:border-0"
              >
                {article.video?.thumbnail_url && (
                  <div className="relative aspect-video sm:w-48 sm:shrink-0 rounded-md overflow-hidden">
                    <Image
                      src={article.video.thumbnail_url}
                      alt=""
                      fill
                      className="object-cover"
                    />
                  </div>
                )}
                <div>
                  <Link href={`/blog/${article.id}`} className="no-underline">
                    <h2 className="text-xl font-bold group-hover:text-omni-accent transition-colors mb-2">
                      {article.title}
                    </h2>
                  </Link>
                  <p className="text-sm text-omni-text-muted mb-2">
                    By {article.user?.display_name ?? "Creator"}
                    {article.syndicated_at && (
                      <> · {new Date(article.syndicated_at).toLocaleDateString()}</>
                    )}
                  </p>
                  {article.seo_content && (
                    <p className="text-omni-text line-clamp-2">{article.seo_content}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
