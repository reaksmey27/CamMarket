-- Create a default customer profile whenever a new Supabase Auth user is added.
-- Only the user's name is copied from metadata; the role always uses the
-- profiles table's customer default.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name'), '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Also create profiles for users who already registered before this trigger.
INSERT INTO public.profiles (id, full_name)
SELECT
  users.id,
  NULLIF(BTRIM(users.raw_user_meta_data ->> 'full_name'), '')
FROM auth.users AS users
ON CONFLICT (id) DO NOTHING;
