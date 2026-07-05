export function assessTranscriptQuality(
  transcript: string,
  source: "captions" | "whisper_fallback"
): boolean {
  if (transcript.length < 100) return true;

  const words = transcript.split(/\s+/);
  if (words.length < 20) return true;

  // Detect garbled/repetitive auto-caption patterns
  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  const uniqueRatio = uniqueWords.size / words.length;
  if (uniqueRatio < 0.3) return true;

  // Detect excessive bracketed sound effects from auto-captions
  const bracketCount = (transcript.match(/\[.*?\]/g) ?? []).length;
  if (bracketCount > words.length * 0.1) return true;

  // Whisper fallback is inherently lower confidence for quality assessment
  if (source === "whisper_fallback" && transcript.length < 200) return true;

  // Detect low-confidence markers
  if (transcript.includes("♪") || transcript.includes("...")) {
    const ellipsisRatio =
      (transcript.match(/\.\.\./g) ?? []).length / words.length;
    if (ellipsisRatio > 0.05) return true;
  }

  return false;
}
