import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  ExternalLink,
  GitMerge,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Shield,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  formatCompactNumber,
  GAME_CATEGORIES,
  getCategoryMeta,
  type AdminOverviewPayload,
  type CreatorSummary,
  type GameItem,
} from "../../shared/types";
import { api } from "../lib/api";
import { CreatorAvatar } from "../components/CreatorAvatar";

type AdminTab = "pending" | "published" | "rejected" | "creators";

export const AdminPage: React.FC = () => {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [tab, setTab] = useState<AdminTab>("pending");
  const [loadingData, setLoadingData] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  // Inline edit state for a game
  const [editingGame, setEditingGame] = useState<GameItem | null>(null);
  // Inline edit state for a creator
  const [editingCreator, setEditingCreator] = useState<CreatorSummary | null>(
    null,
  );
  // Merge creator state
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");

  const loadOverview = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await api.adminOverview();
      setOverview(data);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    api
      .adminMe()
      .then((res) => {
        setAuthenticated(res.authenticated);
        if (res.authenticated) {
          loadOverview();
        }
      })
      .finally(() => setAuthChecked(true));
  }, [loadOverview]);

  const flash = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(""), 3000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      await api.adminLogin(password);
      setAuthenticated(true);
      setPassword("");
      await loadOverview();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await api.adminLogout();
    setAuthenticated(false);
    setOverview(null);
  };

  const handleGamePatch = async (
    id: string,
    patch: Parameters<typeof api.adminUpdateGame>[1],
    msg: string,
  ) => {
    await api.adminUpdateGame(id, patch);
    await loadOverview();
    flash(msg);
  };

  const handleDeleteGame = async (id: string, title: string) => {
    if (!window.confirm(`Permanently delete "${title}"?`)) return;
    await api.adminDeleteGame(id);
    await loadOverview();
    flash(`Deleted "${title}".`);
  };

  const handleSaveGameEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGame) return;
    await api.adminUpdateGame(editingGame.id, {
      title: editingGame.title,
      tagline: editingGame.tagline,
      description: editingGame.description,
      category: editingGame.category,
      gameUrl: editingGame.gameUrl,
      thumbnailUrl: editingGame.thumbnailUrl,
      videoUrl: editingGame.videoUrl,
      isFeatured: editingGame.isFeatured,
    });
    setEditingGame(null);
    await loadOverview();
    flash("Game updated.");
  };

  const handleSaveCreatorEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCreator) return;
    await api.adminUpdateCreator(editingCreator.id, {
      displayName: editingCreator.displayName,
      bio: editingCreator.bio,
      socialUrl: editingCreator.socialUrl,
      websiteUrl: editingCreator.websiteUrl,
    });
    setEditingCreator(null);
    await loadOverview();
    flash("Creator profile updated.");
  };

  const handleMergeCreators = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mergeSource || !mergeTarget || mergeSource === mergeTarget) return;
    await api.adminMergeCreators(mergeSource, mergeTarget);
    setMergeSource("");
    setMergeTarget("");
    await loadOverview();
    flash("Creators merged successfully.");
  };

  if (!authChecked) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-aqua" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-5 py-12">
        <form
          onSubmit={handleLogin}
          className="panel p-8 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-panel text-aqua">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="heading text-xl">
                Vibescade Admin
              </h1>
              <p className="text-sm text-lilac">
                Sign in with your curator passphrase
              </p>
            </div>
          </div>

          {loginError && (
            <div className="bg-hot px-4 py-3 font-semibold text-night">
              {loginError}
            </div>
          )}

          <div>
            <label className="label">
              Admin Passphrase
            </label>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter ADMIN_PASSWORD"
              className="field mt-1.5"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="btn btn-hot w-full"
          >
            {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
            Unlock Queue
          </button>
        </form>
      </div>
    );
  }

  const activeList =
    tab === "pending"
      ? overview?.pending ?? []
      : tab === "published"
        ? overview?.published ?? []
        : tab === "rejected"
          ? overview?.rejected ?? []
          : [];

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center bg-panel text-aqua">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="heading text-2xl">
              Curator Review Queue
            </h1>
            <p className="text-sm text-lilac">
              Approve submissions, pin featured games, and manage creator profiles.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-dark"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {actionMessage && (
        <div className="bg-aqua px-4 py-3 font-semibold text-night">
          {actionMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: "pending" as AdminTab,
            label: "Pending Queue",
            count: overview?.pending.length ?? 0,
          },
          {
            id: "published" as AdminTab,
            label: "Published",
            count: overview?.published.length ?? 0,
          },
          {
            id: "rejected" as AdminTab,
            label: "Rejected",
            count: overview?.rejected.length ?? 0,
          },
          {
            id: "creators" as AdminTab,
            label: "Creators",
            count: overview?.creators.length ?? 0,
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`chip ${tab === item.id ? "chip-on" : ""}`}
          >
            <span>{item.label}</span>
            <span className="bg-ink px-2 text-white">
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {loadingData && !overview ? (
        <div className="py-12 text-center text-sm text-lilac">
          Loading queue...
        </div>
      ) : tab === "creators" ? (
        <div className="space-y-6">
          {/* Merge Duplicate Creators Tool */}
          {overview && overview.creators.length >= 2 && (
            <form
              onSubmit={handleMergeCreators}
              className="panel p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <GitMerge className="h-4 w-4 text-aqua" />
                Merge Duplicate Creators
              </div>
              <p className="text-sm text-lilac">
                Moves all games from the duplicate handle into the canonical creator and deletes the duplicate profile.
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={mergeSource}
                  onChange={(e) => setMergeSource(e.target.value)}
                  className="field"
                >
                  <option value="">Duplicate creator (remove)...</option>
                  {overview.creators.map((c) => (
                    <option key={c.id} value={c.id}>
                      @{c.handle} ({c.displayName})
                    </option>
                  ))}
                </select>
                <select
                  value={mergeTarget}
                  onChange={(e) => setMergeTarget(e.target.value)}
                  className="field"
                >
                  <option value="">Target creator (keep)...</option>
                  {overview.creators.map((c) => (
                    <option key={c.id} value={c.id}>
                      @{c.handle} ({c.displayName})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!mergeSource || !mergeTarget || mergeSource === mergeTarget}
                  className="btn btn-hot"
                >
                  Merge Profiles
                </button>
              </div>
            </form>
          )}

          {/* Creator Rows */}
          <div className="space-y-2.5">
            {overview?.creators.map((creator) => (
              <div
                key={creator.id}
                className="flex flex-wrap items-center justify-between gap-4 panel p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CreatorAvatar
                    handle={creator.handle}
                    displayName={creator.displayName}
                    avatarUrl={creator.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-white">
                      {creator.displayName}{" "}
                      <span className="text-sm font-normal text-aqua">
                        @{creator.handle}
                      </span>
                    </div>
                    <div className="text-sm text-lilac">
                      {creator.gameCount} games · {formatCompactNumber(creator.totalPlays)} plays
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCreator(creator)}
                  className="btn btn-dark"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : activeList.length === 0 ? (
        <div className="panel p-10 text-center text-sm text-lilac">
          No games in {tab}.
        </div>
      ) : (
        <div className="space-y-3">
          {activeList.map((game) => {
            const cat = getCategoryMeta(game.category);
            return (
              <div
                key={game.id}
                className="flex flex-col gap-4 panel p-4 sm:flex-row sm:items-center"
              >
                <div className="relative h-24 w-40 shrink-0 overflow-hidden border border-[#8d63bd] bg-black">
                  {game.videoUrl ? (
                    <video
                      src={game.videoUrl}
                      poster={game.thumbnailUrl}
                      muted
                      loop
                      playsInline
                      onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                      onMouseLeave={(e) => e.currentTarget.pause()}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={game.thumbnailUrl}
                      alt={game.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="heading text-base">
                      {game.title}
                    </h3>
                    <span className="bg-panel px-2 py-0.5 text-sm text-lilac">
                      {cat.label}
                    </span>
                    {game.isFeatured && (
                      <span className="bg-panel px-2 py-0.5 text-sm font-bold text-sun">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-lilac">{game.tagline}</p>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-lilac">
                    <span>by @{game.creator.handle}</span>
                    <a
                      href={game.gameUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-aqua hover:underline"
                    >
                      Test Game URL
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <span>
                      {formatCompactNumber(game.playCount)} plays ·{" "}
                      {formatCompactNumber(game.upvoteCount)} upvotes
                    </span>
                  </div>
                  {game.submitterNote && (
                    <p className="bg-panel px-2.5 py-1.5 text-sm text-sun">
                      Note: {game.submitterNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {game.status !== "published" && (
                    <button
                      type="button"
                      onClick={() =>
                        handleGamePatch(
                          game.id,
                          { status: "published" },
                          `Approved "${game.title}"!`,
                        )
                      }
                      className="btn bg-aqua text-night [--btn-shadow:#147a7a]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {game.status !== "rejected" && (
                    <button
                      type="button"
                      onClick={() =>
                        handleGamePatch(
                          game.id,
                          { status: "rejected" },
                          `Rejected "${game.title}".`,
                        )
                      }
                      className="btn btn-dark"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleGamePatch(
                        game.id,
                        { isFeatured: !game.isFeatured },
                        game.isFeatured
                          ? `Unpinned "${game.title}".`
                          : `Featured "${game.title}"!`,
                      )
                    }
                    title="Toggle Featured"
                    className={`flex h-11 w-11 items-center justify-center ${
                      game.isFeatured
                        ? "bg-sun text-night"
                        : "bg-panel hover:text-sun"
                    }`}
                  >
                    <Star className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingGame(game)}
                    title="Edit Game"
                    className="flex h-11 w-11 items-center justify-center bg-panel hover:text-sun"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteGame(game.id, game.title)}
                    title="Delete Game"
                    className="flex h-11 w-11 items-center justify-center bg-panel hover:text-sun"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Game Modal */}
      {editingGame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveGameEdit}
            className="w-full max-w-lg panel p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="heading text-lg">
                Edit Game
              </h2>
              <button
                type="button"
                onClick={() => setEditingGame(null)}
                className="text-lilac hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={editingGame.title}
                onChange={(e) =>
                  setEditingGame({ ...editingGame, title: e.target.value })
                }
                placeholder="Title"
                className="field"
              />
              <select
                value={editingGame.category}
                onChange={(e) =>
                  setEditingGame({
                    ...editingGame,
                    category: e.target.value as GameItem["category"],
                  })
                }
                className="field"
              >
                {GAME_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={editingGame.tagline}
                onChange={(e) =>
                  setEditingGame({ ...editingGame, tagline: e.target.value })
                }
                placeholder="Tagline"
                className="field"
              />
              <textarea
                rows={3}
                value={editingGame.description}
                onChange={(e) =>
                  setEditingGame({ ...editingGame, description: e.target.value })
                }
                placeholder="Description"
                className="field"
              />
              <input
                type="url"
                value={editingGame.gameUrl}
                onChange={(e) =>
                  setEditingGame({ ...editingGame, gameUrl: e.target.value })
                }
                placeholder="Game URL"
                className="field"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingGame(null)}
                className="btn btn-dark"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-hot"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Creator Modal */}
      {editingCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveCreatorEdit}
            className="w-full max-w-md panel p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="heading text-lg">
                Edit @{editingCreator.handle}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCreator(null)}
                className="text-lilac hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={editingCreator.displayName}
                onChange={(e) =>
                  setEditingCreator({
                    ...editingCreator,
                    displayName: e.target.value,
                  })
                }
                placeholder="Display Name"
                className="field"
              />
              <textarea
                rows={3}
                value={editingCreator.bio}
                onChange={(e) =>
                  setEditingCreator({ ...editingCreator, bio: e.target.value })
                }
                placeholder="Creator bio"
                className="field"
              />
              <input
                type="url"
                value={editingCreator.socialUrl}
                onChange={(e) =>
                  setEditingCreator({
                    ...editingCreator,
                    socialUrl: e.target.value,
                  })
                }
                placeholder="Social URL (https://...)"
                className="field"
              />
              <input
                type="url"
                value={editingCreator.websiteUrl}
                onChange={(e) =>
                  setEditingCreator({
                    ...editingCreator,
                    websiteUrl: e.target.value,
                  })
                }
                placeholder="Website URL (https://...)"
                className="field"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCreator(null)}
                className="btn btn-dark"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-hot"
              >
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
