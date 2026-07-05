const YOUTUBE_REGEX =
  /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;

export function extractYouTubeVideoId(url: string): string | null {
  const match = url.match(YOUTUBE_REGEX);
  return match?.[1] ?? null;
}

export interface YouTubeMetadata {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  publishedAt: string | null;
  channelTitle: string;
}

export async function fetchYouTubeMetadata(
  videoId: string
): Promise<YouTubeMetadata> {
  const apiKey = process.env.YOUTUBE_DATA_API_KEY;
  if (!apiKey) throw new Error("YOUTUBE_DATA_API_KEY not configured");

  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${apiKey}`
  );

  if (!res.ok) {
    if (res.status === 403 || res.status === 404) {
      throw new VideoInaccessibleError();
    }
    throw new YouTubeApiError(`YouTube API error: ${res.status}`);
  }

  const data = await res.json();
  const item = data.items?.[0];

  if (!item) {
    throw new VideoInaccessibleError();
  }

  return {
    videoId,
    title: item.snippet.title,
    thumbnailUrl:
      item.snippet.thumbnails?.maxres?.url ||
      item.snippet.thumbnails?.high?.url ||
      item.snippet.thumbnails?.default?.url ||
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    publishedAt: item.snippet.publishedAt ?? null,
    channelTitle: item.snippet.channelTitle,
  };
}

export interface TranscriptResult {
  text: string;
  source: "captions" | "whisper_fallback";
}

export async function fetchCaptions(videoId: string): Promise<string | null> {
  try {
    const { YoutubeTranscript } = await import("youtube-transcript");
    const segments = await YoutubeTranscript.fetchTranscript(videoId);
    const text = segments.map((s) => s.text).join(" ").replace(/\s+/g, " ").trim();
    return text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

export async function transcribeWithWhisper(
  videoId: string
): Promise<string | null> {
  const apiKey = process.env.YOUTUBE_DATA_API_KEY;
  if (!apiKey || !process.env.OPENAI_API_KEY) return null;

  try {
    const metaRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,status&id=${videoId}&key=${apiKey}`
    );
    if (!metaRes.ok) return null;

    const metaData = await metaRes.json();
    const item = metaData.items?.[0];
    if (!item) return null;

    if (
      item.status?.privacyStatus === "private" ||
      item.contentDetails?.contentRating?.ytRating === "ytAgeRestricted"
    ) {
      throw new VideoInaccessibleError();
    }

    // Whisper fallback requires audio extraction (yt-dlp on server)
    const { execFile } = await import("child_process");
    const { promisify } = await import("util");
    const execFileAsync = promisify(execFile);
    const fs = await import("fs");
    const path = await import("path");
    const os = await import("os");

    const tmpDir = os.tmpdir();
    const audioPath = path.join(tmpDir, `${videoId}.mp3`);
    const audioUrl = `https://www.youtube.com/watch?v=${videoId}`;

    try {
      await execFileAsync(
        "yt-dlp",
        ["-x", "--audio-format", "mp3", "-o", audioPath, audioUrl],
        { timeout: 120000 }
      );

      if (!fs.existsSync(audioPath)) return null;

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const transcription = await openai.audio.transcriptions.create({
        file: fs.createReadStream(audioPath) as unknown as File,
        model: "whisper-1",
      });

      fs.unlinkSync(audioPath);
      return transcription.text;
    } catch {
      if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);
      return null;
    }
  } catch (err) {
    if (err instanceof VideoInaccessibleError) throw err;
    return null;
  }
}

export async function extractTranscript(
  videoId: string
): Promise<TranscriptResult> {
  const captions = await fetchCaptions(videoId);
  if (captions && captions.length > 50) {
    return { text: captions, source: "captions" };
  }

  const whisperText = await transcribeWithWhisper(videoId);
  if (whisperText && whisperText.length > 0) {
    return { text: whisperText, source: "whisper_fallback" };
  }

  throw new TranscriptUnavailableError();
}

export class VideoInaccessibleError extends Error {
  code = "VIDEO_INACCESSIBLE" as const;
  constructor() {
    super("Video is private, age-restricted, or unavailable");
  }
}

export class TranscriptUnavailableError extends Error {
  code = "TRANSCRIPT_UNAVAILABLE" as const;
  constructor() {
    super("No captions available and audio transcription failed");
  }
}

export class YouTubeApiError extends Error {
  code = "GENERATION_FAILED" as const;
  constructor(message: string) {
    super(message);
  }
}
