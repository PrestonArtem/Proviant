import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';

interface Request {
  id: string;
  created_at: string;
  master_item_id: string; // Теперь это ID
  item_name: string; // Будет получено через join
  quantity: number;
  unit: string; // Будет получено через join
  status: string;
  request_date: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
  } | null;
}

interface RequestsTableProps {
  selectedDate: Date;
  refreshTrigger: number;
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
        .select(`
          id,
          created_at,
          quantity,
          status,
          request_date,
          master_items (item_name, unit),
          profiles (first_name, last_name)
        `)
        .eq('user_id', session.user.id)
        .eq('request_date', formattedDate)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Ошибка при загрузке заявок:', error);
        toast.error('Ошибка при загрузке заявок: ' + error.message);
        setRequests([]);
      } else {
        // Маппинг данных для удобства
        const formattedRequests = data.map(req => ({
          ...req,
          item_name: req.master_items?.item_name || 'Неизвестно',
          unit: req.master_items?.unit || 'Неизвестно',
        })) as Request[];
        setRequests(formattedRequests);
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
              <TableHead className="text-gray-900 dark:text-white">Пользователь</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((request) => (
              <TableRow key={request.id}>
                <TableCell className="text-gray-800 dark:text-gray-200">{new Date(request.request_date).toLocaleDateString()}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.item_name}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.quantity}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.unit}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.status}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200 opacity-60">
                  {request.profiles ? `${request.profiles.first_name || ''} ${request.profiles.last_name || ''}`.trim() : 'Неизвестно'}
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