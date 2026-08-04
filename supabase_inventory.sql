-- Supabase SQL script to create the 'inventory' table for PCFIX App

CREATE TABLE IF NOT EXISTS public.inventory (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    quantity INTEGER DEFAULT 0 NOT NULL,
    price NUMERIC(10, 2) DEFAULT 0 NOT NULL,
    cost_price NUMERIC(10, 2) DEFAULT 0 NOT NULL,
    category TEXT DEFAULT 'General',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for fast searching
CREATE INDEX IF NOT EXISTS idx_inventory_name ON public.inventory(name);
CREATE INDEX IF NOT EXISTS idx_inventory_category ON public.inventory(category);

-- Enable Row Level Security (RLS)
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;

-- Allow public & authenticated users full access (same security model as daysheet/bookings)
DROP POLICY IF EXISTS "Allow full access to inventory" ON public.inventory;
CREATE POLICY "Allow full access to inventory"
ON public.inventory
FOR ALL
USING (true)
WITH CHECK (true);
