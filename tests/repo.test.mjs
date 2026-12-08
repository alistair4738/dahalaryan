import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
const exists = (path) => existsSync(join(root, path));

test("the custom domain is configured for the static host", () => {
  assert.equal(read("public/CNAME").trim(), "dahalaryan.com.np");
  assert.match(read("app/layout.tsx"), /https:\/\/dahalaryan\.com\.np/);
});

test("the homepage uses personal first-person copy without template labels", () => {
  const page = read("app/page.tsx");
  assert.match(page, /I’m Aryan Dahal/);
  assert.match(page, /Aryan Dahal/);
  assert.doesNotMatch(page, /Personal website|A little about me|Get in touch|Sample heading/i);
  for (const term of ["Discord bots", "Minecraft", "Node.js", "Cyflixel", "Creativity", "Skills", "Résumé"]) {
    assert.equal(page.toLowerCase().includes(term.toLowerCase()), false, `${term} should not appear on the homepage`);
  }
});

test("display preferences include system, light, dark and saved accent choices", () => {
  const component = read("app/components/site-preferences.tsx");
  const css = read("app/globals.css");
  for (const theme of ["system", "light", "dark"]) assert.ok(component.includes(`"${theme}"`));
  for (const accent of ["copper", "blue", "green", "violet"]) assert.ok(component.includes(`"${accent}"`));
  assert.match(component, /localStorage\.setItem/);
  assert.match(css, /prefers-color-scheme/);
});

test("unused backend, CMS and portfolio routes are removed", () => {
  for (const path of ["worker", "public/admin", "app/resume", "app/writing", "content", "app/components/customize.tsx"]) {
    assert.equal(exists(path), false, `${path} should have been removed`);
  }
});

test("saved theme and accent are applied before first paint", () => {
  const layout = read("app/layout.tsx");
  assert.match(layout, /suppressHydrationWarning/);
  assert.match(layout, /<head>[\s\S]*<script dangerouslySetInnerHTML/);
  for (const key of ["aryan-site-theme", "aryan-site-accent"]) assert.ok(layout.includes(key), `${key} should be read by the inline script`);
  for (const value of ["system", "light", "dark", "copper", "blue", "green", "violet"]) assert.ok(layout.includes(`"${value}"`));
  assert.match(layout, /dataset\.theme/);
  assert.match(layout, /dataset\.accent/);
  assert.match(layout, /media: "\(prefers-color-scheme: light\)", color: "#eeede8"/);
  assert.match(layout, /media: "\(prefers-color-scheme: dark\)", color: "#17191c"/);
  assert.match(read("app/components/site-preferences.tsx"), /useSyncExternalStore/);
});

test("the display settings button is labelled and the panel is keyboard friendly", () => {
  const component = read("app/components/site-preferences.tsx");
  assert.match(component, /aria-label="Display settings"/);
  assert.match(component, /"Escape"/);
  assert.match(component, /pointerdown/);
  assert.match(component, /\.focus\(\)/);
});

test("error pages are styled and respect the colour scheme", () => {
  const css = read("app/globals.css");
  assert.match(css, /\.section-body h1/);
  const globalError = read("app/global-error.tsx");
  assert.match(globalError, /prefers-color-scheme: dark/);
  assert.ok(globalError.includes("#17191c") && globalError.includes("#eeede8"));
});

test("Tailwind and other stale configuration are gone", () => {
  assert.equal(read("app/globals.css").includes("tailwindcss"), false);
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.scripts.start, undefined, "next start does not work with a static export");
  for (const name of ["tailwindcss", "@tailwindcss/postcss"]) {
    assert.equal(name in { ...pkg.dependencies, ...pkg.devDependencies }, false, `${name} should be removed`);
  }
  for (const path of ["CNAME", "postcss.config.mjs", "tests/tsconfig.json", "public/images/uploads"]) {
    assert.equal(exists(path), false, `${path} should have been removed`);
  }
  const tsconfig = JSON.parse(read("tsconfig.json"));
  for (const entry of ["worker", "scripts"]) assert.equal(tsconfig.exclude.includes(entry), false);
});

test("source files use LF line endings and no byte order mark", () => {
  for (const file of ["app/sitemap.ts", "app/robots.ts", ".gitignore"]) {
    const text = read(file);
    assert.equal(text.includes("\r"), false, `${file} should use LF line endings`);
    assert.equal(text.charCodeAt(0) === 0xfeff, false, `${file} should not start with a BOM`);
  }
});

test("static metadata routes are configured for export", () => {
  assert.match(read("app/robots.ts"), /dynamic = "force-static"/);
  assert.match(read("app/sitemap.ts"), /dynamic = "force-static"/);
  assert.match(read("next.config.ts"), /output: "export"/);
});

test("the Pages workflow checks before building and deploys with limited permissions", () => {
  const workflow = read(".github/workflows/deploy.yml");
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /pages: write/);
  assert.match(workflow, /id-token: write/);
  assert.match(workflow, /cancel-in-progress: false/);
  assert.ok(workflow.indexOf("npm run check") < workflow.indexOf("npm run build"));
  assert.doesNotMatch(workflow, /DISCORD_WEBHOOK_URL|pull_request_target/);
});

test("source documentation and workflow contain no common credential patterns", () => {
  const patterns = [
    /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
    /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
    /discord(app)?\.com\/api\/webhooks\/\d+\/[\w-]{30,}/,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    /\bAKIA[0-9A-Z]{16}\b/,
  ];
  for (const file of ["app/page.tsx", "app/layout.tsx", "README.md", "SECURITY.md", ".github/workflows/deploy.yml"]) {
    for (const pattern of patterns) assert.doesNotMatch(read(file), pattern, `${file} contains a possible secret`);
  }
});
