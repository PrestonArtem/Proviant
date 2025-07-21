import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';

interface WriteOff {
  id: string;
  created_at: string;
  item_name: string;
  quantity: number;
  unit: string;
  reason: string;
  write_off_date: string;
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
        .select('*')
        .eq('user_id', session.user.id)
        .eq('write_off_date', formattedDate)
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

  if (loading) {
    return <div className="text-center text-gray-600 dark:text-gray-400">Загрузка списаний...</div>;
  }

  return (
    <div className="overflow-x-auto">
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
                <TableCell className="text-gray-800 dark:text-gray-200">{writeOff.item_name}</TableCell>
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