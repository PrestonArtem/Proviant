import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession, isAdmin } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Trash2, Copy } from 'lucide-react';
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
import LoadingSpinner from './LoadingSpinner';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface Request {
  id: string;
  created_at: string;
  item_name: string;
  quantity: number;
  unit: string;
  status: string;
  request_date: string;
  user_id: string;
  section: string; // Добавляем section
  profiles: {
    first_name: string | null;
    last_name: string | null;
  } | null;
}

interface RequestsTableProps {
  selectedDate: Date;
  refreshTrigger: number;
  section: string; // Новый пропс для указания раздела
}

const RequestsTable: React.FC<RequestsTableProps> = ({ selectedDate, refreshTrigger, section }) => {
  const { session, profile, selectedEstablishmentId } = useSession();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      console.log(`RequestsTable (${section}): Attempting to fetch requests for establishmentId: ${selectedEstablishmentId}, section: ${section}, date: ${format(selectedDate, 'yyyy-MM-dd')}`);
      if (!session?.user || !selectedEstablishmentId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('requests')
        .select('*, profiles(first_name, last_name)')
        .eq('request_date', formattedDate)
        .eq('establishment_id', selectedEstablishmentId) // Фильтруем по establishment_id
        .eq('section', section) // Фильтруем по section
        .order('created_at', { ascending: false });

      if (error) {
        console.error(`RequestsTable (${section}): Ошибка при загрузке заявок:`, error);
        toast.error('Ошибка при загрузке заявок: ' + error.message);
        setRequests([]);
      } else {
        console.log(`RequestsTable (${section}): Successfully fetched requests:`, data);
        setRequests(data || []);
      }
      setLoading(false);
    };

    fetchRequests();
  }, [session, selectedDate, refreshTrigger, selectedEstablishmentId, section]); // Зависимость от selectedEstablishmentId и section

  const handleDeleteRequest = async (requestId: string, requestUserId: string) => {
    setLoading(true);
    if (!selectedEstablishmentId) {
      toast.error('Заведение не выбрано. Невозможно удалить заявку.');
      setLoading(false);
      return;
    }

    let query = supabase.from('requests').delete().eq('id', requestId).eq('establishment_id', selectedEstablishmentId).eq('section', section);

    if (!isAdmin(profile?.role)) {
      query = query.eq('user_id', session?.user?.id);
    }

    const { error } = await query;

    if (error) {
      console.error('Ошибка при удалении заявки:', error);
      toast.error('Ошибка при удалении заявки: ' + error.message);
    } else {
      toast.success('Заявка успешно удалена!');
      setRequests(prevRequests => prevRequests.filter(req => req.id !== requestId));
    }
    setLoading(false);
  };

  const handleCopyRequests = async () => {
    if (requests.length === 0) {
      toast.info('Нет заявок для копирования.');
      return;
    }

    const formattedRequests = requests.map(req =>
      `${req.item_name}: ${req.quantity} ${req.unit}`
    ).join('\n');

    try {
      await navigator.clipboard.writeText(formattedRequests);
      toast.success('Заявки скопированы в буфер обмена!');
    } catch (err) {
      console.error('Ошибка при копировании заявок:', err);
      toast.error('Не удалось скопировать заявки.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <LoadingSpinner />
      </div>
    );
  }

  if (!selectedEstablishmentId) {
    return <p className="text-center text-gray-600 dark:text-gray-400">Пожалуйста, выберите заведение для просмотра заявок.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Заявки на {format(selectedDate, 'PPP', { locale: ru })}</h3>
        <Button onClick={handleCopyRequests} variant="outline" size="sm">
          <Copy className="h-4 w-4 mr-2" /> Копировать заявку
        </Button>
      </div>
      {requests.length === 0 ? (
        <p className="text-center text-gray-600 dark:text-gray-400">Нет заявок на выбранную дату.</p>
      ) : (
        <Table className="min-w-full bg-white dark:bg-gray-800 rounded-lg shadow-sm">
          <TableHeader>
            <TableRow>
              <TableHead className="text-gray-900 dark:text-white">Товар</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((request) => (
              <TableRow key={request.id}>
                <TableCell className="text-gray-800 dark:text-gray-200">
                  {request.item_name}
                  {request.profiles?.first_name && request.profiles?.last_name && (
                    <span className="block text-xs text-gray-500 dark:text-gray-400 opacity-50">
                      ({request.profiles.first_name} {request.profiles.last_name})
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.quantity}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{request.unit}</TableCell>
                <TableCell>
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
                        <AlertDialogAction onClick={() => handleDeleteRequest(request.id, request.user_id)}>Удалить</AlertDialogAction>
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