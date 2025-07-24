import React, { useState, useEffect } from 'react';
import { useSession } from '@/components/SessionProvider';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { MadeWithDyad } from '@/components/made-with-dyad';
import { useTheme } from 'next-themes'; // Импортируем useTheme
import { Switch } from '@/components/ui/switch'; // Импортируем Switch
import LoadingSpinner from '@/components/LoadingSpinner'; // Импортируем LoadingSpinner

interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  avatar_url: string | null;
  is_blocked: boolean; // Добавляем is_blocked
  last_online_at: string | null; // Добавляем last_online_at
}

const ProfilePage = () => {
  const { session, profile: sessionProfile } = useSession(); // Получаем профиль из контекста
  const { theme, setTheme } = useTheme(); // Получаем текущую тему и функцию для ее изменения
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionProfile) {
      setFirstName(sessionProfile.first_name || '');
      setLastName(sessionProfile.last_name || '');
      if (sessionProfile.avatar_url) {
        const { data: publicUrlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(sessionProfile.avatar_url);
        setAvatarUrl(publicUrlData.publicUrl);
      } else {
        setAvatarUrl(null);
      }
      setLoading(false);
    } else if (!session) {
      setLoading(false); // Если нет сессии, то и профиля нет, завершаем загрузку
    }
  }, [sessionProfile, session]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;

    setLoading(true);

    let newAvatarPath: string | null = sessionProfile?.avatar_url || null;

    if (avatarFile) {
      const fileExt = avatarFile.name.split('.').pop();
      const fileName = `${session.user.id}-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, avatarFile, {
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadError) {
        console.error('Error uploading avatar:', uploadError);
        toast.error('Ошибка при загрузке аватара: ' + uploadError.message);
        setLoading(false);
        return;
      }
      newAvatarPath = filePath;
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
      // Обновляем URL аватара после успешного обновления
      if (newAvatarPath) {
        const { data: publicUrlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(newAvatarPath);
        setAvatarUrl(publicUrlData.publicUrl);
      } else {
        setAvatarUrl(null);
      }
      setAvatarFile(null); // Сбрасываем выбранный файл аватара
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
        <LoadingSpinner />
      </div>
    );
  }

  if (!session || !sessionProfile) {
    return null; // SessionProvider will handle redirection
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
            className="hidden"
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
          <div>
            <Label htmlFor="role">Роль</Label>
            <Input id="role" type="text" value={sessionProfile.role} disabled className="bg-gray-100 dark:bg-gray-700 font-bold" />
          </div>

          {/* Переключатель темной/светлой темы */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
            <Label htmlFor="theme-toggle">Темная тема</Label>
            <Switch
              id="theme-toggle"
              checked={theme === 'dark'}
              onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
            />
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