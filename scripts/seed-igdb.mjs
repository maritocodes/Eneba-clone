import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const {
  TWITCH_CLIENT_ID,
  TWITCH_CLIENT_SECRET,
  DATABASE_URL,
  TARGET_GAME_COUNT = "200",
} = process.env;

if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET || !DATABASE_URL) {
  console.error(
    "Missing TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, or DATABASE_URL",
  );
  process.exit(1);
}

const COVERS_DIR = path.resolve("frontend/public/images/covers");
const GIFT_CARDS_DIR = path.resolve("frontend/public/images/gift-cards");
const targetGames = Math.max(50, Number.parseInt(TARGET_GAME_COUNT, 10) || 200);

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
    throw new Error(
      `IGDB ${endpoint} error (${res.status}): ${await res.text()}`,
    );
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

function giftCardSvg(label, subtitle, accentHex) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#18083d"/>
      <stop offset="100%" stop-color="#3b1296"/>
    </linearGradient>
  </defs>
  <rect width="600" height="800" rx="28" fill="url(#bg)"/>
  <rect x="28" y="28" width="544" height="744" rx="22" fill="none" stroke="${accentHex}" stroke-opacity="0.45" stroke-width="3"/>
  <text x="64" y="120" fill="${accentHex}" font-family="Arial, sans-serif" font-size="28" font-weight="700" letter-spacing="3">DIGITAL GIFT CARD</text>
  <text x="64" y="380" fill="#ffffff" font-family="Arial, sans-serif" font-size="52" font-weight="800">${label}</text>
  <text x="64" y="440" fill="#d6ccf5" font-family="Arial, sans-serif" font-size="28">${subtitle}</text>
  <text x="64" y="715" fill="#a899d6" font-family="Arial, sans-serif" font-size="22">Instant Digital Delivery</text>
</svg>`;
}

async function main() {
  await fs.mkdir(COVERS_DIR, { recursive: true });
  await fs.mkdir(GIFT_CARDS_DIR, { recursive: true });

  const token = await getTwitchToken();
  const collected = [];
  const seenNames = new Set();

  // Fetch batches of popular/rated games with covers from IGDB
  const batchQueries = [
    "fields name, summary, first_release_date, cover.image_id, genres.name, platforms.name, rating_count; where cover != null & rating_count != null & rating_count > 20; sort rating_count desc; limit 100; offset 0;",
    "fields name, summary, first_release_date, cover.image_id, genres.name, platforms.name, rating_count; where cover != null & rating_count != null & rating_count > 10; sort rating_count desc; limit 100; offset 100;",
    "fields name, summary, first_release_date, cover.image_id, genres.name, platforms.name, rating_count; where cover != null & first_release_date != null; sort first_release_date desc; limit 100; offset 0;",
  ];

  for (const q of batchQueries) {
    if (collected.length >= targetGames) break;
    const games = await igdbQuery(token, "games", q);
    await sleep(300);

    for (const g of games) {
      if (!g.name || !g.cover?.image_id) continue;
      const key = g.name.trim().toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);

      collected.push({
        name: g.name.trim(),
        description:
          (g.summary && g.summary.trim()) ||
          `Official digital key for ${g.name.trim()}. Delivered instantly after checkout.`,
        genre: g.genres?.[0]?.name || "Action",
        releaseDate: formatUnixDate(g.first_release_date),
        coverImageId: g.cover.image_id,
      });

      if (collected.length >= targetGames) break;
    }
  }

  console.log(`Fetched ${collected.length} real games from IGDB.`);

  // Download unique covers into frontend/public/images/covers/
  const coverMap = new Map(); // coverImageId -> filename
  for (const game of collected) {
    const baseSlug = slugify(game.name) || `game-${coverMap.size + 1}`;
    const filename = `${baseSlug}.jpg`;
    const destPath = path.join(COVERS_DIR, filename);
    const ok = await downloadCover(game.coverImageId, destPath);
    if (ok) {
      coverMap.set(game.coverImageId, `/images/covers/${filename}`);
    }
    await sleep(120);
  }
  console.log(`Saved ${coverMap.size} cover images to ${COVERS_DIR}.`);

  // Gift cards + local SVG artwork
  const giftCards = [
    {
      name: "PlayStation Store Gift Card €25",
      platform: "PlayStation",
      region: "Europe",
      priceCents: 2500,
      accent: "#4da6ff",
    },
    {
      name: "PlayStation Store Gift Card €50",
      platform: "PlayStation",
      region: "Europe",
      priceCents: 5000,
      accent: "#4da6ff",
    },
    {
      name: "PlayStation Store Gift Card $50",
      platform: "PlayStation",
      region: "United States",
      priceCents: 4799,
      accent: "#4da6ff",
    },
    {
      name: "Xbox Gift Card €25",
      platform: "Xbox",
      region: "Europe",
      priceCents: 2500,
      accent: "#39d98a",
    },
    {
      name: "Xbox Gift Card €50",
      platform: "Xbox",
      region: "Europe",
      priceCents: 5000,
      accent: "#39d98a",
    },
    {
      name: "Steam Wallet Gift Card €20",
      platform: "Steam",
      region: "Global",
      priceCents: 2000,
      accent: "#fad318",
    },
    {
      name: "Steam Wallet Gift Card €50",
      platform: "Steam",
      region: "Global",
      priceCents: 5000,
      accent: "#fad318",
    },
    {
      name: "Nintendo eShop Gift Card €25",
      platform: "Nintendo",
      region: "Europe",
      priceCents: 2500,
      accent: "#ff6b6b",
    },
    {
      name: "Nintendo eShop Gift Card €50",
      platform: "Nintendo",
      region: "Europe",
      priceCents: 5000,
      accent: "#ff6b6b",
    },
  ];

  const giftCardProducts = [];
  for (const gc of giftCards) {
    const gcSlug = slugify(`${gc.name}-${gc.region}`);
    const svgFile = `${gcSlug}.svg`;
    await fs.writeFile(
      path.join(GIFT_CARDS_DIR, svgFile),
      giftCardSvg(gc.name, `${gc.platform} • ${gc.region}`, gc.accent),
      "utf8",
    );
    giftCardProducts.push({
      name: gc.name,
      slug: gcSlug,
      category: "gift_card",
      description: `Official digital ${gc.name} (${gc.region}). Delivered instantly after checkout.`,
      platform: gc.platform,
      region: gc.region,
      genre: "Gift Card",
      originalPriceCents: gc.priceCents,
      promoPriceCents: null,
      imageUrl: `/images/gift-cards/${svgFile}`,
      salesCount: 1400,
      releaseDate: "2024-01-01",
      baseOfferCents: Math.round(gc.priceCents * 0.92),
    });
  }

  // Build game products (including a few platform/region variants for realism)
  const platforms = ["Steam", "PlayStation", "Xbox", "Nintendo"];
  const regions = ["Global", "Europe", "United States"];
  const gameProducts = [];
  const usedSlugs = new Set(giftCardProducts.map((p) => p.slug));

  collected.forEach((g, idx) => {
    const imgUrl = coverMap.get(g.coverImageId);
    if (!imgUrl) return;

    const platform = platforms[idx % platforms.length];
    const region = regions[idx % regions.length];
    const baseOfferCents = [1499, 1999, 2499, 2999, 3499, 3999, 4999, 5999][
      idx % 8
    ];
    const originalPriceCents = Math.round(baseOfferCents * 1.35);

    // Give every 6th game an explicit extra promo price so "Top Deals" has plenty of items
    const promoPriceCents =
      idx % 6 === 0 ? Math.round(baseOfferCents * 0.78) : null;

    let slug = slugify(`${g.name}-${platform}-${region}`) || `game-${idx}`;
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${idx + 1}`;
    }
    usedSlugs.add(slug);

    gameProducts.push({
      name: g.name,
      slug,
      category: "game",
      description: g.description,
      platform,
      region,
      genre: g.genre,
      originalPriceCents,
      promoPriceCents,
      imageUrl: imgUrl,
      salesCount: Math.max(250, 3500 - idx * 14),
      releaseDate: g.releaseDate,
      baseOfferCents,
    });
  });

  const allProducts = [...gameProducts, ...giftCardProducts];

  const client = new pg.Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  try {
    await client.query("BEGIN");

    const sellers = [
      { name: "KeyVault EU", rating: 99.6, mult: 1.0 },
      { name: "InstantKeys", rating: 99.2, mult: 1.05 },
      { name: "NordicDigital", rating: 98.9, mult: 1.1 },
    ];

    for (const prod of allProducts) {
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
        ],
      );

      const productId = rows[0].id;

      // Replace offers cleanly for this product
      await client.query("DELETE FROM offers WHERE product_id = $1", [
        productId,
      ]);
      for (const s of sellers) {
        const priceCents = Math.max(
          299,
          Math.round(prod.baseOfferCents * s.mult),
        );
        await client.query(
          `INSERT INTO offers (product_id, seller_name, seller_rating, price_cents, is_active)
           VALUES ($1, $2, $3, $4, true)`,
          [productId, s.name, s.rating, priceCents],
        );
      }
    }

    const bannerImageUrl =
      gameProducts[0]?.imageUrl || "/images/covers/default.jpg";

    await client.query(
      `INSERT INTO homepage_blocks (type, title, subtitle, sort_order, config, is_active) VALUES
        ('banner', 'Instant Digital Game Keys', 'Compare verified sellers on PC, PlayStation, Xbox & Nintendo', 1,
          jsonb_build_object('imageUrl', $1::text, 'ctaText', 'Explore Store', 'ctaHref', '/store?sort=popular'), true),
        ('product_carousel', 'Best Sellers', 'Most popular digital keys right now', 2,
          '{"source": "best_sellers", "limit": 15, "viewAllHref": "/store?sort=popular"}'::jsonb, true),
        ('product_carousel', 'Top Deals', 'Special promo prices on selected titles', 3,
          '{"source": "top_deals", "limit": 15, "viewAllHref": "/store?sort=price_asc"}'::jsonb, true),
        ('product_carousel', 'New Releases', 'Freshly released games ready for instant delivery', 4,
          '{"source": "new_releases", "limit": 15, "viewAllHref": "/store?sort=release_date_desc"}'::jsonb, true),
        ('product_carousel', 'Top Steam Keys', 'Popular PC titles for Steam', 5,
          '{"source": "platform", "platform": "Steam", "limit": 15, "viewAllHref": "/store?platform=Steam"}'::jsonb, true)`,
      [bannerImageUrl],
    );

    await client.query("COMMIT");
    console.log(
      `Seeded ${allProducts.length} products (${gameProducts.length} games + ${giftCardProducts.length} gift cards) and offers into Neon.`,
    );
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
