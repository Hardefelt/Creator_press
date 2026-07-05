import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { sanitizeHtml } from "@/lib/sanitize";
import { YouTubeEmbed } from "@/components/blog/YouTubeEmbed";
import type { ArticleWithRelations } from "@/lib/types";

interface PageProps {
  params: Promise<{ articleId: string }>;
}

async function getArticle(articleId: string): Promise<ArticleWithRelations | null> {
  const supabase = await createClient();

  const { data: article } = await supabase
    .from("articles")
    .select("*")
    .eq("id", articleId)
    .not("published_at", "is", null)
    .single();

  if (!article) return null;

  const { data: video } = await supabase
    .from("videos")
    .select("*")
    .eq("id", article.video_id)
    .single();

  const { data: user } = await supabase
    .from("users")
    .select("display_name, email")
    .eq("id", article.user_id)
    .single();

  if (!video || !user) return null;

  return { ...article, video, user } as ArticleWithRelations;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { articleId } = await params;
  const article = await getArticle(articleId);

  if (!article) return { title: "Article not found" };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const description = article.seo_content ?? article.title;

  return {
    title: article.title,
    description,
    openGraph: {
      title: article.title,
      description,
      type: "article",
      publishedTime: article.published_at ?? undefined,
      authors: [article.user.display_name ?? "Creator"],
      url: `${siteUrl}/blog/${articleId}`,
      images: article.video.thumbnail_url
        ? [{ url: article.video.thumbnail_url }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: article.video.thumbnail_url ? [article.video.thumbnail_url] : undefined,
    },
  };
}

export default async function BlogArticlePage({ params }: PageProps) {
  const { articleId } = await params;
  const article = await getArticle(articleId);

  if (!article) notFound();

  const safeHtml = sanitizeHtml(article.html_content);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const creatorName = article.user.display_name ?? "Creator";
  const channelUrl = `https://www.youtube.com/watch?v=${article.video.youtube_video_id}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.seo_content,
    datePublished: article.published_at,
    dateModified: article.published_at,
    author: {
      "@type": "Person",
      name: creatorName,
    },
    publisher: {
      "@type": "Organization",
      name: "CreatorPress",
      url: siteUrl,
    },
    mainEntityOfPage: `${siteUrl}/blog/${articleId}`,
    image: article.video.thumbnail_url,
  };

  return (
    <article className="py-8 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="reading-column px-4">
        <header className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-6 leading-tight">
            {article.title}
          </h1>

          <div className="flex items-center gap-4 pb-6 border-b border-omni-border/10">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-omni-accent text-white font-bold text-lg">
              {creatorName.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-omni-headline">{creatorName}</p>
              <Link
                href={channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-omni-accent font-medium hover:underline"
              >
                Watch on YouTube →
              </Link>
            </div>
          </div>
        </header>

        <YouTubeEmbed
          videoId={article.video.youtube_video_id}
          title={article.video.youtube_title ?? article.title}
        />

        <div
          className="article-body"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      </div>
    </article>
  );
}
