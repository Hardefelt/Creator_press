import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-omni-border/10 bg-omni-surface mt-auto">
      <div className="reading-column px-4 py-8 text-sm text-omni-text-muted">
        <p className="mb-2">
          Content published by third-party creators; views expressed are their own.
        </p>
        <p>
          Creators retain ownership of their content and grant CreatorPress a license to
          publish with attribution.{" "}
          <Link href="/terms" className="underline">
            Terms of Service
          </Link>
        </p>
      </div>
    </footer>
  );
}
