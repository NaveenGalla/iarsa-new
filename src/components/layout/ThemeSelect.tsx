"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ChevronDown } from "lucide-react";

const themes = {
  cobalt: "Midnight + Cobalt",
  vermilion: "Midnight + Vermilion",
  brass: "Forest + Brass",
  original: "Green + Yellow",
};

type Theme = keyof typeof themes;

const storageKey = "iarsa-home-theme";
const changeEvent = "iarsa-home-theme-change";
const getDefaultTheme = () => "cobalt" as const;
let sessionTheme: Theme = getDefaultTheme();

function getTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved && Object.hasOwn(themes, saved)
      ? (saved as Theme)
      : getDefaultTheme();
  } catch {
    return sessionTheme;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function setTheme(theme: Theme) {
  sessionTheme = theme;
  try {
    window.localStorage.setItem(storageKey, theme);
  } catch {
    // The selector still works for the current session.
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function ThemeSelect() {
  const theme = useSyncExternalStore(subscribe, getTheme, getDefaultTheme);

  // The layout sets this before first paint; keep it in step afterwards.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <label className="themeSelect">
      <span className="themeSwatch" aria-hidden="true" />
      <select
        aria-label="Site theme"
        value={theme}
        onChange={(event) => setTheme(event.currentTarget.value as Theme)}
      >
        {Object.entries(themes).map(([value, label]) => (
          <option value={value} key={value}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" size={13} />
    </label>
  );
}
