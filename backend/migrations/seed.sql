BEGIN;

-- Reset catalog & homepage blocks for deterministic dev re-seeding
TRUNCATE TABLE order_items, orders, cart_items, offers, products, homepage_blocks RESTART IDENTITY CASCADE;

-- Seed 24 diverse games across platforms, regions, genres, release dates, and popularity
INSERT INTO products (
    name, slug, description, platform, region, genre,
    original_price_cents, image_url, sales_count, release_date
) VALUES
    (
        'Elden Ring', 'elden-ring-steam-global',
        'Rise, Tarnished, and be guided by grace to brandish the power of the Elden Ring and become an Elden Lord in the Lands Between.',
        'Steam', 'Global', 'RPG', 5999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Elden+Ring', 1840, '2022-02-25'
    ),
    (
        'Cyberpunk 2077', 'cyberpunk-2077-steam-global',
        'An open-world, action-adventure RPG set in the megalopolis of Night City, where you play as a cyberpunk mercenary wrapped up in a do-or-die fight for survival.',
        'Steam', 'Global', 'RPG', 5999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Cyberpunk+2077', 1620, '2020-12-10'
    ),
    (
        'Red Dead Redemption 2', 'red-dead-redemption-2-rockstar-global',
        'America, 1899. Arthur Morgan and the Van der Linde gang are outlaws on the run across the rugged heartland of America.',
        'Rockstar', 'Global', 'Action', 5999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Red+Dead+2', 1950, '2019-11-05'
    ),
    (
        'Baldur''s Gate 3', 'baldurs-gate-3-steam-europe',
        'Gather your party and return to the Forgotten Realms in a tale of fellowship and betrayal, sacrifice and survival, and the lure of absolute power.',
        'Steam', 'Europe', 'RPG', 5999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Baldurs+Gate+3', 1730, '2023-08-03'
    ),
    (
        'The Witcher 3: Wild Hunt - Complete Edition', 'witcher-3-complete-steam-global',
        'Play as Geralt of Rivia, a monster slayer for hire, tracking down the Child of Prophecy in a war-torn, monster-infested continent.',
        'Steam', 'Global', 'RPG', 4999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Witcher+3', 2100, '2015-05-19'
    ),
    (
        'Grand Theft Auto V: Premium Edition', 'gta-v-premium-rockstar-global',
        'Experience the interwoven stories of Franklin, Michael, and Trevor in Los Santos, plus full access to Grand Theft Auto Online.',
        'Rockstar', 'Global', 'Action', 2999,
        'https://placehold.co/600x800/4618AC/FAD318?text=GTA+V', 2450, '2015-04-14'
    ),
    (
        'Helldivers 2', 'helldivers-2-steam-europe',
        'Enlist in the Helldivers and join the fight for freedom across a hostile galaxy in a fast, frantic, and ferocious third-person co-op shooter.',
        'Steam', 'Europe', 'Shooter', 3999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Helldivers+2', 1410, '2024-02-08'
    ),
    (
        'Monster Hunter Wilds', 'monster-hunter-wilds-steam-global',
        'Track and hunt towering beasts across living, shifting ecosystems in the latest evolution of the Monster Hunter series.',
        'Steam', 'Global', 'Action', 6999,
        'https://placehold.co/600x800/4618AC/FAD318?text=MH+Wilds', 1320, '2025-02-28'
    ),
    (
        'EA Sports FC 26', 'ea-sports-fc-26-ea-global',
        'Build your dream squad in Ultimate Team, manage clubs to glory in Career Mode, and play with realistic HyperMotion physics.',
        'EA App', 'Global', 'Sports', 6999,
        'https://placehold.co/600x800/4618AC/FAD318?text=EA+FC+26', 1580, '2025-09-26'
    ),
    (
        'God of War Ragnarök', 'god-of-war-ragnarok-playstation-europe',
        'Embark on an epic and heartfelt journey as Kratos and Atreus struggle with holding on and letting go across the Nine Realms.',
        'PlayStation', 'Europe', 'Action', 6999,
        'https://placehold.co/600x800/4618AC/FAD318?text=GoW+Ragnarok', 1190, '2022-11-09'
    ),
    (
        'Ghost of Tsushima Director''s Cut', 'ghost-of-tsushima-playstation-global',
        'Forge a new path and wage an unconventional war for the freedom of Tsushima as samurai Jin Sakai.',
        'PlayStation', 'Global', 'Adventure', 5999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Ghost+of+Tsushima', 980, '2024-05-16'
    ),
    (
        'Spider-Man 2', 'spider-man-2-playstation-europe',
        'Swing, jump, and utilize Web Wings across Marvel''s New York as both Peter Parker and Miles Morales.',
        'PlayStation', 'Europe', 'Action', 6999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Spider-Man+2', 1120, '2023-10-20'
    ),
    (
        'Forza Horizon 5', 'forza-horizon-5-xbox-global',
        'Lead breathtaking expeditions across the vibrant and ever-evolving open-world landscapes of Mexico in hundreds of the world''s greatest cars.',
        'Xbox', 'Global', 'Sports', 5999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Forza+Horizon+5', 1050, '2021-11-09'
    ),
    (
        'Call of Duty: Black Ops 6', 'cod-black-ops-6-xbox-europe',
        'A spy action thriller set in the early 90s with a mind-bending campaign, signature Multiplayer, and Round-Based Zombies.',
        'Xbox', 'Europe', 'Shooter', 7999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Black+Ops+6', 1390, '2024-10-25'
    ),
    (
        'Minecraft: Java & Bedrock Edition', 'minecraft-java-bedrock-xbox-global',
        'Explore infinite worlds and build everything from the simplest of homes to the grandest of castles across Java and Bedrock editions.',
        'Xbox', 'Global', 'Simulation', 2999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Minecraft', 2280, '2022-06-07'
    ),
    (
        'The Legend of Zelda: Tears of the Kingdom', 'zelda-tears-of-the-kingdom-nintendo-europe',
        'An epic adventure across the land and skies of Hyrule awaits as Link wields new abilities against dark forces.',
        'Nintendo', 'Europe', 'Adventure', 6999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Zelda+TotK', 1270, '2023-05-12'
    ),
    (
        'Super Mario Bros. Wonder', 'super-mario-bros-wonder-nintendo-us',
        'Classic Mario side-scrolling gameplay is turned on its head with the addition of Wonder Flowers that transform every level.',
        'Nintendo', 'United States', 'Adventure', 5999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Mario+Wonder', 890, '2023-10-20'
    ),
    (
        'Hollow Knight', 'hollow-knight-steam-global',
        'Forge your own path in Hallownest! An epic hand-drawn action adventure through a vast ruined kingdom of insects and heroes.',
        'Steam', 'Global', 'Indie', 1499,
        'https://placehold.co/600x800/4618AC/FAD318?text=Hollow+Knight', 1640, '2017-02-24'
    ),
    (
        'Hades II', 'hades-ii-steam-global',
        'Battle beyond the Underworld using dark sorcery to take on the Titan of Time in this bewitching sequel to the award-winning rogue-like.',
        'Steam', 'Global', 'Indie', 2899,
        'https://placehold.co/600x800/4618AC/FAD318?text=Hades+II', 1010, '2025-09-25'
    ),
    (
        'Stardew Valley', 'stardew-valley-steam-global',
        'You''ve inherited your grandfather''s old farm plot in Stardew Valley. Armed with hand-me-down tools, set out to begin your new life.',
        'Steam', 'Global', 'Simulation', 1399,
        'https://placehold.co/600x800/4618AC/FAD318?text=Stardew+Valley', 1780, '2016-02-26'
    ),
    (
        'Sid Meier''s Civilization VII', 'civilization-vii-steam-europe',
        'Build an empire to stand the test of time across distinct historical Ages in the next chapter of the legendary 4X strategy series.',
        'Steam', 'Europe', 'Strategy', 6999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Civilization+VII', 760, '2025-02-11'
    ),
    (
        'Resident Evil 4 Remake', 'resident-evil-4-remake-steam-global',
        'Survival is just the beginning. Leon S. Kennedy is sent to rescue the president''s kidnapped daughter in a secluded European village.',
        'Steam', 'Global', 'Action', 3999,
        'https://placehold.co/600x800/4618AC/FAD318?text=Resident+Evil+4', 1140, '2023-03-24'
    ),
    (
        'DOOM Eternal', 'doom-eternal-steam-global',
        'Hell''s armies have invaded Earth. Become the Slayer in an epic single-player campaign to conquer demons across dimensions.',
        'Steam', 'Global', 'Shooter', 3999,
        'https://placehold.co/600x800/4618AC/FAD318?text=DOOM+Eternal', 1090, '2020-03-20'
    ),
    (
        'Sekiro: Shadows Die Twice', 'sekiro-shadows-die-twice-steam-us',
        'Carve your own clever path to vengeance as the one-armed wolf in late 1500s Sengoku Japan.',
        'Steam', 'United States', 'Action', NULL,
        'https://placehold.co/600x800/4618AC/FAD318?text=Sekiro', 940, '2019-03-22'
    );

-- Seed 3-4 seller offers per product (+1 inactive offer on Elden Ring to verify filtering)
WITH offer_data(slug, seller_name, seller_rating, price_cents, is_active) AS (
    VALUES
        -- Elden Ring
        ('elden-ring-steam-global', 'InactiveTestSeller', 99.99, 100, false),
        ('elden-ring-steam-global', 'KeyVault EU', 99.60, 3299, true),
        ('elden-ring-steam-global', 'NordicDigital', 98.90, 3449, true),
        ('elden-ring-steam-global', 'InstantKeys', 99.20, 3599, true),
        ('elden-ring-steam-global', 'PixelMarket', 96.40, 3750, true),

        -- Cyberpunk 2077
        ('cyberpunk-2077-steam-global', 'InstantKeys', 99.20, 2199, true),
        ('cyberpunk-2077-steam-global', 'KeyVault EU', 99.60, 2299, true),
        ('cyberpunk-2077-steam-global', 'GameForge Store', 97.80, 2450, true),

        -- Red Dead Redemption 2
        ('red-dead-redemption-2-rockstar-global', 'BalkanKeys', 98.40, 1499, true),
        ('red-dead-redemption-2-rockstar-global', 'KeyVault EU', 99.60, 1599, true),
        ('red-dead-redemption-2-rockstar-global', 'TurboCodes', 95.80, 1749, true),

        -- Baldur's Gate 3
        ('baldurs-gate-3-steam-europe', 'NordicDigital', 98.90, 4499, true),
        ('baldurs-gate-3-steam-europe', 'KeyVault EU', 99.60, 4699, true),
        ('baldurs-gate-3-steam-europe', 'InstantKeys', 99.20, 4899, true),

        -- The Witcher 3
        ('witcher-3-complete-steam-global', 'PixelMarket', 96.40, 899, true),
        ('witcher-3-complete-steam-global', 'InstantKeys', 99.20, 999, true),
        ('witcher-3-complete-steam-global', 'KeyVault EU', 99.60, 1149, true),

        -- GTA V
        ('gta-v-premium-rockstar-global', 'TurboCodes', 95.80, 1049, true),
        ('gta-v-premium-rockstar-global', 'BalkanKeys', 98.40, 1129, true),
        ('gta-v-premium-rockstar-global', 'KeyVault EU', 99.60, 1299, true),

        -- Helldivers 2
        ('helldivers-2-steam-europe', 'KeyVault EU', 99.60, 2799, true),
        ('helldivers-2-steam-europe', 'NordicDigital', 98.90, 2899, true),
        ('helldivers-2-steam-europe', 'GameForge Store', 97.80, 3099, true),

        -- Monster Hunter Wilds
        ('monster-hunter-wilds-steam-global', 'InstantKeys', 99.20, 4999, true),
        ('monster-hunter-wilds-steam-global', 'KeyVault EU', 99.60, 5199, true),
        ('monster-hunter-wilds-steam-global', 'NordicDigital', 98.90, 5399, true),

        -- EA Sports FC 26
        ('ea-sports-fc-26-ea-global', 'GameForge Store', 97.80, 3899, true),
        ('ea-sports-fc-26-ea-global', 'KeyVault EU', 99.60, 4099, true),
        ('ea-sports-fc-26-ea-global', 'BalkanKeys', 98.40, 4299, true),

        -- God of War Ragnarok
        ('god-of-war-ragnarok-playstation-europe', 'NordicDigital', 98.90, 3799, true),
        ('god-of-war-ragnarok-playstation-europe', 'KeyVault EU', 99.60, 3999, true),
        ('god-of-war-ragnarok-playstation-europe', 'PixelMarket', 96.40, 4199, true),

        -- Ghost of Tsushima
        ('ghost-of-tsushima-playstation-global', 'InstantKeys', 99.20, 3499, true),
        ('ghost-of-tsushima-playstation-global', 'KeyVault EU', 99.60, 3699, true),
        ('ghost-of-tsushima-playstation-global', 'TurboCodes', 95.80, 3850, true),

        -- Spider-Man 2
        ('spider-man-2-playstation-europe', 'KeyVault EU', 99.60, 4299, true),
        ('spider-man-2-playstation-europe', 'NordicDigital', 98.90, 4499, true),
        ('spider-man-2-playstation-europe', 'GameForge Store', 97.80, 4699, true),

        -- Forza Horizon 5
        ('forza-horizon-5-xbox-global', 'BalkanKeys', 98.40, 2299, true),
        ('forza-horizon-5-xbox-global', 'InstantKeys', 99.20, 2499, true),
        ('forza-horizon-5-xbox-global', 'KeyVault EU', 99.60, 2650, true),

        -- Call of Duty: Black Ops 6
        ('cod-black-ops-6-xbox-europe', 'GameForge Store', 97.80, 4899, true),
        ('cod-black-ops-6-xbox-europe', 'KeyVault EU', 99.60, 5099, true),
        ('cod-black-ops-6-xbox-europe', 'InstantKeys', 99.20, 5299, true),

        -- Minecraft
        ('minecraft-java-bedrock-xbox-global', 'KeyVault EU', 99.60, 1799, true),
        ('minecraft-java-bedrock-xbox-global', 'PixelMarket', 96.40, 1899, true),
        ('minecraft-java-bedrock-xbox-global', 'TurboCodes', 95.80, 1999, true),

        -- Zelda TotK
        ('zelda-tears-of-the-kingdom-nintendo-europe', 'NordicDigital', 98.90, 4699, true),
        ('zelda-tears-of-the-kingdom-nintendo-europe', 'KeyVault EU', 99.60, 4899, true),
        ('zelda-tears-of-the-kingdom-nintendo-europe', 'InstantKeys', 99.20, 5149, true),

        -- Super Mario Bros. Wonder
        ('super-mario-bros-wonder-nintendo-us', 'InstantKeys', 99.20, 4199, true),
        ('super-mario-bros-wonder-nintendo-us', 'KeyVault EU', 99.60, 4399, true),
        ('super-mario-bros-wonder-nintendo-us', 'BalkanKeys', 98.40, 4549, true),

        -- Hollow Knight
        ('hollow-knight-steam-global', 'PixelMarket', 96.40, 599, true),
        ('hollow-knight-steam-global', 'KeyVault EU', 99.60, 649, true),
        ('hollow-knight-steam-global', 'InstantKeys', 99.20, 749, true),

        -- Hades II
        ('hades-ii-steam-global', 'KeyVault EU', 99.60, 2199, true),
        ('hades-ii-steam-global', 'NordicDigital', 98.90, 2299, true),
        ('hades-ii-steam-global', 'GameForge Store', 97.80, 2449, true),

        -- Stardew Valley
        ('stardew-valley-steam-global', 'BalkanKeys', 98.40, 749, true),
        ('stardew-valley-steam-global', 'KeyVault EU', 99.60, 829, true),
        ('stardew-valley-steam-global', 'InstantKeys', 99.20, 899, true),

        -- Civilization VII
        ('civilization-vii-steam-europe', 'NordicDigital', 98.90, 4799, true),
        ('civilization-vii-steam-europe', 'KeyVault EU', 99.60, 4999, true),
        ('civilization-vii-steam-europe', 'GameForge Store', 97.80, 5299, true),

        -- Resident Evil 4 Remake
        ('resident-evil-4-remake-steam-global', 'InstantKeys', 99.20, 1799, true),
        ('resident-evil-4-remake-steam-global', 'KeyVault EU', 99.60, 1899, true),
        ('resident-evil-4-remake-steam-global', 'PixelMarket', 96.40, 2049, true),

        -- DOOM Eternal
        ('doom-eternal-steam-global', 'TurboCodes', 95.80, 799, true),
        ('doom-eternal-steam-global', 'KeyVault EU', 99.60, 899, true),
        ('doom-eternal-steam-global', 'BalkanKeys', 98.40, 999, true),

        -- Sekiro
        ('sekiro-shadows-die-twice-steam-us', 'KeyVault EU', 99.60, 2899, true),
        ('sekiro-shadows-die-twice-steam-us', 'InstantKeys', 99.20, 3049, true),
        ('sekiro-shadows-die-twice-steam-us', 'NordicDigital', 98.90, 3199, true)
)
INSERT INTO offers (product_id, seller_name, seller_rating, price_cents, is_active)
SELECT p.id, d.seller_name, d.seller_rating, d.price_cents, d.is_active
FROM offer_data d
JOIN products p ON p.slug = d.slug;

-- Seed 5 backend-driven homepage blocks
INSERT INTO homepage_blocks (type, title, subtitle, sort_order, config, is_active) VALUES
    (
        'banner',
        'Instant Digital Game Keys',
        'Compare verified sellers and save up to 80% on PC, PlayStation, Xbox & Nintendo',
        1,
        '{"imageUrl": "https://placehold.co/1400x420/2A0D6B/FAD318?text=Featured+Deals+Banner", "ctaText": "Explore Store", "ctaHref": "/store?sort=popular"}'::jsonb,
        true
    ),
    (
        'product_carousel',
        'Best Sellers',
        'Most popular digital keys bought by gamers right now',
        2,
        '{"source": "best_sellers", "limit": 15, "viewAllHref": "/store?sort=popular"}'::jsonb,
        true
    ),
    (
        'product_carousel',
        'Top Deals',
        'Biggest percentage discounts off retail price',
        3,
        '{"source": "top_deals", "limit": 15, "viewAllHref": "/store?sort=price_asc"}'::jsonb,
        true
    ),
    (
        'product_carousel',
        'New Releases',
        'Freshly launched titles ready for instant delivery',
        4,
        '{"source": "new_releases", "limit": 15, "viewAllHref": "/store?sort=release_date_desc"}'::jsonb,
        true
    ),
    (
        'product_carousel',
        'Top Steam Keys',
        'Fan-favorite PC games activated directly on Steam',
        5,
        '{"source": "platform", "platform": "Steam", "limit": 15, "viewAllHref": "/store?platform=Steam"}'::jsonb,
        true
    );

COMMIT;