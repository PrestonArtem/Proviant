import React, { useState, useEffect } from 'react';
import { useSession } from '@/components/SessionProvider';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label'; // Исправлено: => на from
import { toast } from 'sonner';
import { MadeWithDyad } from '@/components/made-with-dyad';
import { useTheme } from 'next-themes';
import { Switch } from '@/components/ui/switch';
import LoadingSpinner from '@/components/LoadingSpinner';

interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  is_blocked: boolean;
  last_online_at: string | null;
}

const ProfilePage = () => {
  const { session, profile: sessionProfile } = useSession();
  const { theme, setTheme } = useTheme();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (sessionProfile) {
      setFirstName(sessionProfile.first_name || '');
      setLastName(sessionProfile.last_name || '');
      setLoading(false);
    } else if (!session) {
      setLoading(false);
    }
  }, [sessionProfile, session]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;

    setLoading(true);

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ first_name: firstName, last_name: lastName })
      .eq('id', session.user.id);

    if (updateError) {
      console.error('Error updating profile:', updateError);
      toast.error('Ошибка при обновлении профиля: ' + updateError.message);
    } else {
      toast.success('Профиль успешно обновлен!');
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
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white">Ваш профиль</h2>
        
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