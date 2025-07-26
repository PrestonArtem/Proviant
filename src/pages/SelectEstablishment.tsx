import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession, isAdmin } from '@/components/SessionProvider';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { PlusCircle, Building2, Pencil } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Establishment {
  id: string;
  name: string;
  owner_id: string | null;
}

const editEstablishmentSchema = z.object({
  name: z.string().min(1, 'Название заведения обязательно'),
});
type EditEstablishmentFormValues = z.infer<typeof editEstablishmentSchema>;

const SelectEstablishment: React.FC = () => {
  const { session, profile, setSelectedEstablishmentId, allEstablishments, loading: sessionLoading, refreshEstablishments } = useSession();
  const navigate = useNavigate();
  const [newEstablishmentName, setNewEstablishmentName] = useState('');
  const [selectedEstablishment, setSelectedEstablishment] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [localLoading, setLocalLoading] = useState(false);
  const [editingEstablishment, setEditingEstablishment] = useState<Establishment | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { register, handleSubmit, reset: resetEditForm, formState: { errors: editErrors } } = useForm<EditEstablishmentFormValues>({
    resolver: zodResolver(editEstablishmentSchema),
  });

  useEffect(() => {
    console.log('SelectEstablishment: sessionLoading:', sessionLoading, 'allEstablishments:', allEstablishments, 'session:', session);
    if (!sessionLoading && !session) {
      console.log('SelectEstablishment: Нет сессии и не загружается, перенаправление на логин.');
      navigate('/login');
    }
  }, [sessionLoading, session, navigate]);

  const handleSelectEstablishment = async (establishmentId: string) => {
    if (!profile?.id) {
      toast.error('Профиль пользователя не найден.');
      return;
    }
    setLocalLoading(true);
    const { error } = await supabase
      .from('profiles')
      .update({ establishment_id: establishmentId })
      .eq('id', profile.id);

    if (error) {
      console.error('Ошибка при обновлении заведения в профиле:', error);
      toast.error('Ошибка при выборе заведения: ' + error.message);
    } else {
      toast.success('Заведение успешно выбрано!');
      setSelectedEstablishmentId(establishmentId);
      navigate('/');
    }
    setLocalLoading(false);
  };

  const handleCreateEstablishment = async () => {
    if (!session?.user?.id || !newEstablishmentName.trim()) {
      toast.error('Название заведения не может быть пустым.');
      return;
    }
    setLocalLoading(true);
    const { data, error } = await supabase
      .from('establishments')
      .insert({ name: newEstablishmentName.trim(), owner_id: session.user.id })
      .select()
      .single();

    if (error) {
      console.error('Ошибка при создании заведения:', error);
      toast.error('Ошибка при создании заведения: ' + error.message);
    } else {
      const { error: seedError } = await supabase.functions.invoke('seed-master-items', {
        body: { establishment_id: data.id },
      });

      if (seedError) {
        console.error('Ошибка при заполнении мастер-товаров:', seedError);
        toast.error('Заведение создано, но произошла ошибка при заполнении списка товаров: ' + seedError.message);
      } else {
        toast.success('Заведение успешно создано и список товаров заполнен!');
      }
      
      setNewEstablishmentName('');
      setIsCreatingNew(false);
      await refreshEstablishments(); // Обновляем список заведений после создания
      await handleSelectEstablishment(data.id);
    }
    setLocalLoading(false);
  };

  const handleEditClick = (establishment: Establishment) => {
    setEditingEstablishment(establishment);
    setIsEditDialogOpen(true);
    resetEditForm({ name: establishment.name });
  };

  const handleUpdateEstablishment = async (data: EditEstablishmentFormValues) => {
    if (!editingEstablishment || !profile || !isAdmin(profile.role)) {
      toast.error('Недостаточно прав или заведение не выбрано для редактирования.');
      return;
    }

    setLocalLoading(true);
    const { error } = await supabase
      .from('establishments')
      .update({ name: data.name.trim() })
      .eq('id', editingEstablishment.id);

    if (error) {
      console.error('Ошибка при обновлении заведения:', error);
      toast.error('Ошибка при обновлении заведения: ' + error.message);
    } else {
      toast.success('Название заведения успешно обновлено!');
      await refreshEstablishments(); // Обновляем список заведений после редактирования
      setIsEditDialogOpen(false);
      setEditingEstablishment(null);
    }
    setLocalLoading(false);
  };

  if (sessionLoading || localLoading) {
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
                    {allEstablishments && allEstablishments.length > 0 ? (
                      allEstablishments.map((est) => (
                        <SelectItem key={est.id} value={est.id}>
                          {est.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-establishments" disabled>
                        Нет доступных заведений
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={() => selectedEstablishment && handleSelectEstablishment(selectedEstablishment)}
                disabled={!selectedEstablishment || localLoading}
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
                disabled={!newEstablishmentName.trim() || localLoading}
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

          {isAdmin(profile?.role) && allEstablishments && allEstablishments.length > 0 && (
            <div className="pt-6 border-t border-gray-200 dark:border-gray-700 space-y-4">
              <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white">Управление заведениями (Админ)</h3>
              <div className="overflow-x-auto">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-gray-900 dark:text-white">Название заведения</TableHead>
                      <TableHead className="text-right text-gray-900 dark:text-white">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allEstablishments.map((est) => (
                      <TableRow key={est.id}>
                        <TableCell className="font-medium text-gray-800 dark:text-gray-200">{est.name}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(est)}
                            disabled={localLoading}
                          >
                            <Pencil className="h-4 w-4 mr-2" /> Редактировать
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Establishment Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
          <DialogHeader>
            <DialogTitle className="text-gray-900 dark:text-white">Редактировать заведение</DialogTitle>
            <DialogDescription className="text-gray-600 dark:text-gray-400">
              Измените название заведения здесь. Нажмите сохранить, когда закончите.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(handleUpdateEstablishment)} className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right text-gray-900 dark:text-white">
                Название
              </Label>
              <Input
                id="name"
                {...register('name')}
                className="col-span-3 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white border-gray-200 dark:border-gray-600"
              />
              {editErrors.name && <p className="col-span-4 text-red-500 text-sm text-right">{editErrors.name.message}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)} className="bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600">Отмена</Button>
              <Button type="submit" disabled={localLoading} className="bg-blue-600 text-white hover:bg-blue-700">
                {localLoading ? 'Сохранение...' : 'Сохранить изменения'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SelectEstablishment;