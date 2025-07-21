import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
}

// Схема для валидации количества (может быть пустой строкой или числом)
const quantitySchema = z.string().regex(/^\d*(\.\d+)?$/, 'Количество должно быть числом').transform(val => val === '' ? null : Number(val));

// Основная схема формы: объект, где ключи - это ID товаров, а значения - количества
const formSchema = z.record(z.string(), quantitySchema);

type MasterRequestFormValues = z.infer<typeof formSchema>;

interface MasterRequestFormProps {
  selectedDate: Date;
  onSuccess: () => void;
}

const MasterRequestForm: React.FC<MasterRequestFormProps> = ({ selectedDate, onSuccess }) => {
  const { session } = useSession();
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<MasterRequestFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {},
  });

  // Загрузка мастер-товаров при монтировании компонента
  useEffect(() => {
    const fetchMasterItems = async () => {
      setLoadingItems(true);
      const { data, error } = await supabase
        .from('master_items')
        .select('id, item_name, unit')
        .order('item_name', { ascending: true });

      if (error) {
        console.error('Ошибка при загрузке товаров:', error);
        toast.error('Ошибка при загрузке товаров: ' + error.message);
        setMasterItems([]);
      } else {
        setMasterItems(data || []);
        // Инициализация значений формы пустыми строками для количества
        const initialQuantities: MasterRequestFormValues = {};
        data?.forEach(item => {
          initialQuantities[item.id] = null;
        });
        reset(initialQuantities); // Установка значений по умолчанию для формы
      }
      setLoadingItems(false);
    };

    fetchMasterItems();
  }, [reset]);

  const onSubmit = async (data: MasterRequestFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }

    setSubmitting(true);
    const requestsToInsert = [];
    const formattedDate = selectedDate.toISOString().split('T')[0];

    for (const itemId in data) {
      const quantity = data[itemId];
      if (quantity !== null && quantity > 0) { // Включаем только товары с положительным количеством
        const item = masterItems.find(mi => mi.id === itemId);
        if (item) {
          requestsToInsert.push({
            user_id: session.user.id,
            master_item_id: item.id,
            item_name: item.item_name, // Сохраняем название и единицу измерения
            unit: item.unit,
            quantity: quantity,
            request_date: formattedDate,
            status: 'pending', // Статус по умолчанию
          });
        }
      }
    }

    if (requestsToInsert.length === 0) {
      toast.info('Введите количество для хотя бы одного товара.');
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from('requests').insert(requestsToInsert);

    if (error) {
      console.error('Ошибка при добавлении заявок:', error);
      toast.error('Ошибка при добавлении заявок: ' + error.message);
    } else {
      toast.success('Заявки успешно добавлены!');
      // Сброс количества до пустых значений после успешной отправки
      const resetValues: MasterRequestFormValues = {};
      masterItems.forEach(item => {
        resetValues[item.id] = null;
      });
      reset(resetValues);
      onSuccess(); // Запуск обновления таблицы заявок
    }
    setSubmitting(false);
  };

  if (loadingItems) {
    return <div className="text-center text-gray-600 dark:text-gray-400">Загрузка товаров...</div>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Создать заявку</h3>
      <div className="overflow-x-auto">
        <Table className="min-w-full">
          <TableHeader>
            <TableRow>
              <TableHead className="text-gray-900 dark:text-white">Наименование товара</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
              <TableHead className="text-gray-900 dark:text-white">Количество</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {masterItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="text-gray-800 dark:text-gray-200 font-medium">{item.item_name}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{item.unit}</TableCell>
                <TableCell>
                  <Input
                    type="number"
                    step="0.01"
                    {...register(item.id)} // Регистрация поля ввода с ID товара в качестве имени
                    className="w-24" // Регулировка ширины
                  />
                  {errors[item.id] && <p className="text-red-500 text-sm">{errors[item.id]?.message}</p>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Button type="submit" disabled={submitting} className="w-full mt-4">
        {submitting ? 'Отправка...' : 'Отправить заявку'}
      </Button>
    </form>
  );
};

export default MasterRequestForm;