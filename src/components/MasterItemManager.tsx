import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2 } from 'lucide-react';

const masterItemSchema = z.object({
  item_name: z.string().min(1, 'Название товара обязательно'),
  unit: z.string().min(1, 'Единица измерения обязательна'),
});

type MasterItemFormValues = z.infer<typeof masterItemSchema>;

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
}

interface MasterItemManagerProps {
  onItemAdded?: () => void;
}

const MasterItemManager: React.FC<MasterItemManagerProps> = ({ onItemAdded }) => {
  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<MasterItemFormValues>({
    resolver: zodResolver(masterItemSchema),
  });
  const [loading, setLoading] = useState(false);
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [fetchLoading, setFetchLoading] = useState(true);

  const fetchMasterItems = async () => {
    setFetchLoading(true);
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
    setFetchLoading(false);
  };

  useEffect(() => {
    fetchMasterItems();
  }, []);

  const onSubmit = async (data: MasterItemFormValues) => {
    setLoading(true);
    const { error } = await supabase.from('master_items').insert({
      item_name: data.item_name,
      unit: data.unit,
    });

    if (error) {
      console.error('Ошибка при добавлении товара:', error);
      toast.error('Ошибка при добавлении товара: ' + error.message);
    } else {
      toast.success('Товар успешно добавлен!');
      reset();
      fetchMasterItems(); // Обновить список
      onItemAdded?.(); // Вызвать колбэк, если есть
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить этот товар?')) {
      const { error } = await supabase.from('master_items').delete().eq('id', id);
      if (error) {
        console.error('Ошибка при удалении товара:', error);
        toast.error('Ошибка при удалении товара: ' + error.message);
      } else {
        toast.success('Товар успешно удален!');
        fetchMasterItems(); // Обновить список
      }
    }
  };

  return (
    <div className="space-y-6 p-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">Управление справочником товаров</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 border rounded-lg p-4 bg-gray-50 dark:bg-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Добавить новый товар</h3>
        <div>
          <Label htmlFor="new_item_name">Название товара</Label>
          <Input id="new_item_name" {...register('item_name')} />
          {errors.item_name && <p className="text-red-500 text-sm">{errors.item_name.message}</p>}
        </div>
        <div>
          <Label htmlFor="new_unit">Единица измерения</Label>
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
          {loading ? 'Добавление...' : 'Добавить товар'}
        </Button>
      </form>

      <div className="mt-8">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Существующие товары</h3>
        {fetchLoading ? (
          <div className="text-center text-gray-600 dark:text-gray-400">Загрузка товаров...</div>
        ) : masterItems.length === 0 ? (
          <p className="text-center text-gray-600 dark:text-gray-400">Нет товаров в справочнике.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-full bg-white dark:bg-gray-800 rounded-lg shadow-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-gray-900 dark:text-white">Название</TableHead>
                  <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
                  <TableHead className="text-gray-900 dark:text-white">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {masterItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-gray-800 dark:text-gray-200">{item.item_name}</TableCell>
                    <TableCell className="text-gray-800 dark:text-gray-200">{item.unit}</TableCell>
                    <TableCell>
                      <Button variant="destructive" size="icon" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MasterItemManager;