import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useSession, isAdmin } from '@/components/SessionProvider';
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
import LoadingSpinner from './LoadingSpinner';
import { cn } from '@/lib/utils'; // Импортируем cn

const masterItemSchema = z.object({
  item_name: z.string().min(1, 'Название товара обязательно'),
  unit: z.string().min(1, 'Единица измерения обязательна'),
  category: z.string().optional(),
});

type MasterItemFormValues = z.infer<typeof masterItemSchema>;

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
  category: string | null;
  section: string; // Добавляем section
}

interface MasterItemManagementProps {
  onItemChange: () => void;
  section: string; // Новый пропс для указания раздела
}

const MasterItemManagement: React.FC<MasterItemManagementProps> = ({ onItemChange, section }) => {
  const { session, profile, selectedEstablishmentId } = useSession();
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
    console.log(`MasterItemManagement (${section}): Attempting to fetch master items for establishmentId: ${selectedEstablishmentId} and section: ${section}`);
    if (!selectedEstablishmentId) {
      console.log(`MasterItemManagement (${section}): No selectedEstablishmentId, skipping fetch.`);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('master_items')
      .select('id, item_name, unit, category, section')
      .eq('establishment_id', selectedEstablishmentId) // Фильтруем по establishment_id
      .eq('section', section) // Фильтруем по section
      .order('item_name', { ascending: true });

    if (error) {
      console.error(`MasterItemManagement (${section}): Error fetching master items:`, error);
      toast.error('Ошибка при загрузке списка товаров: ' + error.message);
      setMasterItems([]);
    } else {
      console.log(`MasterItemManagement (${section}): Successfully fetched master items:`, data);
      setMasterItems(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMasterItems();
  }, [selectedEstablishmentId, section]); // Зависимость от selectedEstablishmentId и section

  const uniqueCategories = useMemo(() => {
    const allCategories = Array.from(new Set(masterItems.map(item => item.category)));
    return allCategories.filter(Boolean) as string[];
  }, [masterItems]);

  const handleCategorySelectChange = (value: string) => {
    if (value === 'new-category') {
      setShowNewCategoryInput(true);
      setSelectedCategory('');
      setValue('category', '');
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
    if (!isAdmin(profile?.role)) {
      toast.error('У вас нет прав для выполнения этой операции.');
      return;
    }
    if (!selectedEstablishmentId) {
      toast.error('Заведение не выбрано. Невозможно добавить товар.');
      return;
    }

    setSubmitting(true);
    const categoryToUse = showNewCategoryInput ? newCategoryInput : selectedCategory;
    const trimmedItemName = data.item_name.trim();

    // Проверка на существование товара с таким же названием в этом заведении и разделе
    const { data: existingItem, error: checkError } = await supabase
      .from('master_items')
      .select('id')
      .eq('item_name', trimmedItemName)
      .eq('establishment_id', selectedEstablishmentId)
      .eq('section', section)
      .single();

    if (existingItem) {
      toast.error(`Товар с названием "${trimmedItemName}" уже существует в этом разделе.`);
      setSubmitting(false);
      return;
    }

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 означает "нет строк найдено"
      console.error(`MasterItemManagement (${section}): Error checking for existing item:`, checkError);
      toast.error('Ошибка при проверке наличия товара: ' + checkError.message);
      setSubmitting(false);
      return;
    }

    console.log(`MasterItemManagement (${section}): Adding new item with data:`, { ...data, category: categoryToUse, establishment_id: selectedEstablishmentId, section: section });
    const { error } = await supabase.from('master_items').insert({
      item_name: trimmedItemName,
      unit: data.unit,
      category: categoryToUse || null,
      establishment_id: selectedEstablishmentId, // Добавляем establishment_id
      section: section, // Добавляем section
    });

    if (error) {
      console.error(`MasterItemManagement (${section}): Error adding item:`, error);
      toast.error('Ошибка при добавлении товара: ' + error.message);
    } else {
      console.log(`MasterItemManagement (${section}): Item added successfully.`);
      toast.success('Товар успешно добавлен!');
      reset();
      setSelectedCategory('');
      setNewCategoryInput('');
      setShowNewCategoryInput(false);
      fetchMasterItems();
      onItemChange();
    }
    setSubmitting(false);
  };

  const handleDeleteItem = async (itemId: string, itemName: string) => {
    if (!isAdmin(profile?.role)) {
      toast.error('У вас нет прав для выполнения этой операции.');
      return;
    }
    if (!selectedEstablishmentId) {
      toast.error('Заведение не выбрано. Невозможно удалить товар.');
      setLoading(false);
      return;
    }

    setLoading(true);
    console.log(`MasterItemManagement (${section}): Deleting item:`, itemId, 'for establishment:', selectedEstablishmentId, 'and section:', section);
    const { error } = await supabase
      .from('master_items')
      .delete()
      .eq('id', itemId)
      .eq('establishment_id', selectedEstablishmentId) // Фильтруем по establishment_id
      .eq('section', section); // Фильтруем по section

    if (error) {
      console.error(`MasterItemManagement (${section}): Error deleting item:`, error);
      toast.error('Ошибка при удалении товара: ' + error.message);
    } else {
      console.log(`MasterItemManagement (${section}): Item deleted successfully.`);
      toast.success(`Товар "${itemName}" успешно удален!`);
      setMasterItems(prevItems => prevItems.filter(item => item.id !== itemId));
      onItemChange();
    }
    setLoading(false);
  };

  const handleUpdateItemCategory = async (itemId: string, newCategory: string) => {
    if (!isAdmin(profile?.role)) {
      toast.error('У вас нет прав для выполнения этой операции.');
      return;
    }
    if (!selectedEstablishmentId) {
      toast.error('Заведение не выбрано. Невозможно обновить категорию.');
      return;
    }

    const categoryToSave = newCategory === 'no-category' ? null : newCategory;

    setMasterItems(prevItems =>
      prevItems.map(item =>
        item.id === itemId ? { ...item, category: categoryToSave } : item
      )
    );

    console.log(`MasterItemManagement (${section}): Updating category for item:`, itemId, 'to:', categoryToSave, 'for establishment:', selectedEstablishmentId, 'and section:', section);
    const { error } = await supabase
      .from('master_items')
      .update({ category: categoryToSave })
      .eq('id', itemId)
      .eq('establishment_id', selectedEstablishmentId) // Фильтруем по establishment_id
      .eq('section', section); // Фильтруем по section

    if (error) {
      console.error(`MasterItemManagement (${section}): Error updating item category:`, error);
      toast.error('Ошибка при обновлении категории товара: ' + error.message);
      fetchMasterItems();
    } else {
      console.log(`MasterItemManagement (${section}): Item category updated successfully.`);
      toast.success('Категория товара успешно обновлена!');
      onItemChange();
    }
  };

  if (!isAdmin(profile?.role)) {
    return <p className="text-center text-red-500 dark:text-red-400">У вас нет прав для доступа к этой функции.</p>;
  }

  if (!selectedEstablishmentId) {
    return <p className="text-center text-gray-600 dark:text-gray-400">Пожалуйста, выберите заведение для управления товарами.</p>;
  }

  // Определяем ширину для первой колонки динамически
  const itemNameColWidth = "w-[calc(100%-300px)]"; // 80 (Ед. изм.) + 160 (Категория) + 60 (Действия) = 300px

  return (
    <div className="space-y-6 p-4 border rounded-lg shadow-sm bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Управление списком товаров</h3>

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

      <h4 className="text-md font-semibold text-gray-900 dark:text-white">Существующие товары</h4>
      {loading ? (
        <div className="flex justify-center items-center py-8">
          <LoadingSpinner />
        </div>
      ) : masterItems.length === 0 ? (
        <p className="text-center text-gray-600 dark:text-gray-400">Нет товаров в списке.</p>
      ) : (
        <div className=""> {/* Удален overflow-x-auto */}
          <Table className="min-w-full table-fixed"> {/* Добавлен table-fixed */}
            <TableHeader>
              <TableRow>
                <TableHead className={cn("text-gray-900 dark:text-white", itemNameColWidth)}>Название</TableHead> {/* Гибкая ширина */}
                <TableHead className="text-gray-900 dark:text-white w-[80px]">Ед. изм.</TableHead>
                <TableHead className="text-gray-900 dark:text-white w-[160px]">Категория</TableHead>
                <TableHead className="text-gray-900 dark:text-white w-[60px] text-center">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {masterItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-gray-800 dark:text-gray-200 font-medium truncate"> {/* Добавлен truncate */}
                    {item.item_name}
                  </TableCell>
                  <TableCell className="text-gray-800 dark:text-gray-200">{item.unit}</TableCell>
                  <TableCell>
                    <Select
                      value={item.category === null ? 'no-category' : item.category}
                      onValueChange={(value) => handleUpdateItemCategory(item.id, value)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Выберите категорию" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="no-category">Без категории</SelectItem>
                        {uniqueCategories.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-center">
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