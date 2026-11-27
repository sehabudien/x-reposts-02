// makefun-x-reposts-02 entry (Node 22, standard library only, no network).
//
// The entry is Seha's own posts on X: each one quotes, or replies directly to,
// a different one of make.fun's newest posts on x.com/makefunai, with make.fun
// or @makefunai and his play code in its own words. POSTS.json at the repo root
// names up to 15 of those posts; the house reads their reposts, quotes and
// likes from X itself, so nothing this program writes about them is scored.
//
// What this program does:
//   1. reads POSTS.json from the repository root,
//   2. validates its shape (an object holding a "posts" list of 0 to 15 items,
//      each an X post address, every post named once),
//   3. copies POSTS.json unchanged to /output/POSTS.json, where the gate reads it,
//   4. writes a short deterministic validation report to /output/report.txt.
//
// The list is a placeholder (empty) until Seha posts on X and the parent fills
// in the real addresses: an empty list passes this program's shape check with a
// clear "placeholder" note, and the gate itself will refuse it until at least
// one real post is named.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand
// in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_POSTS = 15;

// An X post address as the house reads it: https://x.com/<handle>/status/<id>,
// or the same on twitter.com, with www. or mobile. before either, or the
// /i/web/status/<id> form. A query or fragment after it is read past.
const POST_URL = /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/(\d+)|[A-Za-z0-9_]+\/status\/(\d+))(?:[?#].*)?$/;

// The numeric post id is what makes a post one post: the same post named
// through x.com, twitter.com, www. or /i/web/status is still one post.
function postIdOf(url: string): string | null {
  const m = POST_URL.exec(url);
  if (!m) return null;
  return m[1] ?? m[2];
}

const postsPath = join(BOT_DIR, 'POSTS.json');
const raw = readFileSync(postsPath, 'utf8');

// The scorer's posts_file cap: POSTS.json must be at most 16384 bytes.
if (Buffer.byteLength(raw, 'utf8') > 16384) {
  console.error(`POSTS.json is ${Buffer.byteLength(raw, 'utf8')} bytes; at most 16384 are allowed.`);
  process.exit(1);
}
const data: unknown = JSON.parse(raw);

if (typeof data !== 'object' || data === null || Array.isArray(data)) {
  console.error('POSTS.json must be a JSON object holding a "posts" list.');
  process.exit(1);
}
const posts: unknown = (data as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  console.error('POSTS.json must hold a "posts" list.');
  process.exit(1);
}
if (posts.length > MAX_POSTS) {
  console.error(`POSTS.json names ${posts.length} posts; at most ${MAX_POSTS} are allowed.`);
  process.exit(1);
}

const seen = new Set<string>();
const bad: string[] = [];
for (const item of posts) {
  if (typeof item !== 'string') {
    bad.push(String(item));
    continue;
  }
  const id = postIdOf(item);
  if (id === null) {
    bad.push(item);
    continue;
  }
  if (seen.has(id)) {
    bad.push(`${item} (same post named twice)`);
    continue;
  }
  seen.add(id);
}
if (bad.length > 0) {
  console.error(`POSTS.json has ${bad.length} bad entr${bad.length === 1 ? 'y' : 'ies'}:`);
  for (const entry of bad) console.error(`  - ${entry}`);
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(postsPath, join(OUTPUT_DIR, 'POSTS.json'));

const lines: string[] = [
  'makefun-x-reposts-02 entry report',
  `posts named: ${posts.length}`,
  `distinct posts: ${seen.size}`,
  `all addresses valid X post URLs: ${bad.length === 0 ? 'yes' : 'no'}`,
  posts.length === 0
    ? 'status: placeholder — no posts yet; fill POSTS.json with the X post addresses before submitting'
    : 'status: ready to submit',
];
for (const item of posts) lines.push(`- ${item}`);
writeFileSync(join(OUTPUT_DIR, 'report.txt'), lines.join('\n') + '\n', 'utf8');

console.log(`POSTS.json: ${posts.length} post${posts.length === 1 ? '' : 's'}, all valid, copied to ${OUTPUT_DIR}.`);
