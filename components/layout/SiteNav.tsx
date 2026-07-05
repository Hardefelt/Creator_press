import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export async function SiteNav() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return (
      <header className="border-b border-omni-border/10 bg-omni-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-[family-name:var(--font-display)] text-xl font-bold text-omni-headline no-underline">
            CreatorPress
          </Link>
        </div>
      </header>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const hubPublic = process.env.NEXT_PUBLIC_HUB_PUBLIC === "true";
  let showNewsLink = hubPublic;

  if (!showNewsLink) {
    const { count } = await supabase
      .from("articles")
      .select("*", { count: "exact", head: true })
      .eq("syndicated", true);
    showNewsLink = (count ?? 0) >= 50;
  }

  return (
    <header className="border-b border-omni-border/10 bg-omni-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="font-[family-name:var(--font-display)] text-xl font-bold text-omni-headline no-underline">
          CreatorPress
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          {showNewsLink && (
            <Link href="/news" className="text-omni-text hover:text-omni-accent">
              News
            </Link>
          )}
          {user ? (
            <Link href="/dashboard" className="btn-primary text-sm">
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="text-omni-text hover:text-omni-accent">
                Sign in
              </Link>
              <Link href="/signup" className="btn-primary text-sm">
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
