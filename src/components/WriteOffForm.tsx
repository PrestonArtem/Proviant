import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const writeOffSchema = z.object({
  item_name: z.string().min(1, 'Название товара обязательно'),
  quantity: z.string().regex(/^\d+(\.\d+)?$/, 'Количество должно быть числом').transform(Number),
  unit: z.string().min(1, 'Единица измерения обязательна'),
  reason: z.string().min(1, 'Причина списания обязательна'),
});

type WriteOffFormValues = z.infer<typeof writeOffSchema>;

interface WriteOffFormProps {
  selectedDate: Date;
  onSuccess: () => void;
}

const WriteOffForm: React.FC<WriteOffFormProps> = ({ selectedDate, onSuccess }) => {
  const { session } = useSession();
  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<WriteOffFormValues>({
    resolver: zodResolver(writeOffSchema),
  });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (data: WriteOffFormValues) => {
    if (!session?.user) {
      toast.error('Вы не авторизованы.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('write_offs').insert({
      user_id: session.user.id,
      item_name: data.item_name,
      quantity: data.quantity,
      unit: data.unit,
      reason: data.reason,
      write_off_date: selectedDate.toISOString().split('T')[0], // Форматируем дату для базы данных
    });

    if (error) {
      console.error('Ошибка при добавлении списания:', error);
      toast.error('Ошибка при добавлении списания: ' + error.message);
    } else {
      toast.success('Списание успешно добавлено!');
      reset();
      onSuccess(); // Обновить список списаний
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Добавить новое списание</h3>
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
      <div>
        <Label htmlFor="reason">Причина списания</Label>
        <Textarea id="reason" {...register('reason')} />
        {errors.reason && <p className="text-red-500 text-sm">{errors.reason.message}</p>}
      </div>
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Добавление...' : 'Добавить списание'}
      </Button>
    </form>
  );
};

export default WriteOffForm;