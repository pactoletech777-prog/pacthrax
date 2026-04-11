
-- Create driver status enum
CREATE TYPE public.driver_status AS ENUM ('available', 'busy', 'offline');

-- Create drivers table
CREATE TABLE public.drivers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id UUID NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  zone TEXT NOT NULL DEFAULT '',
  vehicle_type TEXT NOT NULL DEFAULT 'moto',
  status driver_status NOT NULL DEFAULT 'available',
  total_deliveries INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add delivery fields to orders
ALTER TABLE public.orders
  ADD COLUMN driver_id UUID REFERENCES public.drivers(id),
  ADD COLUMN delivery_fee INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN delivery_address TEXT DEFAULT '',
  ADD COLUMN delivery_notes TEXT DEFAULT '',
  ADD COLUMN delivered_at TIMESTAMP WITH TIME ZONE;

-- Enable RLS on drivers
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;

-- Sellers can manage their own drivers
CREATE POLICY "Sellers can view their own drivers"
  ON public.drivers FOR SELECT
  USING (auth.uid() = seller_id);

CREATE POLICY "Sellers can insert their own drivers"
  ON public.drivers FOR INSERT
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can update their own drivers"
  ON public.drivers FOR UPDATE
  USING (auth.uid() = seller_id);

CREATE POLICY "Sellers can delete their own drivers"
  ON public.drivers FOR DELETE
  USING (auth.uid() = seller_id);

-- Admins can view all drivers
CREATE POLICY "Admins can view all drivers"
  ON public.drivers FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Update timestamp trigger
CREATE TRIGGER update_drivers_updated_at
  BEFORE UPDATE ON public.drivers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for drivers
ALTER PUBLICATION supabase_realtime ADD TABLE public.drivers;
