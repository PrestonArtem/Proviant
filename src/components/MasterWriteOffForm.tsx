import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import LoadingSpinner from './LoadingSpinner';

// Определяем возможные причины списания
const WRITE_OFF_REASONS = [
  'Проработка',
  'Порча',
  'Перемещение',
  'Брак',
  'Лом/Лёд',
];

// Схема для одного элемента в списке товаров для списания
const writeOffItemSchema = z.object({
  master_item_id: z.string(), // Добавляем master_item_id
  item_name: z.string(),
  unit: z.string(),
  quantity: z.string().optional(), // Опциональная строка, чтобы разрешить пустые поля
  reason: z.string().optional(), // Опциональная строка для причины
}).superRefine((data, ctx) => {
  // Если количество указано и оно не является числом или <= 0
  if (data.quantity && data.quantity.trim() !== '' && (isNaN(Number(data.quantity)) || Number(data.quantity) <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Количество должно быть положительным числом.',
      path: ['quantity'],
    });
  }
  // Если количество указано, но причина не выбрана
  if (data.quantity && data.quantity.trim() !== '' && (!data.reason || data.reason.trim() === '')) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Причина списания обязательна, если указано количество.',
      path: ['reason'],
    });
  }
});

// Схема для всей формы, содержащей массив элементов
const masterWriteOffSchema = z.object({
  items: z.array(writeOffItemSchema),
});

type MasterWriteOffFormValues = z.infer<typeof masterWriteOffSchema>;

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
  category: string | null; // Добавляем категорию
  order_count: number; // Добавляем order_count
  section: string; // Добавляем section
}

interface MasterWriteOffFormProps {
  selectedDate: Date;
  onSuccess: () => void;
  section: string; // Новый пропс для указания раздела
}

const MasterWriteOffForm: React.FC<MasterWriteOffFormProps> = ({ selectedDate, onSuccess, section }) => {
  const { session, selectedEstablishmentId } = useSession();
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState(''); // Новое состояние для поискового запроса

  const { register, handleSubmit, formState: { errors }, setValue, getValues } = useForm<MasterWriteOffFormValues>({
    resolver: zodResolver(masterWriteOffSchema),
    defaultValues: {
      items: [],
    },
  });

  useEffect(() => {
    const fetchMasterItems = async () => {
      console.log(`MasterWriteOffForm (${section}): Attempting to fetch master items for establishmentId: ${selectedEstablishmentId} and section: ${section}`);
      if (!selectedEstablishmentId) {
        console.log(`MasterWriteOffForm (${section}): No selectedEstablishmentId, skipping fetch.`);
        setLoadingItems(false);
        return;
      }
      setLoadingItems(true);
      const { data, error } = await supabase
        .from('master_items')
        .select('id, item_name, unit, category, order_count, section') // Выбираем order_count и section
        .eq('establishment_id', selectedEstablishmentId) // Фильтруем по establishment_id
        .eq('section', section) // Фильтруем по section
        .order('order_count', { ascending: false }) // Сортируем по order_count убыванию
        .order('item_name', { ascending: true }); // Затем по имени

      if (error) {
        console.error(`MasterWriteOffForm (${section}): Error fetching master items:`, error);
        toast.error('Ошибка при загрузке списка товаров: ' + error.message);
        setMasterItems([]);
      } else {
        console.log(`MasterWriteOffForm (${section}): Successfully fetched master items:`, data);
        setMasterItems(data || []);
        // Инициализируем форму с пустыми значениями для количества и причины
        setValue('items', (data || []).map((item: MasterItem) => ({
          master_item_id: item.id, // Передаем master_item_id
          item_name: item.item_name,
          unit: item.unit,
          quantity: '',
          reason: '',
        })));
      }
      setLoadingItems(false);
    };

    fetchMasterItems();
  }, [setValue, selectedEstablishmentId, section]); // Зависимость от selectedEstablishmentId и section

  // Фильтруем товары по поисковому запросу перед группировкой
  const filteredItems = useMemo(() => {
    return masterItems.filter((item: MasterItem) =>
      item.item_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [masterItems, searchTerm]);

  // Группируем отфильтрованные товары по категориям для отображения
  const groupedItems = useMemo(() => {
    return filteredItems.reduce((acc: Record<string, MasterItem[]>, item: MasterItem) => {
      const category = item.category || 'Без категории';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(item);
      return acc;
    }, {} as Record<string, MasterItem[]>);
  }, [filteredItems]);

  const onSubmit = async (data: MasterWriteOffFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }
    if (!selectedEstablishmentId) {
      toast.error('Заведение не выбрано. Невозможно добавить списание.');
      return;
    }

    setSubmitting(true);

    const writeOffsToInsert = data.items
      .filter(item => item.quantity && item.quantity.trim() !== '' && !isNaN(Number(item.quantity)) && Number(item.quantity) > 0 && item.reason && item.reason.trim() !== '')
      .map(item => ({
        user_id: session.user.id,
        master_item_id: item.master_item_id, // Добавляем master_item_id
        item_name: item.item_name,
        quantity: Number(item.quantity),
        unit: item.unit,
        reason: item.reason,
        write_off_date: selectedDate.toISOString().split('T')[0],
        establishment_id: selectedEstablishmentId, // Добавляем establishment_id
        section: section, // Добавляем section
      }));

    if (writeOffsToInsert.length === 0) {
      toast.info('Пожалуйста, введите количество и выберите причину хотя бы для одного товара.');
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from('write_offs').insert(writeOffsToInsert);

    if (error) {
      console.error('Ошибка при добавлении списаний:', error);
      toast.error('Ошибка при добавлении списаний: ' + error.message);
    } else {
      toast.success('Списания успешно добавлены!');

      setValue('items', masterItems.map((item: MasterItem) => ({
        master_item_id: item.id,
        item_name: item.item_name,
        unit: item.unit,
        quantity: '',
        reason: '',
      })));
      onSuccess();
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

  if (!selectedEstablishmentId) {
    return <p className="text-center text-gray-600 dark:text-gray-400">Пожалуйста, выберите заведение для добавления списаний.</p>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Добавить новое списание</h3>
      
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
                      <TableHead className="text-gray-900 dark:text-white w-[50%]">Название товара</TableHead> {/* Увеличена ширина */}
                      <TableHead className="text-gray-900 dark:text-white w-[20%]">Количество</TableHead> {/* Уменьшена ширина */}
                      <TableHead className="text-gray-900 dark:text-white w-[30%]">Причина списания</TableHead> {/* Уменьшена ширина */}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(items as MasterItem[]).map((item: MasterItem) => {
                      const originalIndex = masterItems.findIndex((mi: MasterItem) => mi.id === item.id);
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="text-gray-800 dark:text-gray-200 font-medium">
                            {item.item_name} ({item.unit}) {/* Объединено название и ед. изм. */}
                          </TableCell>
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
                          <TableCell>
                            <Select
                              onValueChange={(value) => setValue(`items.${originalIndex}.reason`, value)}
                              value={getValues(`items.${originalIndex}.reason`) || ''}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Выберите причину" />
                              </SelectTrigger>
                              <SelectContent>
                                {WRITE_OFF_REASONS.map(reason => (
                                  <SelectItem key={reason} value={reason}>{reason}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {errors.items?.[originalIndex]?.reason && (
                              <p className="text-red-500 text-sm mt-1">{errors.items[originalIndex].reason.message}</p>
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
        {submitting ? 'Отправка...' : 'Добавить списание'}
      </Button>
    </form>
  );
};

export default MasterWriteOffForm;