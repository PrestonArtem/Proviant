import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession, isAdmin } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Ban, CheckCircle2 } from 'lucide-react';
import { formatDistanceToNowStrict, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import LoadingSpinner from '@/components/LoadingSpinner'; // Импортируем LoadingSpinner

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  // avatar_url: string | null; // Удален, так как его нет в БД
  is_blocked: boolean;
  last_online_at: string | null;
  email: string;
}

// Определяем желаемый порядок ролей
const ROLE_ORDER = ['Шеф повар', 'Су-шеф', 'Старший повар', 'Повар', 'Стажер'];

const Participants: React.FC = () => {
  const { profile: currentUserProfile } = useSession();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, role, is_blocked, last_online_at'); // Удален avatar_url

    if (profilesError) {
      console.error('Ошибка при загрузке профилей:', profilesError);
      toast.error('Ошибка при загрузке списка участников: ' + profilesError.message);
      setUsers([]);
      setLoading(false);
      return;
    }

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
    if (!isAdmin(currentUserProfile?.role)) {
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
    if (!isAdmin(currentUserProfile?.role)) {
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
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
        <LoadingSpinner />
      </div>
    );
  }

  // Группируем пользователей по ролям
  const groupedUsers = users.reduce((acc, user) => {
    const role = user.role || 'Без роли'; // Если роль не указана
    if (!acc[role]) {
      acc[role] = [];
    }
    acc[role].push(user);
    return acc;
  }, {} as Record<string, UserProfile[]>);

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4 pt-20">
      <div className="w-full max-w-6xl mx-auto p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-6">Участники</h2>

        {users.length === 0 ? (
          <p className="text-center text-gray-600 dark:text-gray-400">Нет зарегистрированных участников.</p>
        ) : (
          <div className="space-y-8">
            {ROLE_ORDER.map(role => {
              const usersInRole = groupedUsers[role];
              if (!usersInRole || usersInRole.length === 0) {
                return null; // Не отображаем секцию, если нет пользователей с этой ролью
              }
              return (
                <div key={role} className="border rounded-lg shadow-sm p-4 bg-gray-50 dark:bg-gray-700">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">{role}</h3>
                  {/* Удален overflow-x-auto, чтобы таблица адаптировалась */}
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
                      {usersInRole.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell className="text-gray-800 dark:text-gray-200 font-medium whitespace-normal break-words">
                            {user.first_name || 'N/A'} {user.last_name || ''}
                          </TableCell>
                          <TableCell className="text-gray-800 dark:text-gray-200 whitespace-normal break-words">{user.email}</TableCell>
                          <TableCell>
                            {isAdmin(currentUserProfile?.role) ? (
                              <Select value={user.role} onValueChange={(value) => handleRoleChange(user.id, value)}>
                                <SelectTrigger className="w-full"> {/* Изменено w-[180px] на w-full */}
                                  <SelectValue placeholder="Выберите роль" />
                                </SelectTrigger>
                                <SelectContent>
                                  {ROLE_ORDER.map(r => ( // Используем ROLE_ORDER для Select
                                    <SelectItem key={r} value={r}>{r}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <span className="text-gray-800 dark:text-gray-200 whitespace-normal break-words">{user.role}</span>
                            )}
                          </TableCell>
                          <TableCell className="whitespace-normal break-words">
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
                          <TableCell className="text-gray-800 dark:text-gray-200 whitespace-normal break-words">
                            {user.last_online_at ? formatDistanceToNowStrict(parseISO(user.last_online_at), { addSuffix: true, locale: ru }) : 'Неизвестно'}
                          </TableCell>
                          {isAdmin(currentUserProfile?.role) && (
                            <TableCell>
                              <Button
                                variant={user.is_blocked ? 'secondary' : 'destructive'}
                                size="sm"
                                onClick={() => handleBlockToggle(user.id, user.is_blocked)}
                                disabled={user.id === currentUserProfile?.id}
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
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Participants;