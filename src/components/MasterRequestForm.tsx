import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// Схема для одного элемента в списке товаров
const itemSchema = z.object({
  master_item_id: z.string(),
  item_name: z.string(),
  unit: z.string(),
  quantity: z.string().optional(), // Опциональная строка, чтобы разрешить пустые поля
});

// Схема для всей формы, содержащей массив элементов
const masterRequestSchema = z.object({
  items: z.array(itemSchema),
});

type MasterRequestFormValues = z.infer<typeof masterRequestSchema>;

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
}

interface MasterRequestFormProps {
  selectedDate: Date;
  onSuccess: () => void;
}

const MasterRequestForm: React.FC<MasterRequestFormProps> = ({ selectedDate, onSuccess }) => {
  const { session } = useSession();
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors }, setValue, getValues } = useForm<MasterRequestFormValues>({
    resolver: zodResolver(masterRequestSchema),
    defaultValues: {
      items: [],
    },
  });

  useEffect(() => {
    const fetchMasterItems = async () => {
      setLoadingItems(true);
      const { data, error } = await supabase
        .from('master_items')
        .select('id, item_name, unit')
        .order('item_name', { ascending: true });

      if (error) {
        console.error('Ошибка при загрузке мастер-товаров:', error);
        toast.error('Ошибка при загрузке списка товаров: ' + error.message);
        setMasterItems([]);
      } else {
        setMasterItems(data || []);
        // Инициализируем форму с пустыми значениями для количества
        setValue('items', data.map(item => ({
          master_item_id: item.id,
          item_name: item.item_name,
          unit: item.unit,
          quantity: '',
        })));
      }
      setLoadingItems(false);
    };

    fetchMasterItems();
  }, [setValue]);

  const onSubmit = async (data: MasterRequestFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }

    setSubmitting(true);

    const requestsToInsert = data.items
      .filter(item => item.quantity && !isNaN(Number(item.quantity)) && Number(item.quantity) > 0)
      .map(item => ({
        user_id: session.user.id,
        master_item_id: item.master_item_id,
        item_name: item.item_name,
        quantity: Number(item.quantity),
        unit: item.unit,
        request_date: selectedDate.toISOString().split('T')[0],
      }));

    if (requestsToInsert.length === 0) {
      toast.info('Пожалуйста, введите количество для хотя бы одного товара.');
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from('requests').insert(requestsToInsert);

    if (error) {
      console.error('Ошибка при добавлении заявок:', error);
      toast.error('Ошибка при добавлении заявок: ' + error.message);
    } else {
      toast.success('Заявки успешно добавлены!');
      // Сброс формы, сохраняя список товаров, но очищая количества
      setValue('items', masterItems.map(item => ({
        master_item_id: item.id,
        item_name: item.item_name,
        unit: item.unit,
        quantity: '',
      })));
      onSuccess(); // Обновить список заявок
    }
    setSubmitting(false);
  };

  if (loadingItems) {
    return <div className="text-center text-gray-600 dark:text-gray-400">Загрузка списка товаров...</div>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Создать новую заявку</h3>
      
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
            {masterItems.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell className="text-gray-800 dark:text-gray-200 font-medium">{item.item_name}</TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">{item.unit}</TableCell>
                <TableCell>
                  <Input
                    type="number"
                    step="0.01"
                    {...register(`items.${index}.quantity`)}
                    className="w-24"
                    placeholder="0"
                  />
                  {errors.items?.[index]?.quantity && (
                    <p className="text-red-500 text-sm mt-1">{errors.items[index].quantity.message}</p>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      
      <Button type="submit" disabled={submitting} className="w-full mt-6">
        {submitting ? 'Отправка...' : 'Отправить заявку'}
      </Button>
    </form>
  );
};

export default MasterRequestForm;