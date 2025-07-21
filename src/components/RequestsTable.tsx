import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react'; // Импортируем иконку корзины

interface Request {
  id: string;
  quantity: number;
  request_date: string;
  user_id: string; // Добавляем user_id для проверки прав на удаление
  master_items: {
    item_name: string;
    unit: string;
  } | null;
  profiles: { // Добавляем информацию о профиле создателя
    first_name: string | null;
    last_name: string | null;
  } | null;
}

interface RequestsTableProps {
  selectedDate: Date;
  refreshTrigger: number;
}

const RequestsTable: React.FC<RequestsTableProps> = ({ selectedDate, refreshTrigger }) => {
  const { session, profile } = useSession(); // Получаем профиль для проверки роли
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      if (!session?.user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const formattedDate = selectedDate.toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('requests')
        .select(`
          id,
          quantity,
          request_date,
          user_id,
          master_items (item_name, unit),
          profiles (first_name, last_name)
        `) // Выбираем user_id и профиль
        .eq('user_id', session.user.id)
        .eq('request_date', formattedDate)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Ошибка при загрузке заявок:', error);
        toast.error('Ошибка при загрузке заявок: ' + error.message);
        setRequests([]);
      } else {
        setRequests(data || []);
      }
      setLoading(false);
    };

    fetchRequests();
  }, [session, selectedDate, refreshTrigger]);

  const handleDeleteRequest = async (requestId: string) => {
    if (!window.confirm('Вы уверены, что хотите удалить эту заявку?')) {
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from('requests')
      .delete()
      .eq('id', requestId);

    if (error) {
      console.error('Ошибка при удалении заявки:', error);
      toast.error('Ошибка при удалении заявки: ' + error.message);
    } else {
      toast.success('Заявка успешно удалена!');
      // Обновляем список заявок после удаления
      setRequests(prevRequests => prevRequests.filter(req => req.id !== requestId));
    }
    setLoading(false);
  };

  if (loading) {
    return <div className="text-center text-gray-600 dark:text-gray-400">Загрузка заявок...</div>;
  }

  return (
    <div className="overflow-x-auto">
      {requests.length === 0 ? (
        <p className="text-center text-gray-600 dark:text-gray-400">Нет заявок на выбранную дату.</p>
      ) : (
        <Table className="min-w-full bg-white dark:bg-gray-800 rounded-lg shadow-sm">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-gray-900 dark:text-white">Наименование товара</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
              {profile?.role === 'admin' && ( // Колонка "От кого" только для админов
                <TableHead className="text-gray-900 dark:text-white">От кого</TableHead>
              )}
              <TableHead className="text-gray-900 dark:text-white text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((request) => (
              <TableRow key={request.id} className="hover:bg-transparent border-b-0">
                <TableCell className="text-gray-800 dark:text-gray-200 py-2">{request.master_items?.item_name || 'N/A'}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200 py-2">{request.quantity}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200 py-2">{request.master_items?.unit || 'N/A'}</TableCell>
                {profile?.role === 'admin' && ( // Отображение имени создателя только для админов
                  <TableCell className="text-gray-800 dark:text-gray-200 py-2">
                    {request.profiles ? `${request.profiles.first_name || ''} ${request.profiles.last_name || ''}`.trim() : 'N/A'}
                  </TableCell>
                )}
                <TableCell className="text-right py-2">
                  {(request.user_id === session?.user?.id || profile?.role === 'admin') && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteRequest(request.id)}
                      disabled={loading}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default RequestsTable;