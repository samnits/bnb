-- Run this in your Supabase SQL Editor to create the required tables
-- If tables already exist, drop them first (uncomment below):
-- DROP TABLE IF EXISTS items CASCADE;
-- DROP TABLE IF EXISTS areas CASCADE;
-- DROP TABLE IF EXISTS budget CASCADE;

-- Areas table (rooms/sections of your Airbnb)
CREATE TABLE areas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT DEFAULT '🏠',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Items table (things to buy for each area)
CREATE TABLE items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  area_id UUID REFERENCES areas(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  unit_price NUMERIC(10,2) DEFAULT 0,
  shopping_link TEXT,
  image_url TEXT,
  notes TEXT,
  priority TEXT DEFAULT 'must-have' CHECK (priority IN ('must-have', 'nice-to-have')),
  status TEXT DEFAULT 'to-buy' CHECK (status IN ('to-buy', 'ordered', 'delivered', 'set-up')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Budget table (overall budget settings)
CREATE TABLE budget (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  total_budget NUMERIC(12,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- IMPORTANT: Allow public access (personal app, no auth)
-- ============================================
ALTER TABLE areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on areas" ON areas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on items" ON items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on budget" ON budget FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- Seed data: default budget + common areas
-- ============================================
INSERT INTO budget (total_budget) VALUES (100000);

INSERT INTO areas (name, icon) VALUES
  ('Living Room', '🛋️'),
  ('Bedroom 1', '🛏️'),
  ('Bedroom 2', '🛏️'),
  ('Kitchen', '🍳'),
  ('Bathroom', '🛁'),
  ('Outdoor / Balcony', '🌳'),
  ('Safety & Compliance', '🔒'),
  ('Welcome Kit', '🎁'),
  ('Cleaning Supplies', '🧹'),
  ('Lighting & Decor', '💡');
