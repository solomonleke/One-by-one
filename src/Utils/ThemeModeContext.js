import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorMode } from "@chakra-ui/react";

const STORAGE_KEY = "onebyone_theme_mode";
const VALID_MODES = ["light", "dark", "system"];
const OVERRIDE_STYLE_ID = "ob-dark-emotion-overrides";

const ThemeModeContext = createContext({
  preference: "light",
  resolvedMode: "light",
  isDark: false,
  setPreference: () => {},
});

const getSystemDark = () => {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
};

const LIGHT_BG_MAP = {
  "white": "#111827",
  "var(--chakra-colors-white)": "#111827",
  "rgb(255, 255, 255)": "#111827",
  "rgba(255, 255, 255, 1)": "#111827",
  "rgb(250, 250, 250)": "#0b1117",
  "rgb(249, 250, 251)": "#16202e",
  "rgb(248, 250, 252)": "#16202e",
  "rgb(247, 252, 250)": "rgba(57, 153, 107, 0.14)",
  "rgb(244, 251, 247)": "rgba(57, 153, 107, 0.14)",
  "rgb(243, 244, 246)": "#1e293b",
  "rgb(242, 244, 247)": "#1e293b",
  "rgb(241, 245, 249)": "#1e293b",
  "rgb(238, 243, 255)": "#0b1117",
  "rgb(255, 247, 235)": "rgba(245, 158, 11, 0.14)",
  "rgb(233, 248, 240)": "rgba(57, 153, 107, 0.14)",
  "rgb(232, 255, 244)": "rgba(57, 153, 107, 0.18)",
  "rgb(236, 253, 243)": "rgba(57, 153, 107, 0.16)",
  "rgb(232, 242, 237)": "rgba(57, 153, 107, 0.18)",
};

const DARK_TEXT_MAP = {
  "black": "#f8fafc",
  "var(--chakra-colors-black)": "#f8fafc",
  "rgb(0, 0, 0)": "#f8fafc",
  "rgb(16, 16, 17)": "#f8fafc",
  "rgb(16, 24, 40)": "#f8fafc",
  "rgb(17, 24, 39)": "#f8fafc",
  "rgb(18, 18, 18)": "#f8fafc",
  "rgb(31, 41, 55)": "#f1f5f9",
  "rgb(41, 47, 51)": "#f1f5f9",
  "rgb(46, 46, 46)": "#f1f5f9",
  "rgb(52, 64, 84)": "#e2e8f0",
  "rgb(55, 65, 81)": "#e2e8f0",
  "rgb(71, 84, 103)": "#cbd5e1",
  "rgb(76, 81, 92)": "#cbd5e1",
  "rgb(88, 99, 117)": "#94a3b8",
  "rgb(98, 105, 116)": "#94a3b8",
  "rgb(102, 112, 133)": "#94a3b8",
  "rgb(107, 114, 128)": "#94a3b8",
  "rgb(118, 127, 140)": "#94a3b8",
  "rgb(118, 127, 142)": "#94a3b8",
};

const LIGHT_BORDER_COLORS = new Set([
  "rgb(237, 239, 242)",
  "rgb(229, 231, 235)",
  "rgb(239, 239, 239)",
  "rgb(226, 232, 240)",
  "rgb(227, 229, 232)",
  "rgb(228, 231, 236)",
  "rgb(234, 236, 240)",
  "rgb(231, 232, 233)",
]);

const syncDarkEmotionOverrides = (enabled) => {
  if (typeof document === "undefined") return;
  let styleEl = document.getElementById(OVERRIDE_STYLE_ID);
  if (!enabled) {
    if (styleEl) styleEl.textContent = "";
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = OVERRIDE_STYLE_ID;
    document.head.appendChild(styleEl);
  }

  const rules = [];
  const sheets = Array.from(document.styleSheets || []);
  for (const sheet of sheets) {
    const owner = sheet.ownerNode;
    if (!owner || owner.id === OVERRIDE_STYLE_ID) continue;
    let cssRules;
    try {
      cssRules = sheet.cssRules;
    } catch {
      continue;
    }
    if (!cssRules) continue;

    for (const rule of Array.from(cssRules)) {
      if (!rule.selectorText || !rule.style) continue;
      if (rule.selectorText.includes("data-theme")) continue;

      const declarations = [];
      const bg = rule.style.backgroundColor;
      const col = rule.style.color;
      const bdr = rule.style.borderColor;

      if (bg && LIGHT_BG_MAP[bg]) {
        declarations.push(`background-color: ${LIGHT_BG_MAP[bg]} !important;`);
      }
      if (col && DARK_TEXT_MAP[col]) {
        declarations.push(`color: ${DARK_TEXT_MAP[col]} !important;`);
      }
      if (bdr && LIGHT_BORDER_COLORS.has(bdr)) {
        declarations.push("border-color: #263244 !important;");
      }

      if (declarations.length > 0) {
        const scopedSelectors = rule.selectorText
          .split(",")
          .map((s) => `html[data-theme="dark"] ${s.trim()}`)
          .join(", ");
        rules.push(`${scopedSelectors} { ${declarations.join(" ")} }`);
      }
    }
  }

  styleEl.textContent = rules.join("\n");
};

export function ThemeModeProvider({ children }) {
  const { setColorMode } = useColorMode();

  const [preference, setPreferenceState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return VALID_MODES.includes(saved) ? saved : "light";
    } catch {
      return "light";
    }
  });

  const [systemDark, setSystemDark] = useState(getSystemDark);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => setSystemDark(e.matches);
    if (media.addEventListener) {
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    }
    media.addListener(onChange);
    return () => media.removeListener(onChange);
  }, []);

  const resolvedMode = useMemo(() => {
    if (preference === "system") return systemDark ? "dark" : "light";
    return preference;
  }, [preference, systemDark]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", resolvedMode);
      document.documentElement.style.colorScheme = resolvedMode;
    }
    if (typeof setColorMode === "function") {
      setColorMode(resolvedMode);
    }
  }, [resolvedMode, setColorMode]);

  useEffect(() => {
    const isDarkMode = resolvedMode === "dark";
    syncDarkEmotionOverrides(isDarkMode);

    if (!isDarkMode || typeof document === "undefined" || typeof MutationObserver === "undefined") {
      return undefined;
    }

    let rafId = null;
    const scheduleSync = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => syncDarkEmotionOverrides(true));
    };

    const observer = new MutationObserver((mutations) => {
      const hasNewStyle = mutations.some(
        (m) =>
          m.target?.id !== OVERRIDE_STYLE_ID &&
          Array.from(m.addedNodes || []).some(
            (n) => n.nodeName === "STYLE" && n.id !== OVERRIDE_STYLE_ID
          )
      );
      if (hasNewStyle) scheduleSync();
    });

    observer.observe(document.head, { childList: true, subtree: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [resolvedMode]);

  const setPreference = (nextMode) => {
    if (!VALID_MODES.includes(nextMode)) return;
    setPreferenceState(nextMode);
    try {
      localStorage.setItem(STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
  };

  const value = useMemo(
    () => ({
      preference,
      resolvedMode,
      isDark: resolvedMode === "dark",
      setPreference,
    }),
    [preference, resolvedMode]
  );

  return (
    <ThemeModeContext.Provider value={value}>
      {children}
    </ThemeModeContext.Provider>
  );
}

export const useThemeMode = () => useContext(ThemeModeContext);
