import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-static";

export function GET() {
  return new Response(readFileSync(join(process.cwd(), "app/story-theme-sw.js/worker.js"), "utf8"), {
    headers: { "Content-Type": "application/javascript; charset=utf-8" },
  });
}
