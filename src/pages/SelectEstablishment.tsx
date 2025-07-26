import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { PlusCircle, Building2 } from 'lucide-react';

interface Establishment {
  id: string;
  name: string;
  owner_id: string | null;
}

const SelectEstablishment: React.FC = () => {
  const { session, profile, setSelectedEstablishmentId, allEstablishments } = useSession(); // Используем allEstablishments из контекста
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [newEstablishmentName, setNewEstablishmentName] = useState('');
  const [selectedEstablishment, setSelectedEstablishment] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  useEffect(() => {
    if (!session) {
      navigate('/login');
      return;
    }
    // Если allEstablishments уже загружены, используем их
    if (allEstablishments !== null) {
      setLoading(false);
    } else {
      // Если нет, то SessionProvider еще загружает их, ждем
      // В данном случае, SessionProvider уже загружает их, так что этот else блок может быть не нужен
      // Но оставим его для ясности, если бы логика была другой
      const checkEstablishments = async () => {
        if (allEstablishments === null) {
          // Ждем, пока SessionProvider загрузит allEstablishments
          // В реальном приложении можно было бы использовать isLoading из useSession
          // или передать функцию для повторной загрузки
          setTimeout(checkEstablishments, 100); // Проверяем снова через 100мс
        } else {
          setLoading(false);
        }
      };
      checkEstablishments();
    }
  }, [session, navigate, allEstablishments]);

  const handleSelectEstablishment = async (establishmentId: string) => {
    if (!profile?.id) {
      toast.error('Профиль пользователя не найден.');
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from('profiles')
      .update({ establishment_id: establishmentId })
      .eq('id', profile.id);

    if (error) {
      console.error('Error updating profile establishment:', error);
      toast.error('Ошибка при выборе заведения: ' + error.message);
    } else {
      toast.success('Заведение успешно выбрано!');
      setSelectedEstablishmentId(establishmentId); // Обновляем контекст сессии
      navigate('/'); // Перенаправляем на главную страницу
    }
    setLoading(false);
  };

  const handleCreateEstablishment = async () => {
    if (!session?.user?.id || !newEstablishmentName.trim()) {
      toast.error('Название заведения не может быть пустым.');
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('establishments')
      .insert({ name: newEstablishmentName.trim(), owner_id: session.user.id })
      .select()
      .single();

    if (error) {
      console.error('Error creating establishment:', error);
      toast.error('Ошибка при создании заведения: ' + error.message);
    } else {
      // Вызываем Edge Function для заполнения мастер-товаров
      const { error: seedError } = await supabase.functions.invoke('seed-master-items', {
        body: { establishment_id: data.id },
      });

      if (seedError) {
        console.error('Error seeding master items:', seedError);
        toast.error('Заведение создано, но произошла ошибка при заполнении списка товаров: ' + seedError.message);
      } else {
        toast.success('Заведение успешно создано и список товаров заполнен!');
      }
      
      setNewEstablishmentName('');
      setIsCreatingNew(false);
      await handleSelectEstablishment(data.id); // Автоматически выбираем созданное заведение
    }
    setLoading(false);
  };

  if (loading || allEstablishments === null) { // Добавлена проверка allEstablishments
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4">
      <Card className="w-full max-w-md p-6 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold flex items-center justify-center">
            <Building2 className="h-6 w-6 mr-2" /> Выберите заведение
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isCreatingNew ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="select-establishment">Существующие заведения</Label>
                <Select onValueChange={setSelectedEstablishment} value={selectedEstablishment || ''}>
                  <SelectTrigger id="select-establishment" className="w-full">
                    <SelectValue placeholder="Выберите заведение" />
                  </SelectTrigger>
                  <SelectContent>
                    {allEstablishments.map((est) => (
                      <SelectItem key={est.id} value={est.id}>
                        {est.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={() => selectedEstablishment && handleSelectEstablishment(selectedEstablishment)}
                disabled={!selectedEstablishment || loading}
                className="w-full"
              >
                Войти в заведение
              </Button>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white dark:bg-gray-800 px-2 text-muted-foreground">
                  Или
                </span>
              </div>
              <Button
                variant="outline"
                onClick={() => setIsCreatingNew(true)}
                className="w-full flex items-center"
              >
                <PlusCircle className="h-4 w-4 mr-2" /> Создать новое заведение
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="new-establishment-name">Название нового заведения</Label>
                <Input
                  id="new-establishment-name"
                  type="text"
                  value={newEstablishmentName}
                  onChange={(e) => setNewEstablishmentName(e.target.value)}
                  placeholder="Введите название заведения"
                />
              </div>
              <Button
                onClick={handleCreateEstablishment}
                disabled={!newEstablishmentName.trim() || loading}
                className="w-full"
              >
                Создать и войти
              </Button>
              <Button
                variant="ghost"
                onClick={() => setIsCreatingNew(false)}
                className="w-full"
              >
                Отмена
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SelectEstablishment;