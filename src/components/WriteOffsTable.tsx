import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession, isAdmin } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Copy, Trash2 } from 'lucide-react';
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

interface WriteOff {
  id: string;
  created_at: string;
  item_name: string;
  quantity: number;
  unit: string;
  reason: string;
  write_off_date: string;
  user_id: string;
  section: string; // Добавляем section
  profiles: {
    first_name: string | null;
    last_name: string | null;
  } | null;
}

interface WriteOffsTableProps {
  selectedDate: Date;
  refreshTrigger: number;
  section: string; // Новый пропс для указания раздела
}

const WriteOffsTable: React.FC<WriteOffsTableProps> = ({ selectedDate, refreshTrigger, section }) => {
  const { session, profile, selectedEstablishmentId } = useSession();
  const [writeOffs, setWriteOffs] = useState<WriteOff[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWriteOffs = async () => {
      console.log(`WriteOffsTable (${section}): Attempting to fetch write-offs for establishmentId: ${selectedEstablishmentId}, section: ${section}, date: ${format(selectedDate, 'yyyy-MM-dd')}`);
      if (!session?.user || !selectedEstablishmentId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      const { data, error } = await supabase
        .from('write_offs')
        .select('*, profiles(first_name, last_name)')
        .eq('write_off_date', formattedDate)
        .eq('establishment_id', selectedEstablishmentId) // Фильтруем по establishment_id
        .eq('section', section) // Фильтруем по section
        .order('created_at', { ascending: false });

      if (error) {
        console.error(`WriteOffsTable (${section}): Ошибка при загрузке списаний:`, error);
        toast.error('Ошибка при загрузке списаний: ' + error.message);
        setWriteOffs([]);
      } else {
        console.log(`WriteOffsTable (${section}): Successfully fetched write-offs:`, data);
        setWriteOffs(data || []);
      }
      setLoading(false);
    };

    fetchWriteOffs();
  }, [session, selectedDate, refreshTrigger, selectedEstablishmentId, section]); // Зависимость от selectedEstablishmentId и section

  const handleDeleteWriteOff = async (writeOffId: string, writeOffUserId: string) => {
    setLoading(true);
    if (!selectedEstablishmentId) {
      toast.error('Заведение не выбрано. Невозможно удалить списание.');
      setLoading(false);
      return;
    }

    let query = supabase.from('write_offs').delete().eq('id', writeOffId).eq('establishment_id', selectedEstablishmentId).eq('section', section);

    if (!isAdmin(profile?.role)) {
      query = query.eq('user_id', session?.user?.id);
    }

    const { error } = await query;

    if (error) {
      console.error('Ошибка при удалении списания:', error);
      toast.error('Ошибка при удалении списания: ' + error.message);
    } else {
      toast.success('Списание успешно удалено!');
      setWriteOffs(prevWriteOffs => prevWriteOffs.filter(wo => wo.id !== writeOffId));
    }
    setLoading(false);
  };

  const handleCopyWriteOffs = async () => {
    if (writeOffs.length === 0) {
      toast.info('Нет списаний для копирования.');
      return;
    }

    const formattedWriteOffs = writeOffs.map(wo =>
      `${wo.item_name}: ${wo.quantity} ${wo.unit} (Причина: ${wo.reason})`
    ).join('\n');

    try {
      await navigator.clipboard.writeText(formattedWriteOffs);
      toast.success('Списания скопированы в буфер обмена!');
    } catch (err) {
      console.error('Ошибка при копировании списаний:', err);
      toast.error('Не удалось скопировать списания.');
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
    return <p className="text-center text-gray-600 dark:text-gray-400">Пожалуйста, выберите заведение для просмотра списаний.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Списания на {format(selectedDate, 'PPP', { locale: ru })}</h3>
        <Button onClick={handleCopyWriteOffs} variant="outline" size="sm">
          <Copy className="h-4 w-4 mr-2" /> Копировать списания
        </Button>
      </div>
      {writeOffs.length === 0 ? (
        <p className="text-center text-gray-600 dark:text-gray-400">Нет списаний на выбранную дату.</p>
      ) : (
        <Table className="min-w-full bg-white dark:bg-gray-800 rounded-lg shadow-sm">
          <TableHeader>
            <TableRow>
              <TableHead className="text-gray-900 dark:text-white">Дата</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Товар</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Причина</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {writeOffs.map((writeOff) => (
              <TableRow key={writeOff.id}>
                <TableCell className="text-gray-800 dark:text-gray-200">{format(new Date(writeOff.write_off_date), 'PPP', { locale: ru })}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">
                  {writeOff.item_name}
                  {writeOff.profiles?.first_name && writeOff.profiles?.last_name && (
                    <span className="block text-xs text-gray-500 dark:text-gray-400 opacity-50">
                      ({writeOff.profiles.first_name} {writeOff.profiles.last_name})
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{writeOff.quantity}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{writeOff.unit}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{writeOff.reason}</TableCell>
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
                          Это действие нельзя отменить. Вы действительно хотите удалить списание "{writeOff.item_name}"?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Отмена</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDeleteWriteOff(writeOff.id, writeOff.user_id)}>Удалить</AlertDialogAction>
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

export default WriteOffsTable;