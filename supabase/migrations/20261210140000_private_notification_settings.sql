-- Move the WhatsApp alert API key out of the publicly readable restaurant
-- settings row into a private row, and restrict public settings reads to
-- the two public keys only.
INSERT INTO settings (key, value)
SELECT 'private_notifications',
       jsonb_build_object('whatsapp_notify_apikey', COALESCE(value->>'whatsapp_notify_apikey', ''))
FROM settings WHERE key = 'restaurant'
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

UPDATE settings SET value = value - 'whatsapp_notify_apikey' WHERE key = 'restaurant';

DROP POLICY IF EXISTS "Public read settings" ON settings;
CREATE POLICY "Public read settings" ON settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('restaurant', 'delivery'));
