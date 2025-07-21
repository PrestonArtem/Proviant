import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';

interface Request {
  id: string;
  quantity: number;
  request_date: string;
  master_items: { // Изменено для получения данных из связанной таблицы
    item_name: string;
    unit: string;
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
        .select(`
          id,
          quantity,
          request_date,
          master_items (item_name, unit)
        `) // Выбираем данные из master_items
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
            <TableRow className="hover:bg-transparent"> {/* Убираем эффект hover для заголовка */}
              <TableHead className="text-gray-900 dark:text-white">Наименование товара</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((request) => (
              <TableRow key={request.id} className="hover:bg-transparent border-b-0"> {/* Убираем полосы и эффект hover */}
                <TableCell className="text-gray-800 dark:text-gray-200 py-2">{request.master_items?.item_name || 'N/A'}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200 py-2">{request.quantity}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200 py-2">{request.master_items?.unit || 'N/A'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default RequestsTable;