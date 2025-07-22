import React, { useState, useEffect } from 'react';
import { useSession } from '@/components/SessionProvider';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { MadeWithDyad } from '@/components/made-with-dyad';

interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null; // Добавляем avatar_url в интерфейс
}

const ProfilePage = () => {
  const { session } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null); // Состояние для отображаемого URL аватара
  const [avatarFile, setAvatarFile] = useState<File | null>(null); // Состояние для выбранного файла аватара
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      if (session?.user) {
        setLoading(true);
        const { data, error } = await supabase
          .from('profiles')
          .select('first_name, last_name, avatar_url') // Выбираем avatar_url
          .eq('id', session.user.id)
          .single();

        if (error) {
          console.error('Error fetching profile:', error);
          toast.error('Ошибка при загрузке профиля.');
        } else if (data) {
          setProfile({ ...data, id: session.user.id });
          setFirstName(data.first_name || '');
          setLastName(data.last_name || '');
          if (data.avatar_url) {
            // Получаем публичный URL для аватара
            const { data: publicUrlData } = supabase.storage
              .from('avatars') // Имя вашего бакета для аватаров
              .getPublicUrl(data.avatar_url);
            setAvatarUrl(publicUrlData.publicUrl);
          } else {
            setAvatarUrl(null);
          }
        }
        setLoading(false);
      }
    };

    fetchProfile();
  }, [session]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;

    setLoading(true);

    let newAvatarPath: string | null = profile?.avatar_url || null;

    if (avatarFile) {
      const fileExt = avatarFile.name.split('.').pop();
      // Генерируем уникальное имя файла, чтобы избежать конфликтов
      const fileName = `${session.user.id}-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`; // Путь внутри бакета

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, avatarFile, {
          cacheControl: '3600',
          upsert: true, // Перезаписываем, если файл с таким именем уже существует
        });

      if (uploadError) {
        console.error('Error uploading avatar:', uploadError);
        toast.error('Ошибка при загрузке аватара: ' + uploadError.message);
        setLoading(false);
        return;
      }
      newAvatarPath = filePath; // Сохраняем путь к файлу в базе данных
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ first_name: firstName, last_name: lastName, avatar_url: newAvatarPath })
      .eq('id', session.user.id);

    if (updateError) {
      console.error('Error updating profile:', updateError);
      toast.error('Ошибка при обновлении профиля: ' + updateError.message);
    } else {
      toast.success('Профиль успешно обновлен!');
      // Обновляем отображаемый URL аватара после успешной загрузки/обновления
      if (newAvatarPath) {
        const { data: publicUrlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(newAvatarPath);
        setAvatarUrl(publicUrlData.publicUrl);
      } else {
        setAvatarUrl(null);
      }
      setAvatarFile(null); // Очищаем выбранный файл после загрузки
    }
    setLoading(false);
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">Загрузка профиля...</div>;
  }

  if (!session) {
    return null; // SessionProvider перенаправит на страницу входа
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white">Ваш профиль</h2>
        
        <div className="flex flex-col items-center space-y-4">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Аватар" className="w-24 h-24 rounded-full object-cover border-2 border-gray-300 dark:border-gray-600" />
          ) : (
            <div className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400 text-4xl font-bold">
              {firstName ? firstName[0].toUpperCase() : ''}{lastName ? lastName[0].toUpperCase() : ''}
            </div>
          )}
          <Label htmlFor="avatar" className="cursor-pointer text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
            Изменить аватар
          </Label>
          <Input
            id="avatar"
            type="file"
            accept="image/*"
            onChange={(e) => setAvatarFile(e.target.files ? e.target.files[0] : null)}
            className="hidden" // Скрываем стандартный инпут, используем Label как триггер
          />
        </div>

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <Label htmlFor="firstName">Имя</Label>
            <Input
              id="firstName"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Введите ваше имя"
            />
          </div>
          <div>
            <Label htmlFor="lastName">Фамилия</Label>
            <Input
              id="lastName"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Введите вашу фамилию"
            />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={session.user.email} disabled className="bg-gray-100 dark:bg-gray-700" />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Сохранение...' : 'Сохранить изменения'}
          </Button>
        </form>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default ProfilePage;