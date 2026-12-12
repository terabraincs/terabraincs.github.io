import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { pagesRuntimeAssetUrl } from "../lib/cloudflareAssets.ts";

const app = fileURLToPath(new URL("../", import.meta.url));
const stagingRoot = path.resolve(app, "../.codex-temp");
fs.mkdirSync(stagingRoot, { recursive: true });
const stage = fs.mkdtempSync(path.join(stagingRoot, "pages-build-"));
const sourceOnly = process.argv.includes("--source-only") || !fs.existsSync(path.join(app, "public"));
console.log(`Pages build workspace: ${stage}`);

const read = relative => JSON.parse(fs.readFileSync(path.join(app, relative), "utf8"));
const hostedModels = read("lib/data/hosted-spine-models.json");
const aliases = read("lib/data/spine-effect-file-aliases.json");
const modelFiles = model => [model.jsonUrl, model.atlasUrl, model.textureUrl]
  .filter(url => url?.startsWith("/spine/"))
  .flatMap(url => [url, aliases[url] ?? url])
  .map(url => decodeURIComponent(url).slice(1));
const hostedFiles = new Set(hostedModels.flatMap(modelFiles));
const localManifest = path.join(app, "public/spine/manifest.json");
if (!sourceOnly && fs.existsSync(localManifest)) {
  const hostedIds = new Set(hostedModels.map(model => model.id));
  // The standalone viewer can still show entries whose files have no hosted ZIP.
  for (const model of read("public/spine/manifest.json").models) {
    if (!hostedIds.has(model.id)) {
      for (const file of modelFiles(model)) hostedFiles.delete(file);
    }
  }
}

const siteFiles = ["app", "components", "lib", "next.config.ts", "package.json",
  "package-lock.json", "postcss.config.mjs", "tsconfig.json", "scripts/generate-character-sound-worklet.mjs",
  "docs/collection/trophy/illustration-source-plan.json"];
siteFiles.push(...sourceOnly ? read("lib/data/pages-build-inputs.json") : ["data", "json"]);
for (const file of siteFiles) {
  fs.cpSync(path.join(app, file), path.join(stage, file), { recursive: true });
}
for (const file of fs.readdirSync(path.join(stage, "components"), { recursive: true, withFileTypes: true })) {
  if (!file.isFile() || !file.name.endsWith(".css")) continue;
  const filename = path.join(file.parentPath, file.name);
  const css = fs.readFileSync(filename, "utf8");
  const remoteCss = css.replace(/url\(\s*(["']?)(\/[^\s)"']+)\1\s*\)/gu, (original, _quote, url) => {
    const resolved = pagesRuntimeAssetUrl(url);
    return resolved === url ? original : `url("${resolved}")`;
  });
  if (remoteCss !== css) fs.writeFileSync(filename, remoteCss, "utf8");
}
const publicRoot = path.join(app, "public");
const catalog = read("lib/data/pages-hosted-public-files.json");
const storyFile = path.join(publicRoot, "story/reader/data/index.json");
const story = !sourceOnly && fs.existsSync(storyFile) ? read("public/story/reader/data/index.json") : catalog.storySource;
if (story.version !== catalog.storySource.version || story.generatedAt !== catalog.storySource.generatedAt) {
  throw new Error("Refresh the hosted file catalog after publishing the matching story version");
}
const omittedPublicPaths = new Set([
  "spine/effects",
  "spine/original-runtime",
  "spine/audio/assets",
  "unit/unit_illust_standing",
  "story/reader/manifest.json",
  "story/reader/manifest.v1.json",
  "story/map-ui/omen-native/client-runtime.json",
  // Runtime audio uses the corresponding hosted Ogg copies.
  "minigames/cafe-strega/audio/bgm/CUTSCENE_TALK_03.wav",
  "minigames/cafe-strega/client-source-v2/audio/CUTSCENE_TALK_03.wav",
  "minigames/sword-training/audio/bgm/THEMA_CA_TWINTAIL.wav",
  "minigames/sword-training/client-source/audio/THEMA_CA_TWINTAIL.wav",
  "minigames/sword-training/audio/bgm/THEMA_GAMECIRCLE_02.wav",
  "minigames/sword-training/client-source/audio/THEMA_GAMECIRCLE_02.wav",
]);
if (!sourceOnly && fs.existsSync(publicRoot)) {
  fs.cpSync(publicRoot, path.join(stage, "public"), { recursive: true, dereference: true, filter: source => {
    const relative = path.relative(publicRoot, source).split(path.sep).join("/");
    return !omittedPublicPaths.has(relative)
      && !hostedFiles.has(relative)
      && !/^(?:game-assets\/common|story\/reader)\/fonts\/(?:MainFont|Rajdhani-SemiBold)\.ttf$/u.test(relative);
  } });
}
fs.cpSync(path.join(app, "node_modules"), path.join(stage, "node_modules"), { recursive: true, dereference: true });
const options = { cwd: stage, stdio: "inherit", env: {
  ...process.env,
  COUNTERSIDE_ASSET_ROOT: sourceOnly ? path.join(stage, "unavailable-extracted-assets") : process.env.COUNTERSIDE_ASSET_ROOT || path.resolve(app, "../../CS_asset"),
  NEXT_PUBLIC_SPINE_EFFECTS_LOCAL: "0",
} };
execFileSync(process.execPath, ["scripts/generate-character-sound-worklet.mjs"], options);
execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build", "--webpack"], options);

const output = path.join(stage, "out");
// Next's static client requests dot-separated segment names. The Windows
// exporter can leave the nested segments as directories inside the route.
const outputFiles = fs.readdirSync(output, { recursive: true, withFileTypes: true }).filter(file => file.isFile());
let normalizedSegments = 0;
for (const file of outputFiles) {
  if (!file.name.endsWith(".txt")) continue;
  const source = path.join(file.parentPath, file.name);
  const parts = path.relative(output, source).split(path.sep);
  const firstSegment = parts.slice(0, -1).findIndex(part => part.startsWith("__next."));
  if (firstSegment === -1) continue;
  const route = path.join(output, ...parts.slice(0, firstSegment));
  if (!fs.existsSync(path.join(route, "index.html"))) continue;
  const destination = path.join(route, parts.slice(firstSegment).join("."));
  if (fs.existsSync(destination)) throw new Error(`Duplicate Next.js export segment: ${destination}`);
  fs.renameSync(source, destination);
  normalizedSegments += 1;
}
console.log(`Normalized Next.js export segments: ${normalizedSegments}`);
const runtime = read("lib/data/pages-runtime-assets.json");
const hostedPaths = new Set([...catalog.paths, ...[
  ...runtime.existing, ...runtime.skills, ...Object.keys(runtime.assets), ...Object.keys(runtime.animations),
  ...read("lib/data/pages-hosted-details.json"),
].map(url => url.slice(1))]);
const directReferences = new Set();
for (const file of outputFiles) {
  const extension = path.extname(file.name);
  if (extension !== ".css" && extension !== ".html") continue;
  const source = fs.readFileSync(path.join(file.parentPath, file.name), "utf8");
  const markup = extension === ".html" ? source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, "") : source;
  for (const match of markup.matchAll(/(?:\b(?:href|src|poster|srcSet)=["']|url\(\s*(?:["']|&quot;)?)\/([^\s)"'&?#,]+)/gu)) {
    const relative = decodeURI(match[1]);
    if (hostedPaths.has(relative)) directReferences.add(relative);
  }
}
// Keep originals available to Next's build-time lookups and trim only the export.
for (const relative of hostedPaths) {
  if (directReferences.has(relative)) continue;
  const file = path.resolve(output, relative);
  if (!file.startsWith(output + path.sep)) throw new Error(`Unsafe hosted file path: ${relative}`);
  if (fs.statSync(file, { throwIfNoEntry: false })?.isFile()) fs.unlinkSync(file);
}
fs.writeFileSync(path.join(output, ".nojekyll"), "", "utf8");
let totalBytes = 0;
for (const file of fs.readdirSync(output, { recursive: true, withFileTypes: true })) {
  if (file.isFile()) totalBytes += fs.statSync(path.join(file.parentPath, file.name)).size;
}
if (totalBytes >= 1_000_000_000) throw new Error(`GitHub Pages output exceeds 1 GB: ${totalBytes} bytes`);
console.log(`Pages site output: ${output} (${totalBytes} bytes)`);
