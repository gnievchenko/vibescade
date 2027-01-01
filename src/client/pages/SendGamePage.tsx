import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Film, Image, Loader2, Send, UserRound } from "lucide-react";
import { MAX_AVATAR_BYTES, MAX_CLIP_BYTES, MAX_SCREENSHOT_BYTES } from "../../shared/types";
import { PageHeader } from "../components/PageHeader";
import { sendSubmission } from "../lib/submissions";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

/** People paste links without https:// */
function withHttps(raw: string): string {
  const link = raw.trim();
  return !link || /^[a-z]+:\/\//i.test(link) ? link : `https://${link}`;
}

function checkLink(raw: string, name: string): string {
  const link = withHttps(raw).replace(/^http:/i, "https:");
  if (!URL.canParse(link) || !new URL(link).hostname.includes(".")) {
    throw new Error(`${name} does not look like a web address.`);
  }
  return link;
}

function checkImage(file: File, name: string, maxBytes: number) {
  if (!IMAGE_TYPES.includes(file.type)) {
    throw new Error(`${name} needs to be a PNG, JPG or WebP file.`);
  }
  if (file.size > maxBytes) {
    throw new Error(`${name} can be ${maxBytes / 1_000_000} MB at most.`);
  }
}

function usePreview(file: File | null): string {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) return setUrl("");
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

const ScreenshotPicker: React.FC<{
  name: string;
  file: File | null;
  onPick: (file: File | undefined) => void;
}> = ({ name, file, onPick }) => {
  const preview = usePreview(file);
  return (
    <label className="relative flex aspect-video cursor-pointer flex-col items-center justify-center border-2 border-dashed border-[#8d63bd] bg-night p-2 text-center focus-within:border-aqua hover:border-sun">
      {preview ? (
        <>
          <img src={preview} alt="" className="absolute inset-0 h-full w-full object-contain" />
          <span className="absolute inset-x-0 bottom-0 bg-ink/85 py-1 font-semibold">Change</span>
        </>
      ) : (
        <>
          <Image aria-hidden="true" className="h-7 w-7 text-aqua" />
          <span className="mt-1 font-semibold">{name.split(" ")[0]}</span>
        </>
      )}
      <input
        type="file"
        accept={IMAGE_TYPES.join(",")}
        aria-label={name}
        className="sr-only"
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
};

/** The static site's submit form. A submission shows up only after it is approved. */
export const SendGamePage: React.FC = () => {
  const [gameUrl, setGameUrl] = useState("");
  const [socialUrl, setSocialUrl] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [screenshots, setScreenshots] = useState<(File | null)[]>([null, null]);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [website, setWebsite] = useState(""); // honeypot
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const videoPreview = usePreview(video);
  const avatarPreview = usePreview(avatar);
  const sending = progress !== null;

  const pickVideo = (file: File | undefined) => {
    if (!file) return;
    setVideo(null);
    if (!VIDEO_TYPES.includes(file.type)) {
      return setError("The video needs to be an MP4, MOV or WebM file.");
    }
    if (file.size > MAX_CLIP_BYTES) {
      return setError(
        `That video is ${Math.ceil(file.size / 1_000_000)} MB. Please trim it to 25 MB or less.`,
      );
    }
    setError("");
    setVideo(file);
  };

  const pickAvatar = (file: File | undefined) => {
    if (!file) return;
    setAvatar(null);
    try {
      checkImage(file, "The profile picture", MAX_AVATAR_BYTES);
      setError("");
      setAvatar(file);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const setScreenshot = (index: number, file: File | null) =>
    setScreenshots((now) => now.map((old, i) => (i === index ? file : old)));

  const pickScreenshot = (index: number, file: File | undefined) => {
    if (!file) return;
    setScreenshot(index, null);
    try {
      checkImage(file, "The screenshot", MAX_SCREENSHOT_BYTES);
      setError("");
      setScreenshot(index, file);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setError("");
    try {
      const links = {
        gameUrl: checkLink(gameUrl, "The game link"),
        socialUrl: checkLink(socialUrl, "Your social link"),
      };
      if (!video) throw new Error("Add a gameplay video first.");
      const shots = screenshots.filter((file) => file !== null);
      if (shots.length < 2) throw new Error("Add two screenshots of the game first.");
      setProgress(0);
      await sendSubmission(
        { ...links, website, video, screenshots: shots, avatar },
        setProgress,
      );
      setSent(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setProgress(null);
    }
  };

  if (sent) {
    return (
      <div className="px-5 py-14">
        <div className="panel mx-auto max-w-xl p-10 text-center">
          <h1 className="heading text-4xl text-sun">Got it, thank you!</h1>
          <p className="mt-3 text-[17px] text-lilac">
            We play every game before it goes on the shelf. If yours makes it, you will find it
            in the arcade.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-4">
            <Link to="/" className="btn btn-hot">
              Back to the arcade
            </Link>
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => {
                setSent(false);
                setGameUrl("");
                setVideo(null);
                setScreenshots([null, null]);
              }}
            >
              Send another game
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-5 py-10">
      <PageHeader
        title="Submit a game"
        intro="Made a web game with AI? Send it in. No account needed."
      />

      <form onSubmit={handleSubmit} className="panel space-y-7 p-6 sm:p-8">
        <div className="hidden" aria-hidden="true">
          <label>
            Leave this blank
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </label>
        </div>

        <div>
          <label htmlFor="game-link" className="label">
            Link to the game
          </label>
          <input
            id="game-link"
            type="text"
            inputMode="url"
            autoCapitalize="none"
            required
            value={gameUrl}
            onChange={(e) => setGameUrl(e.target.value)}
            placeholder="https://your-game.com"
            className="field mt-1.5"
          />
        </div>

        <div>
          <span id="clip-label" className="label">
            Gameplay video
          </span>
          {videoPreview && (
            <video
              src={videoPreview}
              muted
              autoPlay
              loop
              playsInline
              onError={() => {
                setVideo(null);
                setError("This video does not play in a browser. Please save it as an MP4 and try again.");
              }}
              className="mt-1.5 aspect-video w-full bg-void object-contain"
            />
          )}
          <label className="mt-1.5 flex cursor-pointer flex-col items-center border-2 border-dashed border-[#8d63bd] bg-night px-5 py-6 text-center focus-within:border-aqua hover:border-sun">
            <Film aria-hidden="true" className="h-7 w-7 text-aqua" />
            <span className="mt-2 font-semibold">
              {video ? "Choose a different video" : "Choose a video"}
            </span>
            <span className="text-lilac">MP4, MOV or WebM, up to 25 MB</span>
            <input
              type="file"
              accept={VIDEO_TYPES.join(",")}
              aria-labelledby="clip-label"
              aria-describedby="clip-tips"
              className="sr-only"
              onChange={(e) => {
                pickVideo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <p id="clip-tips" className="mt-2 text-lilac">
            <strong className="font-semibold text-white">Works best:</strong> 10 to 20 seconds of
            gameplay as an MP4 (H.264), in landscape 16:9 at 1280 × 720 or 1920 × 1080. Keep the
            action in the middle, because the box on the shelf cuts off the sides. It plays without
            sound.
          </p>
        </div>

        <fieldset aria-describedby="screenshot-tips">
          <legend className="label">Two screenshots</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-3 sm:gap-5">
            {screenshots.map((file, i) => (
              <ScreenshotPicker
                key={i}
                name={i === 0 ? "First screenshot" : "Second screenshot"}
                file={file}
                onPick={(picked) => pickScreenshot(i, picked)}
              />
            ))}
          </div>
          <p id="screenshot-tips" className="mt-2 text-lilac">
            We use these to make the cover of your game’s box. Pick two different moments that show
            the game at its best, as large as you have them. PNG, JPG or WebP, up to 10 MB each.
          </p>
        </fieldset>

        <div>
          <label htmlFor="social-link" className="label">
            Your social link
          </label>
          <input
            id="social-link"
            type="text"
            inputMode="url"
            autoCapitalize="none"
            required
            value={socialUrl}
            onChange={(e) => setSocialUrl(e.target.value)}
            placeholder="https://x.com/yourname"
            className="field mt-1.5"
          />
          <p className="mt-1.5 text-lilac">We credit you with this and link to it.</p>
        </div>

        <div>
          <span id="picture-label" className="label">
            Profile picture (optional)
          </span>
          <div className="mt-1.5 flex items-center gap-4">
            {avatarPreview ? (
              <img src={avatarPreview} alt="" className="h-16 w-16 object-cover" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center bg-panel text-lilac">
                <UserRound aria-hidden="true" className="h-8 w-8" />
              </span>
            )}
            <label className="btn btn-dark cursor-pointer focus-within:outline-3 focus-within:outline-aqua">
              {avatar ? "Change picture" : "Choose a picture"}
              <input
                type="file"
                accept={IMAGE_TYPES.join(",")}
                aria-labelledby="picture-label"
                className="sr-only"
                onChange={(e) => {
                  pickAvatar(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {avatar && (
              <button
                type="button"
                onClick={() => setAvatar(null)}
                className="min-h-11 underline underline-offset-4 hover:text-sun"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="bg-hot px-4 py-3 font-semibold text-night">
            {error}
          </p>
        )}

        <div className="space-y-4">
          <p className="text-lilac">
            By sending this in, you agree that we can show the video and pictures on Vibescade
            and use them to make your game’s cover.
          </p>
          <button type="submit" disabled={sending} className="btn btn-hot min-h-[50px] px-7 text-[20px]">
            {sending ? (
              <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
            ) : (
              <Send aria-hidden="true" className="h-5 w-5" />
            )}
            {sending ? `Sending ${progress}%` : "Send it in"}
          </button>
        </div>
      </form>
    </div>
  );
};
