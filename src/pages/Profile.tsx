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
  const { session } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      if (session?.user) {
        setLoading(true);
        const { data, error } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', session.user.id)
          .single();

        if (error) {
          console.error('Error fetching profile:', error);
          toast.error('Ошибка при загрузке профиля.');
        } else if (data) {
          // Исправление: добавляем id из session.user.id, так как он не выбирается из базы данных
          setProfile({ ...data, id: session.user.id });
          setFirstName(data.first_name || '');
          setLastName(data.last_name || '');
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

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">Загрузка профиля...</div>;
  }

  if (!session) {
    return null; // SessionProvider will redirect to login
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