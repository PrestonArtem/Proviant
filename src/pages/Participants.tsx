import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession, isAdmin } from '@/components/SessionProvider';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input'; // Импортируем Input
import { toast } from 'sonner';
import { Ban, CheckCircle2, Mail, User, Clock, Search } from 'lucide-react'; // Импортируем Search
import { formatDistanceToNowStrict, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  is_blocked: boolean;
  last_online_at: string | null;
  email: string;
}

const ROLE_ORDER = ['Шеф повар', 'Су-шеф', 'Старший повар', 'Повар', 'Стажер'];

const Participants: React.FC = () => {
  const { profile: currentUserProfile } = useSession();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(''); // Новое состояние для поискового запроса

  const fetchUsers = async () => {
    setLoading(true);
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, role, is_blocked, last_online_at');

    if (profilesError) {
      console.error('Ошибка при загрузке профилей из таблицы profiles:', profilesError);
      toast.error('Ошибка при загрузке списка участников: ' + profilesError.message);
      setUsers([]);
      setLoading(false);
      return;
    }
    console.log('Profiles data from DB:', profilesData);

    console.log('Invoking list-users-with-emails Edge Function...');
    const { data: authUsersResponse, error: authUsersError } = await supabase.functions.invoke('list-users-with-emails');

    let authUsers: { id: string; email: string }[] = [];
    if (authUsersError) {
      console.error('Ошибка при загрузке пользователей аутентификации через Edge Function:', authUsersError);
      toast.error('Ошибка при загрузке данных пользователей: ' + authUsersError.message);
    } else if (authUsersResponse) {
      console.log('Auth users data from Edge Function:', authUsersResponse);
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

  // Фильтрация пользователей по поисковому запросу
  const filteredUsers = useMemo(() => {
    if (!searchTerm) {
      return users;
    }
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return users.filter(user =>
      (user.first_name && user.first_name.toLowerCase().includes(lowerCaseSearchTerm)) ||
      (user.last_name && user.last_name.toLowerCase().includes(lowerCaseSearchTerm)) ||
      (user.email && user.email.toLowerCase().includes(lowerCaseSearchTerm))
    );
  }, [users, searchTerm]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
        <LoadingSpinner />
      </div>
    );
  }

  const groupedUsers = filteredUsers.reduce((acc, user) => {
    const role = user.role || 'Без роли';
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

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 dark:text-gray-400" />
          <Input
            type="text"
            placeholder="Поиск по имени, фамилии или email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {filteredUsers.length === 0 && searchTerm !== '' ? (
          <p className="text-center text-gray-600 dark:text-gray-400">По запросу "{searchTerm}" участников не найдено.</p>
        ) : users.length === 0 ? (
          <p className="text-center text-gray-600 dark:text-gray-400">Нет зарегистрированных участников.</p>
        ) : (
          <div className="space-y-8">
            {ROLE_ORDER.map(role => {
              const usersInRole = groupedUsers[role];
              if (!usersInRole || usersInRole.length === 0) {
                return null;
              }
              return (
                <div key={role} className="border rounded-lg shadow-sm p-4 bg-gray-50 dark:bg-gray-700">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">{role}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {usersInRole.map((user) => (
                      <Card key={user.id} className="bg-white dark:bg-gray-800 shadow-sm">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                            <User className="h-5 w-5 mr-2 text-blue-600 dark:text-blue-400" />
                            {user.first_name || 'N/A'} {user.last_name || ''}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                          <div className="flex items-center text-gray-700 dark:text-gray-300">
                            <Mail className="h-4 w-4 mr-2 text-gray-500 dark:text-gray-400" />
                            <span className="break-all">{user.email}</span> {/* Добавлен break-all */}
                          </div>
                          <div className="flex items-center text-gray-700 dark:text-gray-300">
                            <span className="font-medium mr-2">Роль:</span>
                            {isAdmin(currentUserProfile?.role) ? (
                              <Select value={user.role} onValueChange={(value) => handleRoleChange(user.id, value)}>
                                <SelectTrigger className="flex-1 min-w-[120px]"> {/* Добавлен min-w */}
                                  <SelectValue placeholder="Выберите роль" />
                                </SelectTrigger>
                                <SelectContent>
                                  {ROLE_ORDER.map(r => (
                                    <SelectItem key={r} value={r}>{r}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <span>{user.role}</span>
                            )}
                          </div>
                          <div className="flex items-center text-gray-700 dark:text-gray-300">
                            <span className="font-medium mr-2">Статус:</span>
                            {user.is_blocked ? (
                              <span className="text-red-500 flex items-center">
                                <Ban className="h-4 w-4 mr-1" /> Заблокирован
                              </span>
                            ) : (
                              <span className="text-green-500 flex items-center">
                                <CheckCircle2 className="h-4 w-4 mr-1" /> Активен
                              </span>
                            )}
                          </div>
                          <div className="flex items-center text-gray-700 dark:text-gray-300">
                            <Clock className="h-4 w-4 mr-2 text-gray-500 dark:text-gray-400" />
                            <span>
                              {user.last_online_at ? formatDistanceToNowStrict(parseISO(user.last_online_at), { addSuffix: true, locale: ru }) : 'Неизвестно'}
                            </span>
                          </div>
                          {isAdmin(currentUserProfile?.role) && (
                            <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                              <Button
                                variant={user.is_blocked ? 'secondary' : 'destructive'}
                                size="sm"
                                onClick={() => handleBlockToggle(user.id, user.is_blocked)}
                                disabled={user.id === currentUserProfile?.id}
                                className="w-full"
                              >
                                {user.is_blocked ? 'Разблокировать' : 'Заблокировать'}
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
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