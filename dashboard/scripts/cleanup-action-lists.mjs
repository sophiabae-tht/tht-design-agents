// One-off: deletes the per-session tool-call lists older dashboard builds kept in Redis (s:<id>:x and s:<id>:xs).
// The dashboard now keeps only each agent's latest action, on the session and agent records, so nothing reads these.
// Touches nothing else: sessions (s:<id>), agents (s:<id>:a), projects, activity and the queue stay as they are.
//
// Dry run (lists what it would delete):  node --env-file=.env.local scripts/cleanup-action-lists.mjs
// Delete:                                node --env-file=.env.local scripts/cleanup-action-lists.mjs --delete
// Run it again after deploying: the old build keeps writing these lists until the new one is live.
import { Redis } from "@upstash/redis";

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
if (!url || !token) {
  console.error("Redis is not configured. Run with --env-file pointing at a file with KV_REST_API_URL and KV_REST_API_TOKEN.");
  process.exit(1);
}
const r = new Redis({ url, token });
const remove = process.argv.includes("--delete");

// Only these two exact shapes: "s:" + session ID + ":x" or ":xs".
const OLD_KEY = /^s:[^:]+:(x|xs)$/;
const keys = [];
for (const match of ["s:*:x", "s:*:xs"]) {
  let cursor = "0";
  do {
    const [next, batch] = await r.scan(cursor, { match, count: 500 });
    cursor = String(next);
    for (const k of batch) if (OLD_KEY.test(k) && !keys.includes(k)) keys.push(k);
  } while (cursor !== "0");
}

const lists = keys.filter((k) => k.endsWith(":x")).length;
console.log(`Found ${keys.length} old keys: ${lists} tool-call lists, ${keys.length - lists} status hashes.`);
if (!keys.length) process.exit(0);
if (!remove) {
  console.log("Dry run, nothing deleted. Add --delete to remove them.");
  process.exit(0);
}
let deleted = 0;
for (let i = 0; i < keys.length; i += 100) deleted += await r.del(...keys.slice(i, i + 100));
console.log(`Deleted ${deleted} keys.`);
