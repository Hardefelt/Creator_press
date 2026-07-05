import Link from "next/link";

export default function HomePage() {
  return (
    <div className="reading-column px-4 py-16 md:py-24">
      <h1 className="text-4xl md:text-5xl font-bold mb-6">
        Turn your videos into written content
      </h1>
      <p className="text-lg text-omni-text-muted mb-8 max-w-xl">
        CreatorPress converts YouTube videos into blog posts, newsletters, and
        threads — written in your voice, ready to publish.
      </p>
      <div className="flex flex-wrap gap-4">
        <Link href="/signup" className="btn-primary">
          Get started free
        </Link>
        <Link href="/login" className="btn-secondary">
          Sign in
        </Link>
      </div>
    </div>
  );
}
