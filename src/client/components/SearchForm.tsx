import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";

/** Search box for games and creators. Results show on the homepage route; "/" focuses it. */
export const SearchForm: React.FC<{ className?: string }> = ({ className = "" }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const urlQ = new URLSearchParams(location.search).get("q") || "";
  const [value, setValue] = useState(urlQ);

  useEffect(() => {
    setValue(urlQ);
  }, [urlQ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const searchFor = (query: string) => {
    const next = new URLSearchParams(location.pathname === "/" ? location.search : "");
    if (query) {
      next.set("q", query);
    } else {
      next.delete("q");
    }
    const qs = next.toString();
    navigate(qs ? `/?${qs}` : "/");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        searchFor(value.trim());
      }}
      role="search"
      className={`relative ${className}`}
    >
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-lilac"
      />
      <input
        ref={inputRef}
        type="text"
        aria-label="Search games or creators"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search"
        className="field pl-9 pr-11"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            if (urlQ) searchFor("");
          }}
          aria-label="Clear search"
          className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center hover:text-sun"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </form>
  );
};
