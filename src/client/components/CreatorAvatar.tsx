import React from "react";

const GRADIENTS = [
  "from-cyan-400 to-blue-600",
  "from-fuchsia-500 to-purple-600",
  "from-amber-400 to-orange-600",
  "from-emerald-400 to-teal-600",
  "from-rose-500 to-pink-600",
  "from-indigo-400 to-violet-600",
];

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export const CreatorAvatar: React.FC<{
  handle: string;
  displayName: string;
  avatarUrl?: string;
  size?: "sm" | "md" | "lg";
}> = ({ handle, displayName, avatarUrl, size = "md" }) => {
  const sizeClass =
    size === "sm"
      ? "h-7 w-7 text-xs"
      : size === "lg"
        ? "h-16 w-16 text-xl"
        : "h-10 w-10 text-sm";

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={displayName}
        className={`${sizeClass} rounded-full object-cover ring-2 ring-white/15 shrink-0`}
      />
    );
  }

  const gradient = GRADIENTS[hashString(handle) % GRADIENTS.length];
  const initials = (displayName || handle)
    .replace(/^@/, "")
    .split(/\s+|_|-/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center font-display font-bold text-white shadow-inner ring-2 ring-white/15 shrink-0 select-none`}
    >
      {initials || "VC"}
    </div>
  );
};
