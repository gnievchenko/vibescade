import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import type { GameItem } from "../../shared/types";
import { GameCard } from "../components/GameCard";
import { PageHeader } from "../components/PageHeader";
import { GoogleButton } from "../components/SignIn";
import { deleteAccount, signOutOfAccount, useAccount } from "../lib/account";
import { api } from "../lib/api";
import { useMyGames } from "../lib/myGames";

const PROBLEMS: Record<string, string> = {
  expired: "That sign-in took too long or was opened twice. Please try again.",
  google: "Google could not sign you in. Please try again.",
};

/** Signing in, and the starred games of someone who has. */
export const AccountPage: React.FC = () => {
  const { state, nickname } = useAccount();
  const [params] = useSearchParams();
  const { favourites } = useMyGames();
  const [games, setGames] = useState<GameItem[] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getHome()
      .then((res) => setGames(res.hottest))
      .catch(() => setGames([]));
  }, []);

  const leave = (action: () => Promise<void>) => {
    setError("");
    action().catch((err) => setError(err instanceof Error ? err.message : "Something went wrong."));
  };

  if (state === "loading") {
    return (
      <div className="px-5 py-14">
        <Loader2 aria-label="Loading" className="mx-auto h-7 w-7 animate-spin text-aqua" />
      </div>
    );
  }

  if (state !== "in") {
    const problem = PROBLEMS[params.get("problem") ?? ""];
    return (
      <div className="px-5 py-14">
        <div className="panel mx-auto max-w-md space-y-5 p-8">
          <h1 className="heading text-4xl text-sun">Sign in</h1>
          {state === "off" ? (
            <p className="text-[17px]">
              Signing in does not work right now. You can still play and star games.
            </p>
          ) : (
            <>
              <p className="text-[17px]">
                Keep your starred games on every device, and comment on the ones you’ve played.
              </p>
              {problem && (
                <p role="alert" className="bg-hot px-4 py-3 font-semibold text-night">
                  {problem}
                </p>
              )}
              <GoogleButton returnTo="/account" />
              <p className="text-lilac">
                We don’t get your name or email address.{" "}
                <Link to="/privacy" className="underline underline-offset-4 hover:text-sun">
                  What we keep
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  const starred = favourites.flatMap((slug) => games?.find((game) => game.slug === slug) ?? []);

  return (
    <div className="mx-auto max-w-[1280px] space-y-9 px-5 py-10">
      <PageHeader
        title="Your favourites"
        intro={nickname ? `Signed in as ${nickname}.` : "Saved to your account."}
      >
        <button type="button" onClick={() => leave(signOutOfAccount)} className="btn btn-dark">
          Sign out
        </button>
      </PageHeader>

      {!games ? (
        <Loader2 aria-label="Loading" className="h-7 w-7 animate-spin text-aqua" />
      ) : starred.length > 0 ? (
        <div className="shelf-grid">
          {starred.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <div className="panel p-10 text-center">
          <p className="text-[17px] text-lilac">
            Nothing here yet. Press Favourite on a game’s page to keep it on this shelf.
          </p>
          <Link to="/" className="btn btn-hot mt-6">
            Find a game
          </Link>
        </div>
      )}

      {error && (
        <p role="alert" className="bg-hot px-4 py-3 font-semibold text-night">
          {error}
        </p>
      )}

      <div className="border-t-2 border-panel pt-6">
        <p className="text-lilac">
          Deleting your account removes your favourites, your nickname and all your comments for
          good.
        </p>
        <button
          type="button"
          onClick={() => (confirming ? leave(deleteAccount) : setConfirming(true))}
          className="btn btn-dark mt-3"
        >
          {confirming ? "Really delete everything?" : "Delete my account"}
        </button>
      </div>
    </div>
  );
};
