import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react'; // Импортируем иконку Copy
import LoadingSpinner from './LoadingSpinner'; // Импортируем LoadingSpinner

interface WriteOff {
  id: string;
  created_at: string;
  item_name: string;
  quantity: number;
  unit: string;
  reason: string;
  write_off_date: string;
  profiles: { // Добавляем информацию о профиле пользователя
    first_name: string | null;
    last_name: string | null;
  } | null;
}

interface WriteOffsTableProps {
  selectedDate: Date;
  refreshTrigger: number; // Для принудительного обновления
}

const WriteOffsTable: React.FC<WriteOffsTableProps> = ({ selectedDate, refreshTrigger }) => {
  const { session } = useSession();
  const [writeOffs, setWriteOffs] = useState<WriteOff[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWriteOffs = async () => {
      if (!session?.user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const formattedDate = selectedDate.toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('write_offs')
        .select('*, profiles(first_name, last_name)') // Выбираем все поля из write_offs и имя/фамилию из связанного профиля
        .eq('write_off_date', formattedDate) // Фильтруем по дате
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Ошибка при загрузке списаний:', error);
        toast.error('Ошибка при загрузке списаний: ' + error.message);
        setWriteOffs([]);
      } else {
        setWriteOffs(data || []);
      }
      setLoading(false);
    };

    fetchWriteOffs();
  }, [session, selectedDate, refreshTrigger]);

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

  return (
    <div className="overflow-x-auto">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Списания на {selectedDate.toLocaleDateString()}</h3>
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {writeOffs.map((writeOff) => (
              <TableRow key={writeOff.id}>
                <TableCell className="text-gray-800 dark:text-gray-200">{new Date(writeOff.write_off_date).toLocaleDateString()}</TableCell>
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
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default WriteOffsTable;