ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock integer NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD CONSTRAINT products_stock_nonneg CHECK (stock >= 0);