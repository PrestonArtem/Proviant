import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession, isAdmin } from '@/components/SessionProvider'; // Импортируем isAdmin
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Ban, CheckCircle2 } from 'lucide-react';
import { formatDistanceToNowStrict, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
// Тип User больше не нужен напрямую, так как мы получаем данные через Edge Function

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  avatar_url: string | null;
  is_blocked: boolean;
  last_online_at: string | null;
  email: string; // Добавляем email для отображения
}

// Обновленный список ролей
const ROLES = ['Стажер', 'Повар', 'Старший повар', 'Су-шеф', 'Шеф повар'];

const Participants: React.FC = () => {
  const { profile: currentUserProfile } = useSession();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, role, avatar_url, is_blocked, last_online_at');

    if (profilesError) {
      console.error('Ошибка при загрузке профилей:', profilesError);
      toast.error('Ошибка при загрузке списка участников: ' + profilesError.message);
      setUsers([]);
      setLoading(false);
      return;
    }

    // Вызываем Edge Function для получения email пользователей
    const { data: authUsersResponse, error: authUsersError } = await supabase.functions.invoke('list-users-with-emails');

    let authUsers: { id: string; email: string }[] = [];
    if (authUsersError) {
      console.error('Ошибка при загрузке пользователей аутентификации через Edge Function:', authUsersError);
      toast.error('Ошибка при загрузке данных пользователей: ' + authUsersError.message);
    } else if (authUsersResponse) {
      authUsers = authUsersResponse as { id: string; email: string }[];
    }

    const usersWithEmail = profilesData.map(profile => {
      const authUser = authUsers.find(u => u.id === profile.id);
      return {
        ...profile,
        email: authUser?.email || 'N/A',
      };
    });

    setUsers(usersWithEmail);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (!isAdmin(currentUserProfile?.role)) { // Используем isAdmin
      toast.error('У вас нет прав для изменения ролей.');
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (error) {
      console.error('Ошибка при обновлении роли:', error);
      toast.error('Ошибка при обновлении роли: ' + error.message);
    } else {
      toast.success('Роль успешно обновлена!');
      fetchUsers();
    }
  };

  const handleBlockToggle = async (userId: string, currentStatus: boolean) => {
    if (!isAdmin(currentUserProfile?.role)) { // Используем isAdmin
      toast.error('У вас нет прав для блокировки пользователей.');
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ is_blocked: !currentStatus })
      .eq('id', userId);

    if (error) {
      console.error('Ошибка при изменении статуса блокировки:', error);
      toast.error('Ошибка при изменении статуса блокировки: ' + error.message);
    } else {
      toast.success(`Пользователь ${!currentStatus ? 'заблокирован' : 'разблокирован'}!`);
      fetchUsers();
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">Загрузка участников...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4 pt-20">
      <div className="w-full max-w-6xl mx-auto p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-6">Участники</h2>

        {users.length === 0 ? (
          <p className="text-center text-gray-600 dark:text-gray-400">Нет зарегистрированных участников.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-full">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-gray-900 dark:text-white">Имя</TableHead>
                  <TableHead className="text-gray-900 dark:text-white">Email</TableHead>
                  <TableHead className="text-gray-900 dark:text-white">Роль</TableHead>
                  <TableHead className="text-gray-900 dark:text-white">Статус</TableHead>
                  <TableHead className="text-gray-900 dark:text-white">Последний онлайн</TableHead>
                  {isAdmin(currentUserProfile?.role) && (
                    <TableHead className="text-gray-900 dark:text-white">Действия</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="text-gray-800 dark:text-gray-200 font-medium">
                      {user.first_name || 'N/A'} {user.last_name || ''}
                    </TableCell>
                    <TableCell className="text-gray-800 dark:text-gray-200">{user.email}</TableCell>
                    <TableCell>
                      {isAdmin(currentUserProfile?.role) ? (
                        <Select value={user.role} onValueChange={(value) => handleRoleChange(user.id, value)}>
                          <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Выберите роль" />
                          </SelectTrigger>
                          <SelectContent>
                            {ROLES.map(role => (
                              <SelectItem key={role} value={role}>{role}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="text-gray-800 dark:text-gray-200">{user.role}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {user.is_blocked ? (
                        <span className="text-red-500 flex items-center">
                          <Ban className="h-4 w-4 mr-1" /> Заблокирован
                        </span>
                      ) : (
                        <span className="text-green-500 flex items-center">
                          <CheckCircle2 className="h-4 w-4 mr-1" /> Активен
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-gray-800 dark:text-gray-200">
                      {user.last_online_at ? formatDistanceToNowStrict(parseISO(user.last_online_at), { addSuffix: true, locale: ru }) : 'Неизвестно'}
                    </TableCell>
                    {isAdmin(currentUserProfile?.role) && (
                      <TableCell>
                        <Button
                          variant={user.is_blocked ? 'secondary' : 'destructive'}
                          size="sm"
                          onClick={() => handleBlockToggle(user.id, user.is_blocked)}
                          disabled={user.id === currentUserProfile?.id} // Нельзя заблокировать самого себя
                        >
                          {user.is_blocked ? 'Разблокировать' : 'Заблокировать'}
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Participants;