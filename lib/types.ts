export type VoiceSampleSource = "transcript_excerpt" | "manual_upload";
export type TranscriptSource = "captions" | "whisper_fallback";
export type ContentType =
  | "cooking"
  | "diy_tutorial"
  | "history"
  | "business_finance"
  | "commentary"
  | "vlog_personal"
  | "other";
export type VideoStatus = "pending" | "processing" | "completed" | "failed";
export type ArtifactType = "blog" | "newsletter" | "thread";
export type InspirationMode = "own_back_catalog" | "reference_video" | "none";
export type ModerationStatus = "unreviewed" | "flagged" | "approved" | "removed";
export type GenerationStage =
  | "extracting_transcript"
  | "classifying_content"
  | "writing"
  | "finalizing";

export interface User {
  id: string;
  email: string;
  tier: string;
  credits_remaining: number;
  display_name: string | null;
  brand_voice_notes: string | null;
  created_at: string;
}

export interface VoiceSample {
  id: string;
  user_id: string;
  sample_text: string;
  source: VoiceSampleSource;
  created_at: string;
}

export interface Video {
  id: string;
  user_id: string;
  youtube_url: string;
  youtube_video_id: string;
  youtube_title: string | null;
  thumbnail_url: string | null;
  published_at: string | null;
  transcript: string | null;
  transcript_source: TranscriptSource | null;
  transcript_quality_flag: boolean;
  content_type: ContentType | null;
  status: VideoStatus;
  failure_reason: string | null;
  content_license: string | null;
  generation_stage: GenerationStage | null;
  created_at: string;
}

export interface Article {
  id: string;
  video_id: string;
  user_id: string;
  artifact_type: ArtifactType;
  inspiration_mode: InspirationMode;
  reference_video_id: string | null;
  title: string;
  seo_content: string | null;
  html_content: string;
  tone: string | null;
  edit_time_seconds: number | null;
  word_count: number;
  syndicated: boolean;
  syndicated_at: string | null;
  moderation_status: ModerationStatus;
  created_at: string;
  published_at: string | null;
}

export interface CreditCost {
  artifact_type: ArtifactType;
  cost: number;
}

export interface CreditTransaction {
  id: string;
  user_id: string;
  amount: number;
  reason: string;
  video_id: string | null;
  article_id: string | null;
  created_at: string;
}

export interface VideoWithArticles extends Video {
  articles: Article[];
}

export interface ArticleWithRelations extends Article {
  video: Video;
  user: Pick<User, "display_name" | "email">;
}

export type ApiErrorCode =
  | "INSUFFICIENT_CREDITS"
  | "TRANSCRIPT_UNAVAILABLE"
  | "VIDEO_INACCESSIBLE"
  | "GENERATION_FAILED"
  | "UNAUTHORIZED"
  | "VALIDATION_ERROR";

export interface GenerateArticleRequest {
  youtube_url: string;
  artifact_types: ArtifactType[];
  inspiration_mode: InspirationMode;
  reference_video_id?: string;
}

export interface GenerateArticleResponse {
  video_id: string;
  articles: Article[];
  transcript_quality_flag: boolean;
  stage: GenerationStage;
}
