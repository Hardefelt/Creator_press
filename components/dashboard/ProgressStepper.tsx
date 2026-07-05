"use client";

const STAGES = [
  { key: "extracting_transcript", label: "Extracting transcript" },
  { key: "classifying_content", label: "Classifying content" },
  { key: "writing", label: "Writing in your voice" },
  { key: "finalizing", label: "Finalizing" },
] as const;

interface ProgressStepperProps {
  currentStage: string | null;
  isActive: boolean;
}

export function ProgressStepper({ currentStage, isActive }: ProgressStepperProps) {
  if (!isActive) return null;

  const currentIndex = STAGES.findIndex((s) => s.key === currentStage);

  return (
    <div className="card mb-8">
      <p className="text-sm font-medium mb-4">Generating your content…</p>
      <div className="space-y-3">
        {STAGES.map((stage, i) => {
          const isComplete = currentIndex > i;
          const isCurrent = currentIndex === i;

          return (
            <div key={stage.key} className="flex items-center gap-3">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  isComplete
                    ? "bg-omni-tag text-white"
                    : isCurrent
                      ? "bg-omni-accent text-white animate-pulse"
                      : "bg-omni-border/20 text-omni-text-muted"
                }`}
              >
                {isComplete ? "✓" : i + 1}
              </div>
              <span
                className={`text-sm ${
                  isCurrent ? "font-medium text-omni-headline" : "text-omni-text-muted"
                }`}
              >
                {stage.label}
                {isCurrent && " →"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
