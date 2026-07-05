export default function TermsPage() {
  return (
    <div className="reading-column px-4 py-16">
      <h1 className="text-3xl font-bold mb-6">Terms of Service</h1>
      <div className="prose space-y-4 text-omni-text">
        <p>
          CreatorPress is a platform that helps creators convert video content into written
          articles. By using CreatorPress, you agree to the following terms.
        </p>
        <h2 className="text-xl font-semibold mt-8">Content Ownership</h2>
        <p>
          You retain full ownership of all content you create and publish through CreatorPress.
          By opting in to syndication on CreatorPress News, you grant CreatorPress a non-exclusive
          license to publish your content with attribution and a link back to your channel.
        </p>
        <h2 className="text-xl font-semibold mt-8">Third-Party Content</h2>
        <p>
          Content published by third-party creators on CreatorPress News reflects the views of
          those creators only. CreatorPress does not endorse or verify third-party content.
        </p>
        <p className="text-sm text-omni-text-muted mt-8">
          This document is a placeholder and should be reviewed by legal counsel before scaling
          beyond the initial seed phase.
        </p>
      </div>
    </div>
  );
}
