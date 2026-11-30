#!/usr/bin/env node
/**
 * Renders assets/og.png from assets/og.html with whatever Chrome/Chromium is
 * installed. Replaces the macOS-only `og` npm script so the image can be
 * regenerated on Linux and in CI.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { findChrome } from "./find-chrome.mjs";

const CHROME = findChrome();

if (!CHROME) {
  console.error("No Chrome/Chromium found - cannot render the og image.");
  process.exit(1);
}

const out = resolve("assets/og.png");
if (existsSync(out)) {
  // Chrome refuses to overwrite an existing screenshot target on some versions.
  const { unlinkSync } = await import("node:fs");
  unlinkSync(out);
}

execFileSync(
  CHROME,
  [
    "--headless",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--window-size=1200,630",
    `--screenshot=${out}`,
    pathToFileURL(resolve("assets/og.html")).href,
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);

console.log("assets/og.png written");