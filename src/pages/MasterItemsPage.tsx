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
import { Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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

const MasterItemsPage: React.FC = () => {
  const { session } = useSession();
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<MasterItemFormValues>({
    resolver: zodResolver(masterItemSchema),
  });

  const fetchMasterItems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('master_items')
      .select('id, item_name, unit')
      .order('item_name', { ascending: true });

    if (error) {
      console.error('Ошибка при загрузке мастер-товаров:', error);
      toast.error('Ошибка при загрузке мастер-товаров: ' + error.message);
    } else {
      setMasterItems(data || []);
    }
    setLoading(false);
  };

  const checkUserRole = async () => {
    if (session?.user) {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (error) {
        console.error('Ошибка при загрузке роли пользователя:', error);
      } else if (data) {
        setIsAdmin(data.role === 'admin');
      }
    }
  };

  useEffect(() => {
    fetchMasterItems();
    checkUserRole();
  }, [session]);

  const onSubmit = async (data: MasterItemFormValues) => {
    if (!session?.user || !isAdmin) {
      toast.error('У вас нет прав для добавления товаров.');
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.from('master_items').insert(data);

    if (error) {
      console.error('Ошибка при добавлении товара:', error);
      toast.error('Ошибка при добавлении товара: ' + error.message);
    } else {
      toast.success('Товар успешно добавлен!');
      reset();
      fetchMasterItems(); // Обновить список
    }
    setIsSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (!session?.user || !isAdmin) {
      toast.error('У вас нет прав для удаления товаров.');
      return;
    }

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

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">Загрузка товаров...</div>;
  }

  if (!session) {
    return null; // SessionProvider will redirect to login
  }

  return (
    <div className="min-h-screen flex flex-col items-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4 pt-20">
      <div className="w-full max-w-4xl p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white">Управление товарами</h2>

        {isAdmin && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 border p-4 rounded-lg mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Добавить новый товар</h3>
            <div>
              <Label htmlFor="item_name">Название товара</Label>
              <Input id="item_name" {...register('item_name')} />
              {errors.item_name && <p className="text-red-500 text-sm">{errors.item_name.message}</p>}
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
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Добавление...' : 'Добавить товар'}
            </Button>
          </form>
        )}

        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Список товаров</h3>
        {masterItems.length === 0 ? (
          <p className="text-center text-gray-600 dark:text-gray-400">Нет доступных товаров.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-full bg-white dark:bg-gray-800 rounded-lg shadow-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-gray-900 dark:text-white">Название товара</TableHead>
                  <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
                  {isAdmin && <TableHead className="text-gray-900 dark:text-white">Действия</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {masterItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-gray-800 dark:text-gray-200">{item.item_name}</TableCell>
                    <TableCell className="text-gray-800 dark:text-gray-200">{item.unit}</TableCell>
                    {isAdmin && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(item.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    )}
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

export default MasterItemsPage;