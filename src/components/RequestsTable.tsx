import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';

interface Request {
  id: string;
  created_at: string;
  quantity: number;
  status: string;
  request_date: string;
  master_items: {
    item_name: string;
    unit: string;
  } | null;
  profiles: {
    first_name: string | null;
    last_name: string | null;
  } | null;
}

interface RequestsTableProps {
  selectedDate: Date;
  refreshTrigger: number; // Для принудительного обновления
}

const RequestsTable: React.FC<RequestsTableProps> = ({ selectedDate, refreshTrigger }) => {
  const { session } = useSession();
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
        .select('*, master_items(item_name, unit), profiles(first_name, last_name)') // Запрашиваем связанные данные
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
            <TableRow>
              <TableHead className="text-gray-900 dark:text-white">Дата</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Товар</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Статус</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Кто добавил</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((request) => (
              <TableRow key={request.id}>
                <TableCell className="text-gray-800 dark:text-gray-200">{new Date(request.request_date).toLocaleDateString()}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.master_items?.item_name || 'N/A'}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.quantity}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.master_items?.unit || 'N/A'}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.status}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">
                  {request.profiles ? `${request.profiles.first_name || ''} ${request.profiles.last_name || ''}`.trim() : 'N/A'}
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