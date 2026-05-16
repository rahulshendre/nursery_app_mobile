-- Run this once in Supabase SQL Editor (project: nursery_app)
-- Purpose:
-- 1) Ensure ram auth account exists
-- 2) Ensure matching profiles row exists with caretaker role
-- 3) Allow normal Supabase login without fallback path

DO $$
DECLARE
  existing_user_id uuid;
  now_ts timestamptz := now();
BEGIN
  SELECT id INTO existing_user_id
  FROM auth.users
  WHERE email = 'ram.caretaker@greengrow.app'
  LIMIT 1;

  IF existing_user_id IS NULL THEN
    existing_user_id := gen_random_uuid();

    INSERT INTO auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
    ) VALUES (
      existing_user_id,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'ram.caretaker@greengrow.app',
      crypt('123456', gen_salt('bf')),
      now_ts,
      '{"provider":"email","providers":["email"]}',
      '{"username":"ram","first_name":"Ram","last_name":"Caretaker"}',
      now_ts,
      now_ts
    );
  END IF;

  INSERT INTO auth.identities (
    id,
    user_id,
    identity_data,
    provider,
    provider_id,
    created_at,
    updated_at
  )
  SELECT
    gen_random_uuid(),
    existing_user_id,
    jsonb_build_object('sub', existing_user_id::text, 'email', 'ram.caretaker@greengrow.app'),
    'email',
    existing_user_id::text,
    now_ts,
    now_ts
  WHERE NOT EXISTS (
    SELECT 1
    FROM auth.identities i
    WHERE i.user_id = existing_user_id
      AND i.provider = 'email'
  );

  -- profiles schema in this project may vary; use only known columns
  INSERT INTO public.profiles (id, username, first_name, last_name, role, created_at)
  VALUES (existing_user_id, 'ram', 'Ram', 'Caretaker', 'caretaker', now_ts)
  ON CONFLICT (id) DO UPDATE
  SET username = excluded.username,
      first_name = excluded.first_name,
      last_name = excluded.last_name,
      role = excluded.role;
END $$;
