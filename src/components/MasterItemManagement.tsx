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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const masterItemSchema = z.object({
  item_name: z.string().min(1, 'Название товара обязательно'),
  unit: z.string().min(1, 'Единица измерения обязательна'),
  category: z.string().optional(), // Категория может быть необязательной
});

type MasterItemFormValues = z.infer<typeof masterItemSchema>;

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
  category: string | null;
}

interface MasterItemManagementProps {
  onItemChange: () => void; // Callback для уведомления родителя об изменениях
}

const MasterItemManagement: React.FC<MasterItemManagementProps> = ({ onItemChange }) => {
  const { session, profile } = useSession();
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [newCategoryInput, setNewCategoryInput] = useState<string>('');
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);

  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm<MasterItemFormValues>({
    resolver: zodResolver(masterItemSchema),
    defaultValues: {
      item_name: '',
      unit: '',
      category: '',
    },
  });

  const fetchMasterItems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('master_items')
      .select('id, item_name, unit, category')
      .order('item_name', { ascending: true });

    if (error) {
      console.error('Ошибка при загрузке мастер-товаров:', error);
      toast.error('Ошибка при загрузке списка товаров: ' + error.message);
      setMasterItems([]);
    } else {
      setMasterItems(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMasterItems();
  }, []);

  // Получаем уникальные категории, включая null, затем фильтруем null для отображения
  const allCategories = Array.from(new Set(masterItems.map(item => item.category)));
  const uniqueCategories = allCategories.filter(Boolean) as string[];

  const handleCategorySelectChange = (value: string) => {
    if (value === 'new-category') {
      setShowNewCategoryInput(true);
      setSelectedCategory(''); // Очищаем выбранную категорию из выпадающего списка
      setValue('category', ''); // Очищаем значение формы для категории
    } else {
      setShowNewCategoryInput(false);
      setSelectedCategory(value);
      setValue('category', value);
    }
  };

  const handleNewCategoryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewCategoryInput(e.target.value);
    setValue('category', e.target.value);
  };

  const onSubmit = async (data: MasterItemFormValues) => {
    if (profile?.role !== 'admin') {
      toast.error('У вас нет прав для выполнения этой операции.');
      return;
    }

    setSubmitting(true);
    const categoryToUse = showNewCategoryInput ? newCategoryInput : selectedCategory;

    const { error } = await supabase.from('master_items').insert({
      item_name: data.item_name,
      unit: data.unit,
      category: categoryToUse || null, // Используем null, если категория пуста
    });

    if (error) {
      console.error('Ошибка при добавлении товара:', error);
      toast.error('Ошибка при добавлении товара: ' + error.message);
    } else {
      toast.success('Товар успешно добавлен!');
      reset();
      setSelectedCategory('');
      setNewCategoryInput('');
      setShowNewCategoryInput(false);
      fetchMasterItems(); // Обновляем список
      onItemChange(); // Уведомляем родителя
    }
    setSubmitting(false);
  };

  const handleDeleteItem = async (itemId: string, itemName: string) => {
    if (profile?.role !== 'admin') {
      toast.error('У вас нет прав для выполнения этой операции.');
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from('master_items')
      .delete()
      .eq('id', itemId);

    if (error) {
      console.error('Ошибка при удалении товара:', error);
      toast.error('Ошибка при удалении товара: ' + error.message);
    } else {
      toast.success(`Товар "${itemName}" успешно удален!`);
      fetchMasterItems(); // Обновляем список
      onItemChange(); // Уведомляем родителя
    }
    setLoading(false);
  };

  const handleUpdateItemCategory = async (itemId: string, newCategory: string) => {
    if (profile?.role !== 'admin') {
      toast.error('У вас нет прав для выполнения этой операции.');
      return;
    }

    // Преобразуем 'no-category' в null для базы данных
    const categoryToSave = newCategory === 'no-category' ? null : newCategory;

    // Обновляем состояние локально для мгновенного отклика UI
    setMasterItems(prevItems =>
      prevItems.map(item =>
        item.id === itemId ? { ...item, category: categoryToSave } : item
      )
    );

    const { error } = await supabase
      .from('master_items')
      .update({ category: categoryToSave })
      .eq('id', itemId);

    if (error) {
      console.error('Ошибка при обновлении категории товара:', error);
      toast.error('Ошибка при обновлении категории товара: ' + error.message);
      // Если произошла ошибка, можно откатить изменение в UI или просто перезагрузить данные
      fetchMasterItems(); // Перезагружаем данные, чтобы синхронизировать с БД
    } else {
      toast.success('Категория товара успешно обновлена!');
      onItemChange(); // Уведомляем родителя об изменении
    }
  };

  if (profile?.role !== 'admin') {
    return <p className="text-center text-red-500 dark:text-red-400">У вас нет прав для доступа к этой функции.</p>;
  }

  return (
    <div className="space-y-6 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Управление списком товаров</h3>

      {/* Форма добавления нового товара */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 border-b pb-4 mb-4 border-gray-200 dark:border-gray-700">
        <h4 className="text-md font-semibold text-gray-900 dark:text-white">Добавить новый товар</h4>
        <div>
          <Label htmlFor="item_name">Название товара</Label>
          <Input id="item_name" {...register('item_name')} />
          {errors.item_name && <p className="text-red-500 text-sm">{errors.item_name.message}</p>}
        </div>
        <div>
          <Label htmlFor="unit">Единица измерения</Label>
          <Input id="unit" {...register('unit')} />
          {errors.unit && <p className="text-red-500 text-sm">{errors.unit.message}</p>}
        </div>
        <div>
          <Label htmlFor="category">Категория</Label>
          <Select onValueChange={handleCategorySelectChange} value={selectedCategory || (showNewCategoryInput ? 'new-category' : '')}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Выберите или добавьте категорию" />
            </SelectTrigger>
            <SelectContent>
              {uniqueCategories.map(cat => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
              <SelectItem value="new-category">Добавить новую категорию...</SelectItem>
            </SelectContent>
          </Select>
          {showNewCategoryInput && (
            <Input
              type="text"
              placeholder="Введите новую категорию"
              value={newCategoryInput}
              onChange={handleNewCategoryInputChange}
              className="mt-2"
            />
          )}
          {errors.category && <p className="text-red-500 text-sm">{errors.category.message}</p>}
        </div>
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Добавление...' : 'Добавить товар'}
        </Button>
      </form>

      {/* Список существующих товаров */}
      <h4 className="text-md font-semibold text-gray-900 dark:text-white">Существующие товары</h4>
      {loading ? (
        <div className="text-center text-gray-600 dark:text-gray-400">Загрузка товаров...</div>
      ) : masterItems.length === 0 ? (
        <p className="text-center text-gray-600 dark:text-gray-400">Нет товаров в списке.</p>
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow>
                <TableHead className="text-gray-900 dark:text-white">Название</TableHead>
                <TableHead className="text-gray-900 dark:text-white">Ед. изм.</TableHead>
                <TableHead className="text-gray-900 dark:text-white">Категория</TableHead>
                <TableHead className="text-gray-900 dark:text-white">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {masterItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-gray-800 dark:text-gray-200 font-medium">{item.item_name}</TableCell>
                  <TableCell className="text-gray-800 dark:text-gray-200">{item.unit}</TableCell>
                  <TableCell>
                    <Select
                      value={item.category === null ? 'no-category' : item.category} // Используем 'no-category' для null категорий
                      onValueChange={(value) => handleUpdateItemCategory(item.id, value)}
                    >
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Выберите категорию" />
                      </SelectTrigger>
                      <SelectContent>
                        {/* Опция для "Без категории" */}
                        <SelectItem value="no-category">Без категории</SelectItem>
                        {uniqueCategories.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" className="h-8 w-8 p-0">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Вы уверены?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Это действие нельзя отменить. Вы действительно хотите удалить товар "{item.item_name}"?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Отмена</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteItem(item.id, item.item_name)}>Удалить</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default MasterItemManagement;