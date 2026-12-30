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
        <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md py-10">
        <form
          onSubmit={handleLogin}
          className="rounded-3xl border border-white/10 bg-[#111522] p-8 shadow-2xl space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                Vibescade Admin
              </h1>
              <p className="text-xs text-slate-400">
                Sign in with your curator passphrase
              </p>
            </div>
          </div>

          {loginError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {loginError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Admin Passphrase
            </label>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter ADMIN_PASSWORD"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400/60"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-2.5 text-sm font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              Curator Review Queue
            </h1>
            <p className="text-xs text-slate-400">
              Approve submissions, pin featured games, and manage creator profiles.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {actionMessage && (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-sm font-medium text-emerald-200">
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
            accent: "bg-amber-400 text-slate-950",
          },
          {
            id: "published" as AdminTab,
            label: "Published",
            count: overview?.published.length ?? 0,
            accent: "bg-emerald-400/20 text-emerald-300",
          },
          {
            id: "rejected" as AdminTab,
            label: "Rejected",
            count: overview?.rejected.length ?? 0,
            accent: "bg-rose-400/20 text-rose-300",
          },
          {
            id: "creators" as AdminTab,
            label: "Creators",
            count: overview?.creators.length ?? 0,
            accent: "bg-fuchsia-400/20 text-fuchsia-300",
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
              tab === item.id
                ? "border-cyan-400/60 bg-cyan-400/15 text-white"
                : "border-white/10 bg-[#111522] text-slate-400 hover:text-white"
            }`}
          >
            <span>{item.label}</span>
            <span className={`rounded-md px-1.5 py-0.5 text-[11px] ${item.accent}`}>
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {loadingData && !overview ? (
        <div className="py-12 text-center text-sm text-slate-400">
          Loading queue...
        </div>
      ) : tab === "creators" ? (
        <div className="space-y-6">
          {/* Merge Duplicate Creators Tool */}
          {overview && overview.creators.length >= 2 && (
            <form
              onSubmit={handleMergeCreators}
              className="rounded-2xl border border-white/10 bg-[#111522] p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <GitMerge className="h-4 w-4 text-fuchsia-400" />
                Merge Duplicate Creators
              </div>
              <p className="text-xs text-slate-400">
                Moves all games from the duplicate handle into the canonical creator and deletes the duplicate profile.
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={mergeSource}
                  onChange={(e) => setMergeSource(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0B0E17] px-3 py-2 text-xs text-white"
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
                  className="rounded-xl border border-white/10 bg-[#0B0E17] px-3 py-2 text-xs text-white"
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
                  className="rounded-xl bg-fuchsia-500 px-4 py-2 text-xs font-bold text-white hover:brightness-110 disabled:opacity-40"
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
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111522] p-4"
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
                      <span className="text-xs font-normal text-cyan-300">
                        @{creator.handle}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {creator.gameCount} games · {formatCompactNumber(creator.totalPlays)} plays
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCreator(creator)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : activeList.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#111522] p-10 text-center text-sm text-slate-400">
          No games in {tab}.
        </div>
      ) : (
        <div className="space-y-3">
          {activeList.map((game) => {
            const cat = getCategoryMeta(game.category);
            return (
              <div
                key={game.id}
                className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#111522] p-4 sm:flex-row sm:items-center"
              >
                <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black">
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
                    <h3 className="font-display text-base font-bold text-white">
                      {game.title}
                    </h3>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                      {cat.emoji} {cat.label}
                    </span>
                    {game.isFeatured && (
                      <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300">{game.tagline}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>by @{game.creator.handle}</span>
                    <a
                      href={game.gameUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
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
                    <p className="rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs text-amber-200/90">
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
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110"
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
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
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
                    className={`rounded-xl border p-2 transition ${
                      game.isFeatured
                        ? "border-amber-400/50 bg-amber-400/20 text-amber-300"
                        : "border-white/10 bg-white/5 text-slate-400 hover:text-amber-300"
                    }`}
                  >
                    <Star className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingGame(game)}
                    title="Edit Game"
                    className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteGame(game.id, game.title)}
                    title="Delete Game"
                    className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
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
            className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#111522] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                Edit Game
              </h2>
              <button
                type="button"
                onClick={() => setEditingGame(null)}
                className="text-slate-400 hover:text-white"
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
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              />
              <select
                value={editingGame.category}
                onChange={(e) =>
                  setEditingGame({
                    ...editingGame,
                    category: e.target.value as GameItem["category"],
                  })
                }
                className="w-full rounded-xl border border-white/10 bg-[#0B0E17] px-3 py-2 text-sm text-white"
              >
                {GAME_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.label}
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
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              />
              <textarea
                rows={3}
                value={editingGame.description}
                onChange={(e) =>
                  setEditingGame({ ...editingGame, description: e.target.value })
                }
                placeholder="Description"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              />
              <input
                type="url"
                value={editingGame.gameUrl}
                onChange={(e) =>
                  setEditingGame({ ...editingGame, gameUrl: e.target.value })
                }
                placeholder="Game URL"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingGame(null)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-400 px-5 py-2 text-xs font-extrabold text-slate-950"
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
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#111522] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                Edit @{editingCreator.handle}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCreator(null)}
                className="text-slate-400 hover:text-white"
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
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              />
              <textarea
                rows={3}
                value={editingCreator.bio}
                onChange={(e) =>
                  setEditingCreator({ ...editingCreator, bio: e.target.value })
                }
                placeholder="Creator bio"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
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
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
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
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCreator(null)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-cyan-400 px-5 py-2 text-xs font-extrabold text-slate-950"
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
