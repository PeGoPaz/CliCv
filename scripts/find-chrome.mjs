import { existsSync } from "node:fs";

// Chrome/Chromium lives in a different place on macOS and Linux. Return the
// first path that exists so the og-image and CV scripts work on a dev Mac and
// in CI, or undefined if no browser is installed.
const CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

export const findChrome = () => CANDIDATES.find(existsSync);