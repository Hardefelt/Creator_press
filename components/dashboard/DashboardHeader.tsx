interface DashboardHeaderProps {
  displayName: string;
  creditsRemaining: number;
  tier: string;
}

export function DashboardHeader({
  displayName,
  creditsRemaining,
  tier,
}: DashboardHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-6 border-b border-omni-border/10">
      <div>
        <p className="text-sm text-omni-text-muted">Welcome back</p>
        <h1 className="text-2xl font-bold">{displayName}</h1>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm text-omni-text-muted">Credits remaining</p>
          <p className="text-2xl font-bold text-omni-accent">{creditsRemaining}</p>
        </div>
        <span className="rounded-full bg-omni-tag/10 px-3 py-1 text-xs font-medium text-omni-tag capitalize">
          {tier} tier
        </span>
      </div>
    </header>
  );
}
