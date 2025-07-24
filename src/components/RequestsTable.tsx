import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Trash2, Copy } from 'lucide-react'; // Импортируем иконку Copy
import { format } from 'date-fns'; // Импортируем format для форматирования даты
import { ru } from 'date-fns/locale'; // Импортируем русскую локаль для даты
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Request {
  id: string;
  created_at: string;
  item_name: string;
  quantity: number;
  unit: string;
  status: string;
  request_date: string;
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
        .select('*')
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
    setLoading(true);
    const { error } = await supabase
      .from('requests')
      .delete()
      .eq('id', requestId)
      .eq('user_id', session?.user?.id); // Дополнительная проверка, чтобы пользователь мог удалить только свои заявки

    if (error) {
      console.error('Ошибка при удалении заявки:', error);
      toast.error('Ошибка при удалении заявки: ' + error.message);
    } else {
      toast.success('Заявка успешно удалена!');
      // Обновляем список заявок, фильтруя удаленную
      setRequests(prevRequests => prevRequests.filter(req => req.id !== requestId));
    }
    setLoading(false);
  };

  const handleCopyRequest = async (request: Request) => {
    const formattedDate = format(new Date(request.request_date), 'dd.MM.yyyy', { locale: ru });
    const textToCopy = `Заявка на ${formattedDate}:\n${request.item_name} - ${request.quantity} ${request.unit}`;
    
    try {
      await navigator.clipboard.writeText(textToCopy);
      toast.success('Заявка скопирована в буфер обмена!');
    } catch (err) {
      console.error('Ошибка при копировании заявки:', err);
      toast.error('Не удалось скопировать заявку. Пожалуйста, попробуйте еще раз.');
    }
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
            <TableRow>
              <TableHead className="text-gray-900 dark:text-white">Дата</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Товар</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Статус</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Действия</TableHead>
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
                <TableCell className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 w-8 p-0" 
                    onClick={() => handleCopyRequest(request)}
                    title="Копировать заявку"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm" className="h-8 w-8 p-0">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Вы уверены?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Это действие нельзя отменить. Вы действительно хотите удалить заявку на "{request.item_name}"?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Отмена</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDeleteRequest(request.id)}>Удалить</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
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