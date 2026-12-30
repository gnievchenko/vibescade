import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Send,
  Upload,
} from "lucide-react";
import { GAME_CATEGORIES } from "../../shared/types";
import { api } from "../lib/api";
import { PageHeader } from "../components/PageHeader";

export const SubmitPage: React.FC = () => {
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("arcade");
  const [gameUrl, setGameUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [creatorHandle, setCreatorHandle] = useState("");
  const [creatorDisplayName, setCreatorDisplayName] = useState("");
  const [creatorSocialUrl, setCreatorSocialUrl] = useState("");
  const [submitterNote, setSubmitterNote] = useState("");
  const [websiteHp, setWebsiteHp] = useState(""); // honeypot

  const [thumbMode, setThumbMode] = useState<"upload" | "url">("upload");
  const [videoMode, setVideoMode] = useState<"upload" | "url">("upload");
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedSlug, setSubmittedSlug] = useState("");
  const [turnstileSiteKey, setTurnstileSiteKey] = useState("");

  useEffect(() => {
    api
      .getConfig()
      .then((cfg) => setTurnstileSiteKey(cfg.turnstileSiteKey || ""))
      .catch(() => {});
  }, []);

  const handleFileUpload = async (
    file: File | undefined,
    kind: "thumbnail" | "video",
  ) => {
    if (!file) return;
    setError("");
    if (kind === "thumbnail") setUploadingThumb(true);
    else setUploadingVideo(true);

    try {
      const res = await api.uploadMedia(file, kind);
      if (kind === "thumbnail") setThumbnailUrl(res.url);
      else setVideoUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      if (kind === "thumbnail") setUploadingThumb(false);
      else setUploadingVideo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.submitGame({
        title,
        tagline,
        description,
        category,
        gameUrl,
        thumbnailUrl,
        videoUrl,
        creatorHandle,
        creatorDisplayName,
        creatorSocialUrl,
        submitterNote,
        website_hp: websiteHp,
      });
      setSubmittedSlug(res.slug);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedSlug) {
    return (
      <div className="mx-auto my-12 max-w-xl panel p-8 sm:p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center bg-panel text-aqua">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-4 heading text-2xl">
          Submitted to Vibescade!
        </h1>
        <p className="mt-2 text-sm text-lilac leading-relaxed">
          Your game is now in the curator review queue. Once approved, it will go
          live on Vibescade and start climbing the Hottest & Most Played charts.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="btn btn-hot"
          >
            Back to Arcade
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedSlug("");
              setTitle("");
              setTagline("");
              setDescription("");
              setGameUrl("");
              setThumbnailUrl("");
              setVideoUrl("");
              setSubmitterNote("");
            }}
            className="btn btn-dark"
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-5 py-10">
      <PageHeader
        title="Submit a game"
        intro="Share your own vibecoded game, or nominate a favourite you spotted online. No account needed. Approved games go on the shelves and count towards creator rankings."
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-6 panel p-6 sm:p-8"
      >
        {error && (
          <div className="bg-hot px-4 py-3 font-semibold text-night">
            {error}
          </div>
        )}

        {/* Hidden anti-spam honeypot */}
        <div className="hidden" aria-hidden="true">
          <label>
            Leave this blank
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteHp}
              onChange={(e) => setWebsiteHp(e.target.value)}
            />
          </label>
        </div>

        {/* Game Basics */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">
              Game Title *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Neon Drift 3000"
              className="field mt-1.5"
            />
          </div>

          <div>
            <label className="label">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="field mt-1.5"
            >
              {GAME_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">
            Playable Game URL (HTTPS) *
          </label>
          <input
            type="url"
            required
            value={gameUrl}
            onChange={(e) => setGameUrl(e.target.value)}
            placeholder="https://your-game.example.com"
            className="field mt-1.5"
          />
        </div>

        <div>
          <label className="label">
            One-line Hook / Tagline *
          </label>
          <input
            type="text"
            required
            maxLength={140}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Fast-paced browser canyon flight with live multiplayer rings."
            className="field mt-1.5"
          />
        </div>

        <div>
          <label className="label">
            Full Description & Controls
          </label>
          <textarea
            rows={3}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell players how to play, controls (WASD / mouse / mobile touch), and what makes it fun..."
            className="field mt-1.5"
          />
        </div>

        {/* Media Uploads: Thumbnail + Optional Gameplay Clip */}
        <div className="grid gap-5 sm:grid-cols-2 border-t border-[#8d63bd] pt-5">
          {/* Thumbnail */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 font-semibold text-blush">
                <ImageIcon className="h-3.5 w-3.5 text-aqua" />
                Thumbnail * (16:9)
              </label>
              <button
                type="button"
                onClick={() =>
                  setThumbMode((m) => (m === "upload" ? "url" : "upload"))
                }
                className="inline-flex items-center gap-1 text-sm font-semibold text-aqua hover:text-aqua"
              >
                <Link2 className="h-3 w-3" />
                {thumbMode === "upload" ? "Use URL" : "Upload file"}
              </button>
            </div>

            {thumbMode === "upload" ? (
              <label className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#8d63bd] bg-panel p-5 text-center transition hover:border-sun">
                {uploadingThumb ? (
                  <Loader2 className="h-6 w-6 animate-spin text-aqua" />
                ) : (
                  <Upload className="h-6 w-6 text-lilac" />
                )}
                <span className="mt-2 text-sm font-semibold text-white">
                  {uploadingThumb ? "Uploading..." : "Click to upload PNG/JPG/WebP"}
                </span>
                <span className="mt-0.5 text-sm text-lilac">
                  Max 3 MB · keep the action centred, box art crops the sides
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleFileUpload(e.target.files?.[0], "thumbnail")
                  }
                />
              </label>
            ) : (
              <input
                type="url"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="https://.../thumbnail.png"
                className="field"
              />
            )}

            {thumbnailUrl && (
              <div className="overflow-hidden border border-[#8d63bd] bg-black">
                <img
                  src={thumbnailUrl}
                  alt="Thumbnail preview"
                  className="aspect-video w-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Gameplay Video */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 font-semibold text-blush">
                <Film className="h-3.5 w-3.5 text-aqua" />
                Gameplay Clip (Optional)
              </label>
              <button
                type="button"
                onClick={() =>
                  setVideoMode((m) => (m === "upload" ? "url" : "upload"))
                }
                className="inline-flex items-center gap-1 text-sm font-semibold text-aqua hover:text-aqua"
              >
                <Link2 className="h-3 w-3" />
                {videoMode === "upload" ? "Use URL" : "Upload file"}
              </button>
            </div>

            {videoMode === "upload" ? (
              <label className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#8d63bd] bg-panel p-5 text-center transition hover:border-sun">
                {uploadingVideo ? (
                  <Loader2 className="h-6 w-6 animate-spin text-aqua" />
                ) : (
                  <Upload className="h-6 w-6 text-lilac" />
                )}
                <span className="mt-2 text-sm font-semibold text-white">
                  {uploadingVideo ? "Uploading..." : "Upload short MP4 or WebM clip"}
                </span>
                <span className="mt-0.5 text-sm text-lilac">
                  Max 15 MB · auto-loops on card hover
                </span>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files?.[0], "video")}
                />
              </label>
            ) : (
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://.../gameplay.mp4"
                className="field"
              />
            )}

            {videoUrl && (
              <div className="overflow-hidden border border-[#8d63bd] bg-black">
                <video
                  src={videoUrl}
                  muted
                  loop
                  autoPlay
                  playsInline
                  className="aspect-video w-full object-cover"
                />
              </div>
            )}
          </div>
        </div>

        {/* Creator Attribution */}
        <div className="space-y-4 border-t border-[#8d63bd] pt-5">
          <h2 className="heading text-2xl">
            Creator Attribution
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">
                Creator Handle (X or GitHub) *
              </label>
              <input
                type="text"
                required
                value={creatorHandle}
                onChange={(e) => setCreatorHandle(e.target.value)}
                placeholder="@kairo_dev"
                className="field mt-1.5"
              />
            </div>

            <div>
              <label className="label">
                Creator Display Name
              </label>
              <input
                type="text"
                value={creatorDisplayName}
                onChange={(e) => setCreatorDisplayName(e.target.value)}
                placeholder="Kairo Chen"
                className="field mt-1.5"
              />
            </div>
          </div>

          <div>
            <label className="label">
              Creator Social or Website Link (Optional)
            </label>
            <input
              type="url"
              value={creatorSocialUrl}
              onChange={(e) => setCreatorSocialUrl(e.target.value)}
              placeholder="https://x.com/kairo_dev"
              className="field mt-1.5"
            />
          </div>

          <div>
            <label className="label">
              Note for Curator (Optional, private)
            </label>
            <input
              type="text"
              maxLength={500}
              value={submitterNote}
              onChange={(e) => setSubmitterNote(e.target.value)}
              placeholder="Anything helpful for review (e.g. best played with sound on)"
              className="field mt-1.5"
            />
          </div>
        </div>

        {turnstileSiteKey && (
          <p className="text-sm text-lilac">
            Protected by Cloudflare Turnstile.
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/"
            className="btn btn-dark"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting || uploadingThumb || uploadingVideo}
            className="btn btn-hot"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Submit for Review
          </button>
        </div>
      </form>
    </div>
  );
};
