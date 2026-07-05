interface TimestampCalloutProps {
  label: string;
  seconds: number;
  videoId: string;
}

function formatTimestamp(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function TimestampCallout({ label, seconds, videoId }: TimestampCalloutProps) {
  const timestamp = formatTimestamp(seconds);
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?start=${seconds}&autoplay=1`;

  return (
    <aside className="my-6 rounded-md border border-omni-accent/20 bg-omni-accent/5 px-4 py-3">
      <p className="text-sm">
        <span className="font-medium">{label}</span> starting at{" "}
        <a
          href={embedUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-omni-accent hover:underline"
        >
          {timestamp} →
        </a>
      </p>
    </aside>
  );
}
