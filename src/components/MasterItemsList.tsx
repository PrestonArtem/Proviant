import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface MasterItem {
  id: string;
  item_name: string;
  unit: string;
}

const MasterItemsList: React.FC = () => {
  const [items, setItems] = useState<MasterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantities, setQuantities] = useState<Record<string, string>>({}); // Локальное состояние для количеств

  useEffect(() => {
    const fetchMasterItems = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('master_items')
        .select('id, item_name, unit')
        .order('item_name', { ascending: true });

      if (error) {
        console.error('Ошибка при загрузке списка товаров:', error);
        toast.error('Ошибка при загрузке списка товаров: ' + error.message);
        setItems([]);
      } else {
        setItems(data || []);
        // Инициализируем состояние количеств
        const initialQuantities: Record<string, string> = {};
        data?.forEach(item => {
          initialQuantities[item.id] = ''; // Или значение по умолчанию, например '0'
        });
        setQuantities(initialQuantities);
      }
      setLoading(false);
    };

    fetchMasterItems();
  }, []);

  const handleQuantityChange = (itemId: string, value: string) => {
    setQuantities(prev => ({
      ...prev,
      [itemId]: value,
    }));
  };

  if (loading) {
    return <div className="text-center text-gray-600 dark:text-gray-400">Загрузка товаров...</div>;
  }

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <p className="text-center text-gray-600 dark:text-gray-400">Нет доступных товаров. Добавьте их через базу данных.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 last:border-b-0">
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">{item.item_name}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{item.unit}</p>
              </div>
              <div className="w-24 ml-4">
                <Label htmlFor={`quantity-${item.id}`} className="sr-only">Количество для {item.item_name}</Label>
                <Input
                  id={`quantity-${item.id}`}
                  type="number"
                  step="0.01"
                  placeholder="0"
                  value={quantities[item.id]}
                  onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                  className="text-right"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MasterItemsList;