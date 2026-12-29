// Tuesday tide ledger for the 29 December 2026 Boost round.
// Reads POSTS.json beside this file, checks the quoted-post links
// arrive in strict order, and prints a small tide summary.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const raw = readFileSync(join(here, "POSTS.json"), "utf8");
const data: unknown = JSON.parse(raw);

if (
  typeof data !== "object" ||
  data === null ||
  !Array.isArray((data as { posts?: unknown }).posts)
) {
  throw new Error("POSTS.json must hold a posts array");
}

const links = (data as { posts: unknown[] }).posts;
const ids: bigint[] = [];

for (const link of links) {
  if (typeof link !== "string") {
    throw new Error("every post entry must be a string link");
  }
  const match = link.match(/\/status\/(\d+)$/);
  if (!match) {
    throw new Error(`not a post link: ${link}`);
  }
  ids.push(BigInt(match[1]));
}

for (let i = 1; i < ids.length; i += 1) {
  if (ids[i] === ids[i - 1]) {
    throw new Error(`duplicate post id ${ids[i]}`);
  }
  if (ids[i] < ids[i - 1]) {
    throw new Error(`post ids out of order at ${ids[i]}`);
  }
}

const span = ids.length > 1 ? ids[ids.length - 1] - ids[0] : 0n;

let risingGaps = 0;
for (let i = 1; i < ids.length; i += 1) {
  const gap = ids[i] - ids[i - 1];
  if (gap % 2n === 1n) risingGaps += 1;
}

// Seal mixes each id's low digits with its slot, seeded by the day,
// so a swapped or repeated link changes the printed summary.
let seal = 29n;
ids.forEach((id, slot) => {
  seal = (seal * 31n + (id % 1000003n) + BigInt(slot + 1) * 17n) % 900001n;
});

console.log(
  `Tuesday tide ledger: ${ids.length} post(s), span ${span}, ` +
    `odd gaps ${risingGaps}, seal ${seal}`,
);
