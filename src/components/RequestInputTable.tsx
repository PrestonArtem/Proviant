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
import { PlusCircle, XCircle } from 'lucide-react';

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
}

const requestItemSchema = z.object({
  master_item_id: z.string().min(1, 'Выберите товар'),
  quantity: z.string().regex(/^\d+(\.\d+)?$/, 'Количество должно быть числом').transform(Number),
});

const requestFormSchema = z.object({
  items: z.array(requestItemSchema).min(1, 'Добавьте хотя бы одну позицию в заявку'),
});

type RequestFormValues = z.infer<typeof requestFormSchema>;

interface RequestInputTableProps {
  selectedDate: Date;
  onSuccess: () => void;
}

const RequestInputTable: React.FC<RequestInputTableProps> = ({ selectedDate, onSuccess }) => {
  const { session } = useSession();
  const { register, control, handleSubmit, reset, formState: { errors }, watch, setValue } = useForm<RequestFormValues>({
    resolver: zodResolver(requestFormSchema),
    defaultValues: {
      items: [{ master_item_id: '', quantity: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const [loading, setLoading] = useState(false);
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [fetchMasterItemsLoading, setFetchMasterItemsLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      setFetchMasterItemsLoading(true);
      const { data, error } = await supabase
        .from('master_items')
        .select('*')
        .order('item_name', { ascending: true });

      if (error) {
        console.error('Ошибка при загрузке справочника товаров:', error);
        toast.error('Ошибка при загрузке справочника товаров: ' + error.message);
        setMasterItems([]);
      } else {
        setMasterItems(data || []);
      }
      setFetchMasterItemsLoading(false);
    };

    fetchItems();
  }, []);

  const onSubmit = async (data: RequestFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }

    setLoading(true);
    const requestsToInsert = data.items.map(item => ({
      user_id: session.user.id,
      master_item_id: item.master_item_id,
      quantity: item.quantity,
      request_date: selectedDate.toISOString().split('T')[0],
      status: 'pending', // Устанавливаем статус по умолчанию
    }));

    const { error } = await supabase.from('requests').insert(requestsToInsert);

    if (error) {
      console.error('Ошибка при добавлении заявки:', error);
      toast.error('Ошибка при добавлении заявки: ' + error.message);
    } else {
      toast.success('Заявка успешно добавлена!');
      reset({ items: [{ master_item_id: '', quantity: '' }] }); // Сбросить форму
      onSuccess(); // Обновить список заявок
    }
    setLoading(false);
  };

  const getUnitForMasterItem = (masterItemId: string) => {
    const item = masterItems.find(mi => mi.id === masterItemId);
    return item ? item.unit : '';
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Добавить новую заявку</h3>
      {fetchMasterItemsLoading ? (
        <div className="text-center text-gray-600 dark:text-gray-400">Загрузка товаров...</div>
      ) : masterItems.length === 0 ? (
        <p className="text-center text-red-500">
          Нет доступных товаров. Пожалуйста, добавьте товары в справочник.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40%] text-gray-900 dark:text-white">Товар</TableHead>
              <TableHead className="w-[20%] text-gray-900 dark:text-white">Ед. изм.</TableHead>
              <TableHead className="w-[20%] text-gray-900 dark:text-white">Количество</TableHead>
              <TableHead className="w-[20%] text-gray-900 dark:text-white">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((field, index) => (
              <TableRow key={field.id}>
                <TableCell>
                  <Select
                    onValueChange={(value) => setValue(`items.${index}.master_item_id`, value)}
                    value={watch(`items.${index}.master_item_id`) || ''}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Выберите товар" />
                    </SelectTrigger>
                    <SelectContent>
                      {masterItems.map(item => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.item_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.items?.[index]?.master_item_id && (
                    <p className="text-red-500 text-sm mt-1">{errors.items[index]?.master_item_id.message}</p>
                  )}
                </TableCell>
                <TableCell className="text-gray-800 dark:text-gray-200">
                  {getUnitForMasterItem(watch(`items.${index}.master_item_id`))}
                </TableCell>
                <TableCell>
                  <Input
                    type="number"
                    step="0.01"
                    {...register(`items.${index}.quantity`)}
                  />
                  {errors.items?.[index]?.quantity && (
                    <p className="text-red-500 text-sm mt-1">{errors.items[index]?.quantity.message}</p>
                  )}
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                  >
                    <XCircle className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {errors.items && <p className="text-red-500 text-sm mt-2">{errors.items.message}</p>}
      <Button
        type="button"
        variant="outline"
        onClick={() => append({ master_item_id: '', quantity: '' })}
        className="w-full mt-4"
      >
        <PlusCircle className="mr-2 h-4 w-4" /> Добавить позицию
      </Button>
      <Button type="submit" disabled={loading || fetchMasterItemsLoading || masterItems.length === 0} className="w-full mt-4">
        {loading ? 'Добавление...' : 'Отправить заявку'}
      </Button>
    </form>
  );
};

export default RequestInputTable;