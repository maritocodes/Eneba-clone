import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const {
  TWITCH_CLIENT_ID,
  TWITCH_CLIENT_SECRET,
  DATABASE_URL,
  OUT_DIR = "frontend/public/covers",
} = process.env;

if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET || !DATABASE_URL) {
  console.error("Missing TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, or DATABASE_URL");
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. Exchange Twitch credentials ONCE for an App Access Token
async function getTwitchToken() {
  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: TWITCH_CLIENT_ID,
      client_secret: TWITCH_CLIENT_SECRET,
      grant_type: "client_credentials",
    }),
  });
  if (!res.ok) {
    throw new Error(`Twitch token error (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

// 2. Search IGDB for a game's cover image_id
async function fetchCoverImageId(token, title) {
  const escaped = title.replace(/"/g, '\\"');
  const query = `search "${escaped}"; fields name, cover.image_id; where cover != null; limit 1;`;

  const res = await fetch("https://api.igdb.com/v4/games", {
    method: "POST",
    headers: {
      "Client-ID": TWITCH_CLIENT_ID,
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "text/plain",
    },
    body: query,
  });

  if (res.status === 429) {
    // Back off if we hit IGDB's 4 req/sec limit
    await sleep(1000);
    return fetchCoverImageId(token, title);
  }
  if (!res.ok) {
    console.warn(`IGDB error for "${title}": ${res.status}`);
    return null;
  }

  const results = await res.json();
  return results?.[0]?.cover?.image_id ?? null;
}

// 3. Download t_cover_big JPEG to disk
async function downloadCover(imageId, destPath) {
  const url = `https://images.igdb.com/igdb/image/upload/t_cover_big/${imageId}.jpg`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed downloading ${url}: ${res.status}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(destPath, buffer);
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  const client = new pg.Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  // Deduplicate by image_url so multi-platform/region variants only download once
  const { rows } = await client.query(`
    SELECT DISTINCT ON (image_url)
      image_url,
      category,
      TRIM(REGEXP_REPLACE(name, '\\s*\\([^)]+\\)\\s*[A-Z\\s]+$', '')) AS base_title
    FROM products
    WHERE category IN ('game', 'dlc')
    ORDER BY image_url, sales_count DESC
  `);
  await client.end();

  console.log(`Found ${rows.length} unique game/DLC cover paths to check.`);
  const token = await getTwitchToken();

  // Cache title -> imageId so identical base titles across different filenames don't re-query IGDB
  const titleCache = new Map();

  for (const row of rows) {
    const filename = path.basename(row.image_url);
    const destPath = path.join(OUT_DIR, filename);

    // Skip if already downloaded
    try {
      await fs.access(destPath);
      console.log(`SKIP (exists): ${filename}`);
      continue;
    } catch {}

    let imageId = titleCache.get(row.base_title);
    if (imageId === undefined) {
      imageId = await fetchCoverImageId(token, row.base_title);
      titleCache.set(row.base_title, imageId);
      // Stay safely under IGDB's 4 requests/second rate limit
      await sleep(280);
    }

    if (!imageId) {
      console.log(`NO COVER FOUND: "${row.base_title}" -> ${filename}`);
      continue;
    }

    await downloadCover(imageId, destPath);
    console.log(`SAVED: ${filename} (${row.base_title} -> ${imageId})`);
  }

  console.log("Done!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});