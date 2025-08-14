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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import LoadingSpinner from './LoadingSpinner';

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
  section: string; // Добавляем section
}

interface MasterRequestFormProps {
  selectedDate: Date;
  onSuccess: () => void;
  section: string; // Новый пропс для указания раздела
}

const MasterRequestForm: React.FC<MasterRequestFormProps> = ({ selectedDate, onSuccess, section }) => {
  const { session, selectedEstablishmentId } = useSession();
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState(''); // Новое состояние для поискового запроса

  const { register, handleSubmit, formState: { errors }, setValue } = useForm<MasterRequestFormValues>({
    resolver: zodResolver(masterRequestSchema),
    defaultValues: {
      items: [],
    },
  });

  useEffect(() => {
    const fetchMasterItems = async () => {
      console.log(`MasterRequestForm (${section}): Attempting to fetch master items for establishmentId: ${selectedEstablishmentId} and section: ${section}`);
      if (!selectedEstablishmentId) {
        console.log(`MasterRequestForm (${section}): No selectedEstablishmentId, skipping fetch.`);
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
        console.error(`MasterRequestForm (${section}): Error fetching master items:`, error);
        toast.error('Ошибка при загрузке списка товаров: ' + error.message);
        setMasterItems([]);
      } else {
        console.log(`MasterRequestForm (${section}): Successfully fetched master items:`, data);
        setMasterItems(data || []);
        // Инициализируем форму с пустыми значениями для количества
        setValue('items', (data || []).map((item: MasterItem) => ({
          master_item_id: item.id,
          item_name: item.item_name,
          unit: item.unit,
          quantity: '',
        })));
      }
      setLoadingItems(false);
    };

    fetchMasterItems();
  }, [setValue, selectedEstablishmentId, section]); // Зависимость от selectedEstablishmentId и section

  // Мемоизируем отфильтрованные товары
  const filteredItems = useMemo(() => {
    return masterItems.filter((item: MasterItem) =>
      item.item_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [masterItems, searchTerm]);

  // Мемоизируем сгруппированные товары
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

  const onSubmit = async (data: MasterRequestFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }
    if (!selectedEstablishmentId) {
      toast.error('Заведение не выбрано. Невозможно создать заявку.');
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
        establishment_id: selectedEstablishmentId,
        section: section, // Добавляем section
      }));

    if (requestsToInsert.length === 0) {
      toast.info('Пожалуйста, введите количество для хотя бы одного товара.');
      setSubmitting(false);
      return;
    }

    console.log(`MasterRequestForm (${section}): Inserting requests:`, requestsToInsert);
    const { error } = await supabase.from('requests').insert(requestsToInsert);

    if (error) {
      console.error(`MasterRequestForm (${section}): Error adding requests:`, error);
      toast.error('Ошибка при добавлении заявок: ' + error.message);
    } else {
      console.log(`MasterRequestForm (${section}): Requests added successfully.`);
      toast.success('Заявки успешно добавлены!');
      
      setValue('items', masterItems.map((item: MasterItem) => ({
        master_item_id: item.id,
        item_name: item.item_name,
        unit: item.unit,
        quantity: '',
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
    return <p className="text-center text-gray-600 dark:text-gray-400">Пожалуйста, выберите заведение для создания заявок.</p>;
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
                      <TableHead className="text-gray-900 dark:text-white w-[70%]">Наименование товара</TableHead> {/* Увеличена ширина */}
                      <TableHead className="text-gray-900 dark:text-white w-[30%]">Количество</TableHead> {/* Уменьшена ширина */}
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