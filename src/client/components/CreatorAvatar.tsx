import React, { useState } from "react";

const COLORS = ["bg-hot", "bg-sun", "bg-aqua", "bg-paper", "bg-peach"];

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
  size?: "xs" | "sm" | "md" | "lg";
}> = ({ handle, displayName, avatarUrl, size = "md" }) => {
  const [failedUrl, setFailedUrl] = useState("");
  const sizeClass =
    size === "xs"
      ? "h-7 w-7 text-xs"
      : size === "sm"
      ? "h-9 w-9 text-sm"
      : size === "lg"
        ? "h-24 w-24 text-4xl"
        : "h-14 w-14 text-xl";

  if (avatarUrl && avatarUrl !== failedUrl) {
    return (
      <img
        src={avatarUrl}
        alt=""
        onError={() => setFailedUrl(avatarUrl)}
        className={`${sizeClass} object-cover shrink-0`}
      />
    );
  }

  const color = COLORS[hashString(handle) % COLORS.length];
  const initials = (displayName || handle)
    .replace(/^@/, "")
    .split(/\s+|_|-/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div
      className={`${sizeClass} heading ${color} flex items-center justify-center text-night shrink-0 select-none`}
    >
      {initials || "VC"}
    </div>
  );
};
