// Entry program for make.fun boost-x-daily-20261220-2000.
// The scored work is the four quote posts named in POSTS.json; this
// program checks the list is well formed, rejects duplicates, and
// hands it to /output unchanged.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = (process.env.MAKEFUN_BOT_DIR ?? "/bot").trim() || "/bot";
const outDir = (process.env.MAKEFUN_OUTPUT_DIR ?? "/output").trim() || "/output";

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed = JSON.parse(raw) as { posts?: unknown };
if (!Array.isArray(parsed.posts) || parsed.posts.length === 0) {
  throw new Error("POSTS.json must list at least one post");
}
const postUrl = /^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/\d+$/;
const seen = new Set<string>();
for (const post of parsed.posts) {
  if (typeof post !== "string" || !postUrl.test(post)) {
    throw new Error(`Invalid post URL in POSTS.json: ${String(post)}`);
  }
  if (seen.has(post)) throw new Error(`Duplicate post URL: ${post}`);
  seen.add(post);
}
// Every post must come from the same X account: the bounty scores one
// account's four quote posts, so a stray link from another handle would
// be refused by the house and waste the entry.
const handles = new Set(
  [...seen].map((url) => url.split("/")[3].toLowerCase()),
);
if (handles.size !== 1) {
  throw new Error(
    `POSTS.json mixes accounts: ${[...handles].join(", ")}`,
  );
}
// The bounty accepts at most four posts, one per make.fun pool post.
if (seen.size > 4) {
  throw new Error(`POSTS.json lists ${seen.size} posts, at most 4 allowed`);
}
// Post ids grow with time; report the span so a stale link from an
// earlier edition stands out in the run log.
const ids = [...seen].map((url) => BigInt(url.split("/")[5]));
const first = ids.reduce((a, b) => (a < b ? a : b));
const last = ids.reduce((a, b) => (a > b ? a : b));
console.log(
  `Account ${[...handles][0]}, post ids ${first}..${last}`,
);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), raw.endsWith("\n") ? raw : raw + "\n", {
  mode: 0o644,
});
console.log(`Handed over ${parsed.posts.length} post(s) from POSTS.json`);
