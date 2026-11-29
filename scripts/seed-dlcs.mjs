import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const {
  TWITCH_CLIENT_ID,
  TWITCH_CLIENT_SECRET,
  DATABASE_URL,
  TARGET_DLC_COUNT = "36",
} = process.env;

if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET || !DATABASE_URL) {
  console.error("Missing TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, or DATABASE_URL");
  process.exit(1);
}

const COVERS_DIR = path.resolve("frontend/public/images/covers");
const targetDlcs = Math.max(10, Number.parseInt(TARGET_DLC_COUNT, 10) || 36);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function formatUnixDate(unixSec) {
  if (!unixSec || typeof unixSec !== "number") return "2023-06-15";
  const d = new Date(unixSec * 1000);
  if (Number.isNaN(d.getTime())) return "2023-06-15";
  return d.toISOString().slice(0, 10);
}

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
    throw new Error(`Twitch auth failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function igdbQuery(token, endpoint, apicalypseBody) {
  const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: "POST",
    headers: {
      "Client-ID": TWITCH_CLIENT_ID,
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "text/plain",
    },
    body: apicalypseBody,
  });

  if (res.status === 429) {
    await sleep(1100);
    return igdbQuery(token, endpoint, apicalypseBody);
  }
  if (!res.ok) {
    throw new Error(`IGDB ${endpoint} error (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function downloadCover(imageId, destPath) {
  try {
    await fs.access(destPath);
    return true;
  } catch {}

  const url = `https://images.igdb.com/igdb/image/upload/t_cover_big/${imageId}.jpg`;
  const res = await fetch(url);
  if (!res.ok) return false;
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(destPath, buf);
  return true;
}

async function main() {
  await fs.mkdir(COVERS_DIR, { recursive: true });

  const token = await getTwitchToken();
  const collected = [];
  const seenNames = new Set();

  // Well-known DLCs & expansions first so popular titles show up reliably
  const featuredDlcNames = [
    "Elden Ring: Shadow of the Erdtree",
    "Cyberpunk 2077: Phantom Liberty",
    "The Witcher 3: Wild Hunt - Blood and Wine",
    "The Witcher 3: Wild Hunt - Hearts of Stone",
    "Monster Hunter World: Iceborne",
    "Monster Hunter Rise: Sunbreak",
    "Dark Souls III: The Ringed City",
    "Bloodborne: The Old Hunters",
    "Horizon Forbidden West: Burning Shores",
    "Resident Evil 4: Separate Ways",
    "Factorio: Space Age",
    "Destiny 2: The Final Shape",
    "Final Fantasy XIV: Dawntrail",
    "World of Warcraft: The War Within",
    "RimWorld: Biotech",
    "Stellaris: Utopia",
    "Civilization VI: Gathering Storm",
    "Cuphead: The Delicious Last Course",
    "Outer Wilds: Echoes of the Eye",
    "Doom Eternal: The Ancient Gods - Part One",
  ];

  for (const title of featuredDlcNames) {
    if (collected.length >= targetDlcs) break;
    const escaped = title.replace(/"/g, '\\"');
    const results = await igdbQuery(
      token,
      "games",
      `search "${escaped}"; fields name, summary, first_release_date, cover.image_id, genres.name; where cover != null; limit 1;`
    );
    await sleep(280);

    const g = results?.[0];
    if (!g?.name || !g?.cover?.image_id) continue;
    const key = g.name.trim().toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);

    collected.push({
      name: g.name.trim(),
      description:
        (g.summary && g.summary.trim()) ||
        `Official digital expansion key for ${g.name.trim()}. Requires base game.`,
      genre: g.genres?.[0]?.name || "RPG",
      releaseDate: formatUnixDate(g.first_release_date),
      coverImageId: g.cover.image_id,
    });
  }

  // Fill remaining slots with top-rated IGDB DLCs/expansions (category 1 = DLC, 2 = Expansion)
  if (collected.length < targetDlcs) {
    const extraDlcs = await igdbQuery(
      token,
      "games",
      `fields name, summary, first_release_date, cover.image_id, genres.name, rating_count;
       where cover != null & category = (1, 2) & rating_count != null & rating_count > 5;
       sort rating_count desc;
       limit 80;`
    );
    await sleep(280);

    for (const g of extraDlcs) {
      if (collected.length >= targetDlcs) break;
      if (!g.name || !g.cover?.image_id) continue;
      const key = g.name.trim().toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);

      collected.push({
        name: g.name.trim(),
        description:
          (g.summary && g.summary.trim()) ||
          `Official digital DLC key for ${g.name.trim()}. Delivered instantly after checkout.`,
        genre: g.genres?.[0]?.name || "Action",
        releaseDate: formatUnixDate(g.first_release_date),
        coverImageId: g.cover.image_id,
      });
    }
  }

  console.log(`Fetched ${collected.length} real DLCs/expansions from IGDB.`);

  const coverMap = new Map();
  for (const dlc of collected) {
    const baseSlug = slugify(dlc.name) || `dlc-${coverMap.size + 1}`;
    const filename = `${baseSlug}.jpg`;
    const destPath = path.join(COVERS_DIR, filename);
    const ok = await downloadCover(dlc.coverImageId, destPath);
    if (ok) {
      coverMap.set(dlc.coverImageId, `/images/covers/${filename}`);
    }
    await sleep(120);
  }
  console.log(`Saved ${coverMap.size} DLC cover images to ${COVERS_DIR}.`);

  const platforms = ["Steam", "PlayStation", "Xbox", "Nintendo"];
  const regions = ["Global", "Europe", "United States"];
  const usedSlugs = new Set();
  const dlcProducts = [];

  collected.forEach((d, idx) => {
    const imgUrl = coverMap.get(d.coverImageId);
    if (!imgUrl) return;

    const platform = platforms[idx % platforms.length];
    const region = regions[idx % regions.length];
    const baseOfferCents = [999, 1499, 1999, 2499, 2999, 3499][idx % 6];
    const originalPriceCents = Math.round(baseOfferCents * 1.3);
    const promoPriceCents = idx % 5 === 0 ? Math.round(baseOfferCents * 0.8) : null;

    let slug = slugify(`${d.name}-${platform}-${region}`) || `dlc-${idx}`;
    if (usedSlugs.has(slug)) {
      slug = `${slug}-dlc-${idx + 1}`;
    }
    usedSlugs.add(slug);

    dlcProducts.push({
      name: d.name,
      slug,
      category: "dlc",
      description: d.description,
      platform,
      region,
      genre: d.genre,
      originalPriceCents,
      promoPriceCents,
      imageUrl: imgUrl,
      salesCount: Math.max(200, 1900 - idx * 35),
      releaseDate: d.releaseDate,
      baseOfferCents,
    });
  });

  const client = new pg.Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  try {
    await client.query("BEGIN");

    const sellers = [
      { name: "KeyVault EU", rating: 99.6, mult: 1.0 },
      { name: "InstantKeys", rating: 99.2, mult: 1.06 },
      { name: "NordicDigital", rating: 98.9, mult: 1.12 },
    ];

    for (const prod of dlcProducts) {
      const { rows } = await client.query(
        `INSERT INTO products (
          name, slug, category, description, platform, region, genre,
          original_price_cents, promo_price_cents, image_url, sales_count, release_date
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (slug) DO UPDATE SET
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          description = EXCLUDED.description,
          platform = EXCLUDED.platform,
          region = EXCLUDED.region,
          genre = EXCLUDED.genre,
          original_price_cents = EXCLUDED.original_price_cents,
          promo_price_cents = EXCLUDED.promo_price_cents,
          image_url = EXCLUDED.image_url,
          sales_count = EXCLUDED.sales_count,
          release_date = EXCLUDED.release_date
        RETURNING id`,
        [
          prod.name,
          prod.slug,
          prod.category,
          prod.description,
          prod.platform,
          prod.region,
          prod.genre,
          prod.originalPriceCents,
          prod.promoPriceCents,
          prod.imageUrl,
          prod.salesCount,
          prod.releaseDate,
        ]
      );

      const productId = rows[0].id;

      await client.query("DELETE FROM offers WHERE product_id = $1", [productId]);
      for (const s of sellers) {
        const priceCents = Math.max(299, Math.round(prod.baseOfferCents * s.mult));
        await client.query(
          `INSERT INTO offers (product_id, seller_name, seller_rating, price_cents, is_active)
           VALUES ($1, $2, $3, $4, true)`,
          [productId, s.name, s.rating, priceCents]
        );
      }
    }

    await client.query("COMMIT");
    console.log(`Seeded ${dlcProducts.length} DLCs and offers into Neon.`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});