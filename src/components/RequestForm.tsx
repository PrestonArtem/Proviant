import React, { useState } from 'react';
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
  item_name: z.string().min(1, 'Название товара обязательно'),
  quantity: z.string().regex(/^\d+(\.\d+)?$/, 'Количество должно быть числом').transform(Number),
  unit: z.string().min(1, 'Единица измерения обязательна'),
});

type RequestFormValues = z.infer<typeof requestSchema>;

interface RequestFormProps {
  selectedDate: Date;
  onSuccess: () => void;
}

const RequestForm: React.FC<RequestFormProps> = ({ selectedDate, onSuccess }) => {
  const { session } = useSession();
  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
  });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data: RequestFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('requests').insert({
      user_id: session.user.id,
      item_name: data.item_name,
      quantity: data.quantity,
      unit: data.unit,
      request_date: selectedDate.toISOString().split('T')[0], // Форматируем дату для базы данных
    });

    if (error) {
      console.error('Ошибка при добавлении заявки:', error);
      toast.error('Ошибка при добавлении заявки: ' + error.message);
    } else {
      toast.success('Заявка успешно добавлена!');
      reset();
      onSuccess(); // Обновить список заявок
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Добавить новую заявку</h3>
      <div>
        <Label htmlFor="item_name">Название товара</Label>
        <Input id="item_name" {...register('item_name')} />
        {errors.item_name && <p className="text-red-500 text-sm">{errors.item_name.message}</p>}
      </div>
      <div>
        <Label htmlFor="quantity">Количество</Label>
        <Input id="quantity" type="number" step="0.01" {...register('quantity')} />
        {errors.quantity && <p className="text-red-500 text-sm">{errors.quantity.message}</p>}
      </div>
      <div>
        <Label htmlFor="unit">Единица измерения</Label>
        <Select onValueChange={(value) => setValue('unit', value)} defaultValue="">
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Выберите единицу" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="кг">кг</SelectItem>
            <SelectItem value="шт">шт</SelectItem>
            <SelectItem value="л">л</SelectItem>
            <SelectItem value="уп">уп</SelectItem>
          </SelectContent>
        </Select>
        {errors.unit && <p className="text-red-500 text-sm">{errors.unit.message}</p>}
      </div>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Добавление...' : 'Добавить заявку'}
      </Button>
    </form>
  );
};

export default RequestForm;