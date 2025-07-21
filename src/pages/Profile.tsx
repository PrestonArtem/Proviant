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
}

const ProfilePage = () => {
  const { session, isLoading: isSessionLoading } = useSession(); // Получаем состояние загрузки сессии
  const [profile, setProfile] = useState<Profile | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(true); // Это состояние для загрузки данных профиля

  useEffect(() => {
    if (!isSessionLoading && session?.user) { // Загружаем профиль только после завершения загрузки сессии и при наличии пользователя
      setLoading(true);
      const fetchProfile = async () => {
        const { data, error } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', session.user.id)
          .single();

        if (error) {
          console.error('Error fetching profile:', error);
          toast.error('Ошибка при загрузке профиля.');
        } else if (data) {
          setProfile(data);
          setFirstName(data.first_name || '');
          setLastName(data.last_name || '');
        }
        setLoading(false);
      };
      fetchProfile();
    } else if (!isSessionLoading && !session?.user) {
      setLoading(false); // Если сессии нет после загрузки, прекращаем загрузку данных профиля
    }
  }, [session, isSessionLoading]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;

    setLoading(true);
    const { error } = await supabase
      .from('profiles')
      .update({ first_name: firstName, last_name: lastName })
      .eq('id', session.user.id);

    if (error) {
      console.error('Error updating profile:', error);
      toast.error('Ошибка при обновлении профиля.');
    } else {
      toast.success('Профиль успешно обновлен!');
    }
    setLoading(false);
  };

  if (isSessionLoading) { // Обрабатываем загрузку сессии в первую очередь
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">Загрузка...</div>;
  }

  if (!session) {
    return null; // SessionProvider будет перенаправлять на страницу входа
  }

  if (loading) { // Это состояние загрузки для данных профиля
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">Загрузка профиля...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white">Ваш профиль</h2>
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={session.user.email} disabled className="bg-gray-100 dark:bg-gray-700" />
          </div>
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