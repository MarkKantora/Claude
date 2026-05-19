-- ============================================================
-- Hua Hin Tourist Map PWA — Seed Data
-- ============================================================

INSERT INTO public.locations
  (name, description, category, lat, lng, image_url, is_premium, website_url)
VALUES
  (
    'Cicada Market',
    'Vibrant weekend art market with local crafts, street food, and live music.',
    'market',
    12.5509,
    99.9579,
    NULL,
    FALSE,
    NULL
  ),
  (
    'Vana Nava Water Jungle',
    'Thailand''s first water jungle park with thrilling slides and lazy rivers.',
    'attraction',
    12.5700,
    99.9510,
    NULL,
    FALSE,
    NULL
  ),
  (
    'Hua Hin Night Market',
    'The original night market in the heart of Hua Hin. Fresh seafood and Thai street food.',
    'market',
    12.5684,
    99.9576,
    NULL,
    FALSE,
    NULL
  ),
  (
    'Khao Takiab Beach',
    'Scenic beach at the foot of Monkey Mountain. Quieter than the main beach.',
    'beach',
    12.5216,
    99.9640,
    NULL,
    FALSE,
    NULL
  ),
  (
    'Hua Hin Beach (main)',
    'The main stretch of Hua Hin beach, 5km of white sand.',
    'beach',
    12.5684,
    99.9636,
    NULL,
    FALSE,
    NULL
  ),
  (
    'Hua Hin Fishing',
    'Premier sport fishing charters in Hua Hin. Book your deep sea adventure today!',
    'sponsored',
    12.5750,
    99.9480,
    '/images/huahin-fishing.jpg',
    TRUE,
    'https://huahin-fishing.com'
  ),
  (
    'Plearn Wan Vintage Village',
    'Nostalgic Thai village recreating 1950s-1960s Hua Hin life. Vintage shops and Thai snacks.',
    'attraction',
    12.5798,
    99.9503,
    NULL,
    FALSE,
    NULL
  ),
  (
    'Chat Chai Market',
    'Local fresh market, beloved by residents. Best for early morning Thai breakfast.',
    'market',
    12.5720,
    99.9590,
    NULL,
    FALSE,
    NULL
  );
