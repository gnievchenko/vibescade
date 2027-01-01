import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Film, Image, Loader2, Send, UserRound } from "lucide-react";
import {
  COVER_HEIGHT,
  COVER_WIDTH,
  MAX_AVATAR_BYTES,
  MAX_CLIP_BYTES,
  MAX_PICTURE_BYTES,
  type GameControl,
} from "../../shared/types";
import { ControlsPicker } from "../components/ControlsPicker";
import { GameBox } from "../components/GameBox";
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

/** Shows the cover on a box, cut exactly as the shelf cuts it. */
const CoverPicker: React.FC<{
  file: File | null;
  onPick: (file: File | undefined) => void;
  onRemove: () => void;
}> = ({ file, onPick, onRemove }) => {
  const preview = usePreview(file);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    setSize(null);
    if (!preview) return;
    const image = new window.Image();
    image.onload = () => setSize({ width: image.naturalWidth, height: image.naturalHeight });
    image.src = preview;
  }, [preview]);

  const shape = size ? size.width / size.height / (COVER_WIDTH / COVER_HEIGHT) : 1;
  const warning =
    size &&
    (Math.abs(shape - 1) > 0.02
      ? `Yours is ${size.width} × ${size.height}, so the box cuts off the ${shape > 1 ? "sides" : "top and bottom"}.`
      : size.width < COVER_WIDTH / 2
        ? `Yours is ${size.width} × ${size.height}, which may look blurry.`
        : "");

  return (
    <div>
      <span id="cover-label" className="label">
        Cover for the box (optional)
      </span>
      <div className="mt-1.5 flex flex-wrap items-start gap-x-6 gap-y-4">
        <div className="w-[190px] shrink-0">
          {preview ? (
            <GameBox
              game={{
                slug: "",
                title: "Your cover on a box",
                category: "arcade",
                thumbnailUrl: "",
                coverUrl: preview,
              }}
            />
          ) : (
            <span className="game-box">
              <span className="box-spine bg-hot text-night" />
              <span className="box-front flex flex-col items-center justify-center border-2 border-dashed border-[#8d63bd] bg-night text-center">
                <Image aria-hidden="true" className="h-7 w-7 text-aqua" />
                <span className="mt-2 font-semibold">Your cover</span>
                <span className="text-lilac">
                  {COVER_WIDTH} × {COVER_HEIGHT}
                </span>
              </span>
            </span>
          )}
        </div>
        <div className="min-w-0 flex-[1_1_240px]">
          <p id="cover-tips" className="text-lilac">
            <strong className="font-semibold text-white">
              Make it {COVER_WIDTH} × {COVER_HEIGHT} pixels, upright.
            </strong>{" "}
            It fills the front of the box, so put the game’s title on it. We add the spine. Keep the
            top right corner free, because stickers go there. PNG, JPG or WebP, up to 10 MB.
          </p>
          {warning && (
            <p role="status" className="mt-2 font-semibold text-sun">
              {warning}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <label className="btn btn-dark cursor-pointer focus-within:outline-3 focus-within:outline-aqua">
              {file ? "Change cover" : "Choose a cover"}
              <input
                type="file"
                accept={IMAGE_TYPES.join(",")}
                aria-labelledby="cover-label"
                aria-describedby="cover-tips"
                className="sr-only"
                onChange={(e) => {
                  onPick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {file && (
              <button
                type="button"
                onClick={onRemove}
                className="min-h-11 underline underline-offset-4 hover:text-sun"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/** The static site's submit form. A submission shows up only after it is approved. */
export const SendGamePage: React.FC = () => {
  const [gameUrl, setGameUrl] = useState("");
  const [about, setAbout] = useState("");
  const [play, setPlay] = useState({ controls: [] as GameControl[], landscape: false });
  const [howToPlay, setHowToPlay] = useState("");
  const [socialUrl, setSocialUrl] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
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

  const pickCover = (file: File | undefined) => {
    if (!file) return;
    setCover(null);
    try {
      checkImage(file, "The cover", MAX_PICTURE_BYTES);
      setError("");
      setCover(file);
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
      checkImage(file, "The screenshot", MAX_PICTURE_BYTES);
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
      if (!about.trim() || !howToPlay.trim()) {
        throw new Error("Tell players about the game and how to play it first.");
      }
      if (play.controls.length === 0) {
        throw new Error("Pick what people can play the game with first.");
      }
      if (!video) throw new Error("Add a gameplay video first.");
      const shots = screenshots.filter((file) => file !== null);
      if (shots.length < 2) throw new Error("Add two screenshots of the game first.");
      setProgress(0);
      await sendSubmission(
        {
          ...links,
          ...play,
          description: `${about.trim()}\n\nControls: ${howToPlay.trim().replace(/^controls:\s*/i, "")}`,
          website,
          video,
          cover,
          screenshots: shots,
          avatar,
        },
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
                setAbout("");
                setPlay({ controls: [], landscape: false });
                setHowToPlay("");
                setVideo(null);
                setCover(null);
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
          <label htmlFor="about-game" className="label">
            About the game
          </label>
          <textarea
            id="about-game"
            required
            rows={4}
            maxLength={1400}
            aria-describedby="about-tips"
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            className="field mt-1.5"
          />
          <p id="about-tips" className="mt-1.5 text-lilac">
            Two to four sentences: what you do in it, and what there is to unlock, beat or explore.
            We show this below your site’s one-line description, so please don’t repeat that line.
          </p>
        </div>

        <ControlsPicker value={play} onChange={setPlay}>
          <p className="mt-2 text-lilac">
            Pick everything that works for the whole game. Games with touch are listed as
            mobile-friendly.
          </p>
        </ControlsPicker>

        <div>
          <label htmlFor="how-to-play" className="label">
            How do you play it?
          </label>
          <textarea
            id="how-to-play"
            required
            rows={2}
            maxLength={500}
            value={howToPlay}
            onChange={(e) => setHowToPlay(e.target.value)}
            placeholder="Arrow keys to steer, Space to jump. On a phone, drag to steer."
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

        <CoverPicker file={cover} onPick={pickCover} onRemove={() => setCover(null)} />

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
            We use these to make a cover if you don’t send one. Pick two different moments that show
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
