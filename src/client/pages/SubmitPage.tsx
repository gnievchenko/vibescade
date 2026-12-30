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
      <div className="mx-auto max-w-xl rounded-3xl border border-emerald-400/30 bg-[#111522] p-8 sm:p-10 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-white">
          Submitted to Vibescade!
        </h1>
        <p className="mt-2 text-sm text-slate-300 leading-relaxed">
          Your game is now in the curator review queue. Once approved, it will go
          live on Vibescade and start climbing the Hottest & Most Played charts.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:brightness-110"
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
            className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Submit a Game
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Share your own vibecoded game — or nominate a favorite you spotted online.
          No account needed; approved games appear in the arcade and creator rankings.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-white/10 bg-[#111522] p-6 sm:p-8 shadow-xl"
      >
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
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
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Game Title *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Neon Drift 3000"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0E17] px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400/60"
            >
              {GAME_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.emoji} {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Playable Game URL (HTTPS) *
          </label>
          <input
            type="url"
            required
            value={gameUrl}
            onChange={(e) => setGameUrl(e.target.value)}
            placeholder="https://your-game.example.com"
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
            One-line Hook / Tagline *
          </label>
          <input
            type="text"
            required
            maxLength={140}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Fast-paced browser canyon flight with live multiplayer rings."
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Full Description & Controls
          </label>
          <textarea
            rows={3}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell players how to play, controls (WASD / mouse / mobile touch), and what makes it fun..."
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
          />
        </div>

        {/* Media Uploads: Thumbnail + Optional Gameplay Clip */}
        <div className="grid gap-5 sm:grid-cols-2 border-t border-white/10 pt-5">
          {/* Thumbnail */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <ImageIcon className="h-3.5 w-3.5 text-cyan-400" />
                Thumbnail * (16:9)
              </label>
              <button
                type="button"
                onClick={() =>
                  setThumbMode((m) => (m === "upload" ? "url" : "upload"))
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
              >
                <Link2 className="h-3 w-3" />
                {thumbMode === "upload" ? "Use URL" : "Upload file"}
              </button>
            </div>

            {thumbMode === "upload" ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-black/25 p-5 text-center transition hover:border-cyan-400/50">
                {uploadingThumb ? (
                  <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
                ) : (
                  <Upload className="h-6 w-6 text-slate-400" />
                )}
                <span className="mt-2 text-xs font-semibold text-slate-200">
                  {uploadingThumb ? "Uploading..." : "Click to upload PNG/JPG/WebP"}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
                  Max 3 MB · stored on Cloudflare R2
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
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
              />
            )}

            {thumbnailUrl && (
              <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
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
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Film className="h-3.5 w-3.5 text-fuchsia-400" />
                Gameplay Clip (Optional)
              </label>
              <button
                type="button"
                onClick={() =>
                  setVideoMode((m) => (m === "upload" ? "url" : "upload"))
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
              >
                <Link2 className="h-3 w-3" />
                {videoMode === "upload" ? "Use URL" : "Upload file"}
              </button>
            </div>

            {videoMode === "upload" ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-black/25 p-5 text-center transition hover:border-fuchsia-400/50">
                {uploadingVideo ? (
                  <Loader2 className="h-6 w-6 animate-spin text-fuchsia-400" />
                ) : (
                  <Upload className="h-6 w-6 text-slate-400" />
                )}
                <span className="mt-2 text-xs font-semibold text-slate-200">
                  {uploadingVideo ? "Uploading..." : "Upload short MP4 or WebM clip"}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">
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
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
              />
            )}

            {videoUrl && (
              <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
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
        <div className="space-y-4 border-t border-white/10 pt-5">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-300">
            Creator Attribution
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Creator Handle (X or GitHub) *
              </label>
              <input
                type="text"
                required
                value={creatorHandle}
                onChange={(e) => setCreatorHandle(e.target.value)}
                placeholder="@kairo_dev"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Creator Display Name
              </label>
              <input
                type="text"
                value={creatorDisplayName}
                onChange={(e) => setCreatorDisplayName(e.target.value)}
                placeholder="Kairo Chen"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Creator Social or Website Link (Optional)
            </label>
            <input
              type="url"
              value={creatorSocialUrl}
              onChange={(e) => setCreatorSocialUrl(e.target.value)}
              placeholder="https://x.com/kairo_dev"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Note for Curator (Optional, private)
            </label>
            <input
              type="text"
              maxLength={500}
              value={submitterNote}
              onChange={(e) => setSubmitterNote(e.target.value)}
              placeholder="Anything helpful for review (e.g. best played with sound on)"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400/60"
            />
          </div>
        </div>

        {turnstileSiteKey && (
          <p className="text-xs text-slate-400">
            Protected by Cloudflare Turnstile.
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/"
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/5"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting || uploadingThumb || uploadingVideo}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110 disabled:opacity-50"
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
