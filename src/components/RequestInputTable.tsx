import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Trash2 } from 'lucide-react';

// Схема для отдельной строки заявки
const requestItemSchema = z.object({
  master_item_id: z.string().min(1, 'Выберите товар'),
  item_name: z.string(), // Будет заполнено из master_items
  unit: z.string(), // Будет заполнено из master_items
  quantity: z.string().regex(/^\d+(\.\d+)?$/, 'Количество должно быть числом').transform(Number),
});

// Схема для всей формы (массив строк заявок)
const requestFormSchema = z.object({
  items: z.array(requestItemSchema).min(1, 'Добавьте хотя бы одну позицию'),
});

type RequestFormValues = z.infer<typeof requestFormSchema>;

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
}

interface RequestInputTableProps {
  selectedDate: Date;
  onSuccess: () => void;
}

const RequestInputTable: React.FC<RequestInputTableProps> = ({ selectedDate, onSuccess }) => {
  const { session } = useSession();
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, control, setValue, watch, reset, formState: { errors } } = useForm<RequestFormValues>({
    resolver: zodResolver(requestFormSchema),
    defaultValues: {
      items: [{ master_item_id: '', item_name: '', unit: '', quantity: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  // Загрузка master_items при монтировании компонента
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
      } else {
        setMasterItems(data || []);
      }
      setLoadingItems(false);
    };

    fetchMasterItems();
  }, []);

  // Обновление unit при изменении master_item_id
  useEffect(() => {
    fields.forEach((field, index) => {
      const selectedItemId = watch(`items.${index}.master_item_id`);
      const selectedItem = masterItems.find(item => item.id === selectedItemId);
      if (selectedItem) {
        setValue(`items.${index}.item_name`, selectedItem.item_name);
        setValue(`items.${index}.unit`, selectedItem.unit);
      } else {
        setValue(`items.${index}.item_name`, '');
        setValue(`items.${index}.unit`, '');
      }
    });
  }, [watch, masterItems, fields, setValue]);

  const onSubmit = async (data: RequestFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }

    setSubmitting(true);
    const formattedDate = selectedDate.toISOString().split('T')[0];
    const requestsToInsert = data.items.map(item => ({
      user_id: session.user.id,
      master_item_id: item.master_item_id,
      item_name: item.item_name, // Используем имя из master_items
      quantity: item.quantity,
      unit: item.unit, // Используем единицу из master_items
      request_date: formattedDate,
      status: 'pending', // Начальный статус
    }));

    const { error } = await supabase.from('requests').insert(requestsToInsert);

    if (error) {
      console.error('Ошибка при добавлении заявок:', error);
      toast.error('Ошибка при добавлении заявок: ' + error.message);
    } else {
      toast.success('Заявки успешно добавлены!');
      reset({ items: [{ master_item_id: '', item_name: '', unit: '', quantity: '' }] }); // Сброс формы
      onSuccess(); // Обновить список заявок
    }
    setSubmitting(false);
  };

  if (loadingItems) {
    return <div className="text-center text-gray-600 dark:text-gray-400">Загрузка списка товаров...</div>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Добавить новые заявки</h3>
      <Table className="min-w-full">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[40%] text-gray-900 dark:text-white">Товар</TableHead>
            <TableHead className="w-[20%] text-gray-900 dark:text-white">Ед. изм.</TableHead>
            <TableHead className="w-[20%] text-gray-900 dark:text-white">Количество</TableHead>
            <TableHead className="w-[10%]"></TableHead> {/* Для кнопки удаления */}
          </TableRow>
        </TableHeader>
        <TableBody>
          {fields.map((field, index) => (
            <TableRow key={field.id}>
              <TableCell>
                <Select
                  onValueChange={(value) => {
                    setValue(`items.${index}.master_item_id`, value, { shouldValidate: true });
                  }}
                  value={watch(`items.${index}.master_item_id`) || ''}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Выберите товар" />
                  </SelectTrigger>
                  <SelectContent>
                    {masterItems.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.item_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.items?.[index]?.master_item_id && (
                  <p className="text-red-500 text-sm mt-1">{errors.items[index]?.master_item_id?.message}</p>
                )}
              </TableCell>
              <TableCell>
                <Input
                  value={watch(`items.${index}.unit`) || ''}
                  readOnly
                  className="bg-gray-100 dark:bg-gray-700"
                />
              </TableCell>
              <TableCell>
                <Input
                  type="number"
                  step="0.01"
                  {...register(`items.${index}.quantity`)}
                />
                {errors.items?.[index]?.quantity && (
                  <p className="text-red-500 text-sm mt-1">{errors.items[index]?.quantity?.message}</p>
                )}
              </TableCell>
              <TableCell>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1} // Нельзя удалить последнюю строку
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {errors.items && <p className="text-red-500 text-sm">{errors.items.message}</p>}
      <Button
        type="button"
        variant="outline"
        onClick={() => append({ master_item_id: '', item_name: '', unit: '', quantity: '' })}
        className="w-full mt-4"
      >
        <PlusCircle className="mr-2 h-4 w-4" /> Добавить еще позицию
      </Button>
      <Button type="submit" disabled={submitting} className="w-full mt-4">
        {submitting ? 'Отправка...' : 'Отправить заявки'}
      </Button>
    </form>
  );
};

export default RequestInputTable;