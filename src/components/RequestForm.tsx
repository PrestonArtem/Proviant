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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const requestSchema = z.object({
  master_item_id: z.string().min(1, 'Название товара обязательно'), // Теперь это ID из master_items
  quantity: z.string().regex(/^\d+(\.\d+)?$/, 'Количество должно быть числом').transform(Number),
  unit: z.string().min(1, 'Единица измерения обязательна'), // Будет автоматически заполнено
});

type RequestFormValues = z.infer<typeof requestSchema>;

interface RequestFormProps {
  selectedDate: Date;
  onSuccess: () => void;
}

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
}

const RequestForm: React.FC<RequestFormProps> = ({ selectedDate, onSuccess }) => {
  const { session } = useSession();
  const { register, handleSubmit, reset, formState: { errors }, setValue, watch } = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
  });
  const [loading, setLoading] = useState(false);
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const selectedMasterItemId = watch('master_item_id');

  useEffect(() => {
    const fetchMasterItems = async () => {
      const { data, error } = await supabase
        .from('master_items')
        .select('id, item_name, unit')
        .order('item_name', { ascending: true });

      if (error) {
        console.error('Ошибка при загрузке мастер-товаров:', error);
        toast.error('Ошибка при загрузке списка товаров: ' + error.message);
      } else {
        setMasterItems(data || []);
      }
    };
    fetchMasterItems();
  }, []);

  useEffect(() => {
    if (selectedMasterItemId) {
      const selectedItem = masterItems.find(item => item.id === selectedMasterItemId);
      if (selectedItem) {
        setValue('unit', selectedItem.unit);
      }
    } else {
      setValue('unit', ''); // Очистить единицу измерения, если товар не выбран
    }
  }, [selectedMasterItemId, masterItems, setValue]);

  const onSubmit = async (data: RequestFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('requests').insert({
      user_id: session.user.id,
      master_item_id: data.master_item_id, // Используем master_item_id
      quantity: data.quantity,
      unit: data.unit, // Единица измерения берется из формы (автоматически заполненная)
      request_date: selectedDate.toISOString().split('T')[0],
    });

    if (error) {
      console.error('Ошибка при добавлении заявки:', error);
      toast.error('Ошибка при добавлении заявки: ' + error.message);
    } else {
      toast.success('Заявка успешно добавлена!');
      reset();
      onSuccess();
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Добавить новую заявку</h3>
      <div>
        <Label htmlFor="master_item_id">Название товара</Label>
        <Select onValueChange={(value) => setValue('master_item_id', value)} value={selectedMasterItemId || ""}>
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
        {errors.master_item_id && <p className="text-red-500 text-sm">{errors.master_item_id.message}</p>}
      </div>
      <div>
        <Label htmlFor="unit">Единица измерения</Label>
        <Input id="unit" {...register('unit')} disabled className="bg-gray-100 dark:bg-gray-700" />
        {errors.unit && <p className="text-red-500 text-sm">{errors.unit.message}</p>}
      </div>
      <div>
        <Label htmlFor="quantity">Количество</Label>
        <Input id="quantity" type="number" step="0.01" {...register('quantity')} />
        {errors.quantity && <p className="text-red-500 text-sm">{errors.quantity.message}</p>}
      </div>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Добавление...' : 'Добавить заявку'}
      </Button>
    </form>
  );
};

export default RequestForm;