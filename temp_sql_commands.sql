-- 1. Создание бакета 'avatars' для хранения пользовательских аватаров.
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 2. Политика: Разрешить всем пользователям читать файлы из бакета 'avatars'.
CREATE POLICY "Allow public read access" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

-- 3. Политика: Разрешить авторизованным пользователям загружать файлы в бакет 'avatars' в свою папку.
CREATE POLICY "Allow authenticated uploads" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid() = owner);

-- 4. Политика: Разрешить авторизованным пользователям обновлять свои файлы в бакете 'avatars'.
CREATE POLICY "Allow authenticated updates" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid() = owner);

-- 5. Политика: Разрешить авторизованным пользователям удалять свои файлы из бакета 'avatars'.
CREATE POLICY "Allow authenticated deletes" ON storage.objects FOR DELETE USING (bucket_id = 'avatars' AND auth.uid() = owner);