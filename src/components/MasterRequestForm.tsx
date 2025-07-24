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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import LoadingSpinner from './LoadingSpinner'; // Импортируем LoadingSpinner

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
  category: string | null; // Добавляем категорию
  order_count: number; // Добавляем order_count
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
  const [searchTerm, setSearchTerm] = useState(''); // Новое состояние для поискового запроса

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
        .select('id, item_name, unit, category, order_count') // Выбираем order_count
        .order('order_count', { ascending: false }) // Сортируем по order_count убыванию
        .order('item_name', { ascending: true }); // Затем по имени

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

  // Фильтруем товары по поисковому запросу перед группировкой
  const filteredItems = masterItems.filter(item =>
    item.item_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Группируем отфильтрованные товары по категориям для отображения
  const groupedItems = filteredItems.reduce((acc, item) => {
    const category = item.category || 'Без категории'; // Если категория не указана, используем 'Без категории'
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, MasterItem[]>);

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
      
      // Увеличиваем order_count для каждого заказанного товара
      for (const req of requestsToInsert) {
        await supabase
          .from('master_items')
          .update({ order_count: (masterItems.find(item => item.id === req.master_item_id)?.order_count || 0) + 1 })
          .eq('id', req.master_item_id);
      }

      // Сброс формы, сохраняя список товаров, но очищая количества
      setValue('items', masterItems.map(item => ({
        master_item_id: item.id,
        item_name: item.item_name,
        unit: item.unit,
        quantity: '',
      })));
      onSuccess(); // Обновить список заявок и, возможно, пересортировать товары
    }
    setSubmitting(false);
  };

  if (loadingItems) {
    return (
      <div className="flex justify-center items-center py-8">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Создать новую заявку</h3>
      
      <Input
        type="text"
        placeholder="Поиск по названию товара..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="mb-4"
      />

      <Accordion type="multiple" className="w-full">
        {Object.entries(groupedItems).map(([category, items]) => (
          <AccordionItem value={category} key={category} className="border-b border-gray-200 dark:border-gray-700">
            <AccordionTrigger className="text-lg font-semibold text-gray-900 dark:text-white hover:no-underline">
              {category}
            </AccordionTrigger>
            <AccordionContent className="pt-2">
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
                    {items.map((item) => {
                      // Находим оригинальный индекс элемента в плоском массиве masterItems
                      // Это необходимо, потому что `register` ожидает индекс из исходного массива формы
                      const originalIndex = masterItems.findIndex(mi => mi.id === item.id);
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="text-gray-800 dark:text-gray-200 font-medium">{item.item_name}</TableCell>
                          <TableCell className="text-gray-800 dark:text-gray-200">{item.unit}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              step="0.01"
                              {...register(`items.${originalIndex}.quantity`)}
                              className="w-24"
                              placeholder="0"
                            />
                            {errors.items?.[originalIndex]?.quantity && (
                              <p className="text-red-500 text-sm mt-1">{errors.items[originalIndex].quantity.message}</p>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      
      <Button type="submit" disabled={submitting} className="w-full mt-6">
        {submitting ? 'Отправка...' : 'Отправить заявку'}
      </Button>
    </form>
  );
};

export default MasterRequestForm;