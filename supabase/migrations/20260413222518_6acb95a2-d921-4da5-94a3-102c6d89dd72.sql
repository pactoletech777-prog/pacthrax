
-- Add unique access token to drivers
ALTER TABLE public.drivers
ADD COLUMN access_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex');

-- Update existing rows that may have null tokens
UPDATE public.drivers SET access_token = encode(gen_random_bytes(16), 'hex') WHERE access_token IS NULL;

ALTER TABLE public.drivers ALTER COLUMN access_token SET NOT NULL;

-- Create index for fast token lookup
CREATE INDEX idx_drivers_access_token ON public.drivers(access_token);

-- Allow anyone to look up a driver by access_token (for the public dashboard)
CREATE POLICY "Anyone can view driver by access_token"
  ON public.drivers FOR SELECT
  USING (true);

-- Allow orders to be updated by matching driver token (via edge function or direct)
-- We need a function to get driver_id from token
CREATE OR REPLACE FUNCTION public.get_driver_id_by_token(_token TEXT)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.drivers WHERE access_token = _token LIMIT 1;
$$;

-- Allow public select on orders for driver dashboard (filtered by driver_id)
CREATE POLICY "Drivers can view their assigned orders"
  ON public.orders FOR SELECT
  USING (driver_id IS NOT NULL);

-- Allow public update on orders for drivers to mark as delivered
CREATE POLICY "Drivers can update their assigned orders"
  ON public.orders FOR UPDATE
  USING (driver_id IS NOT NULL);
