import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MadeWithDyad } from '@/components/made-with-dyad';

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
}

const MasterItemsManagement = () => {
  const { profile, isLoading: isSessionLoading } = useSession(); // Получаем состояние загрузки сессии
  const [masterItems, setMasterItems] = useState<MasterItem[]>([]);
  const [loading, setLoading] = useState(true); // Это состояние для загрузки данных master_items
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState<MasterItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [unit, setUnit] = useState('');

  useEffect(() => {
    if (!isSessionLoading) { // Загружаем master_items только после завершения загрузки сессии
      if (profile?.role === 'admin') {
        fetchMasterItems();
      } else {
        setLoading(false); // Если не админ, прекращаем загрузку master_items
      }
    }
  }, [profile, isSessionLoading]); // Зависим от состояния загрузки сессии

  const fetchMasterItems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('master_items')
      .select('*')
      .order('item_name', { ascending: true });

    if (error) {
      console.error('Error fetching master items:', error);
      toast.error('Ошибка при загрузке списка товаров.');
    } else {
      setMasterItems(data || []);
    }
    setLoading(false);
  };

  const handleAddEdit = async () => {
    if (!itemName || !unit) {
      toast.error('Название товара и единица измерения обязательны.');
      return;
    }

    setLoading(true);
    if (currentItem) {
      // Edit existing item
      const { error } = await supabase
        .from('master_items')
        .update({ item_name: itemName, unit: unit })
        .eq('id', currentItem.id);

      if (error) {
        console.error('Error updating item:', error);
        toast.error('Ошибка при обновлении товара: ' + error.message);
      } else {
        toast.success('Товар успешно обновлен!');
        fetchMasterItems();
        setIsDialogOpen(false);
      }
    } else {
      // Add new item
      const { error } = await supabase
        .from('master_items')
        .insert({ item_name: itemName, unit: unit });

      if (error) {
        console.error('Error adding item:', error);
        toast.error('Ошибка при добавлении товара: ' + error.message);
      } else {
        toast.success('Товар успешно добавлен!');
        fetchMasterItems();
        setIsDialogOpen(false);
      }
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Вы уверены, что хотите удалить этот товар?')) {
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from('master_items')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting item:', error);
      toast.error('Ошибка при удалении товара: ' + error.message);
    } else {
      toast.success('Товар успешно удален!');
      fetchMasterItems();
    }
    setLoading(false);
  };

  const openDialogForAdd = () => {
    setCurrentItem(null);
    setItemName('');
    setUnit('');
    setIsDialogOpen(true);
  };

  const openDialogForEdit = (item: MasterItem) => {
    setCurrentItem(item);
    setItemName(item.item_name);
    setUnit(item.unit);
    setIsDialogOpen(true);
  };

  if (isSessionLoading) { // Обрабатываем загрузку сессии в первую очередь
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">Загрузка...</div>;
  }

  if (profile?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4">
        <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <h2 className="text-2xl font-bold mb-4">Доступ запрещен</h2>
          <p className="text-gray-600 dark:text-gray-400">У вас нет прав администратора для просмотра этой страницы.</p>
        </div>
        <MadeWithDyad />
      </div>
    );
  }

  if (loading) { // Это состояние загрузки для данных master_items
    return <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">Загрузка товаров...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4 pt-20">
      <div className="w-full max-w-4xl p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white">Управление основными товарами</h2>

        <div className="flex justify-end mb-4">
          <Button onClick={openDialogForAdd}>Добавить новый товар</Button>
        </div>

        <div className="overflow-x-auto">
          {masterItems.length === 0 ? (
            <p className="text-center text-gray-600 dark:text-gray-400">Нет основных товаров.</p>
          ) : (
            <Table className="min-w-full bg-white dark:bg-gray-800 rounded-lg shadow-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-gray-900 dark:text-white">Название товара</TableHead>
                  <TableHead className="text-gray-900 dark:text-white">Единица измерения</TableHead>
                  <TableHead className="text-gray-900 dark:text-white text-right">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {masterItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-gray-800 dark:text-gray-200">{item.item_name}</TableCell>
                    <TableCell className="text-gray-800 dark:text-gray-200">{item.unit}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openDialogForEdit(item)} className="mr-2">
                        Редактировать
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDelete(item.id)}>
                        Удалить
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
      <MadeWithDyad />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
          <DialogHeader>
            <DialogTitle>{currentItem ? 'Редактировать товар' : 'Добавить товар'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="itemName" className="text-right">
                Название
              </Label>
              <Input
                id="itemName"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="unit" className="text-right">
                Ед. изм.
              </Label>
              <Select onValueChange={setUnit} value={unit}>
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Выберите единицу" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="кг">кг</SelectItem>
                  <SelectItem value="шт">шт</SelectItem>
                  <SelectItem value="л">л</SelectItem>
                  <SelectItem value="уп">уп</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" onClick={handleAddEdit} disabled={loading}>
              {loading ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MasterItemsManagement;