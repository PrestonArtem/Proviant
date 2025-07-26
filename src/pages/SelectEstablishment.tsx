import React, { useState, useEffect, useMemo } from 'react';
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
import { PlusCircle, Building2, Pencil, Trash2, Clock, XCircle } from 'lucide-react'; // Добавлена XCircle
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format, addDays } from 'date-fns';
import { ru } from 'date-fns/locale';

interface Establishment {
  id: string;
  name: string;
  owner_id: string | null;
  deletion_scheduled_at: string | null;
}

const editEstablishmentSchema = z.object({
  name: z.string().min(1, 'Название заведения обязательно'),
});
type EditEstablishmentFormValues = z.infer<typeof editEstablishmentSchema>;

const SelectEstablishment: React.FC = () => {
  const { session, profile, selectedEstablishmentId, setSelectedEstablishmentId, allEstablishments, allEstablishmentsIncludingScheduled, loading: sessionLoading, refreshEstablishments } = useSession();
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

  // Разделяем заведения на активные и запланированные к удалению
  const { activeEstablishments, scheduledForDeletionEstablishments } = useMemo(() => {
    const now = new Date();
    const active: Establishment[] = [];
    const scheduled: Establishment[] = [];

    (allEstablishmentsIncludingScheduled || []).forEach(est => {
      if (est.deletion_scheduled_at && new Date(est.deletion_scheduled_at) > now) {
        scheduled.push(est);
      } else {
        active.push(est);
      }
    });
    return { activeEstablishments: active, scheduledForDeletionEstablishments: scheduled };
  }, [allEstablishmentsIncludingScheduled]);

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

  const handleDeleteEstablishment = async (establishmentId: string, establishmentName: string) => {
    if (!profile || !isAdmin(profile.role)) {
      toast.error('Недостаточно прав для удаления заведения.');
      return;
    }
    setLocalLoading(true);
    try {
      // 1. Удаляем связанные заявки
      const { error: requestsError } = await supabase
        .from('requests')
        .delete()
        .eq('establishment_id', establishmentId);
      if (requestsError) throw requestsError;

      // 2. Удаляем связанные списания
      const { error: writeOffsError } = await supabase
        .from('write_offs')
        .delete()
        .eq('establishment_id', establishmentId);
      if (writeOffsError) throw writeOffsError;

      // 3. Удаляем связанные мастер-товары
      const { error: masterItemsError } = await supabase
        .from('master_items')
        .delete()
        .eq('establishment_id', establishmentId);
      if (masterItemsError) throw masterItemsError;

      // 4. Обновляем профили пользователей, у которых было это заведение
      const { error: profilesError } = await supabase
        .from('profiles')
        .update({ establishment_id: null })
        .eq('establishment_id', establishmentId);
      if (profilesError) throw profilesError;

      // 5. Удаляем само заведение
      const { error: establishmentError } = await supabase
        .from('establishments')
        .delete()
        .eq('id', establishmentId);
      if (establishmentError) throw establishmentError;

      toast.success(`Заведение "${establishmentName}" и все связанные данные успешно удалены!`);
      await refreshEstablishments();
      // Если текущее выбранное заведение было удалено, перенаправляем пользователя
      if (selectedEstablishmentId === establishmentId) {
        setSelectedEstablishmentId(null);
        navigate('/select-establishment');
      }
    } catch (error: any) {
      console.error('Ошибка при удалении заведения:', error);
      toast.error('Ошибка при удалении заведения: ' + error.message);
    } finally {
      setLocalLoading(false);
    }
  };

  const handleScheduleDeletion = async (establishmentId: string, establishmentName: string) => {
    if (!profile || !isAdmin(profile.role)) {
      toast.error('Недостаточно прав для планирования сброса данных.');
      return;
    }
    setLocalLoading(true);
    const deletionDate = addDays(new Date(), 7);
    const { error } = await supabase
      .from('establishments')
      .update({ deletion_scheduled_at: deletionDate.toISOString() })
      .eq('id', establishmentId);

    if (error) {
      console.error('Ошибка при планировании удаления:', error);
      toast.error('Ошибка при планировании сброса данных: ' + error.message);
    } else {
      toast.success(`Сброс данных для "${establishmentName}" запланирован на ${format(deletionDate, 'PPP', { locale: ru })}. Заведение будет скрыто.`);
      await refreshEstablishments();
      // Если текущее выбранное заведение было запланировано к удалению, перенаправляем пользователя
      if (selectedEstablishmentId === establishmentId) {
        setSelectedEstablishmentId(null);
        navigate('/select-establishment');
      }
    }
    setLocalLoading(false);
  };

  const handleCancelDeletion = async (establishmentId: string, establishmentName: string) => {
    if (!profile || !isAdmin(profile.role)) {
      toast.error('Недостаточно прав для отмены удаления.');
      return;
    }
    setLocalLoading(true);
    const { error } = await supabase
      .from('establishments')
      .update({ deletion_scheduled_at: null })
      .eq('id', establishmentId);

    if (error) {
      console.error('Ошибка при отмене удаления:', error);
      toast.error('Ошибка при отмене удаления: ' + error.message);
    } else {
      toast.success(`Удаление заведения "${establishmentName}" отменено!`);
      await refreshEstablishments();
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
                    {activeEstablishments && activeEstablishments.length > 0 ? (
                      activeEstablishments.map((est) => (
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

          {isAdmin(profile?.role) && activeEstablishments && activeEstablishments.length > 0 && (
            <div className="pt-6 border-t border-gray-200 dark:border-gray-700 space-y-4">
              <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white">Управление заведениями (Админ)</h3>
              <div className="overflow-x-auto">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-gray-900 dark:text-white">Название заведения</TableHead>
                      <TableHead className="text-gray-900 dark:text-white">Статус</TableHead>
                      <TableHead className="text-right text-gray-900 dark:text-white">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeEstablishments.map((est) => (
                      <TableRow key={est.id}>
                        <TableCell className="font-medium text-gray-800 dark:text-gray-200">{est.name}</TableCell>
                        <TableCell className="text-gray-800 dark:text-gray-200">
                          <span className="text-green-500">Активно</span>
                        </TableCell>
                        <TableCell className="text-right flex flex-col sm:flex-row justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(est)}
                            disabled={localLoading}
                          >
                            <Pencil className="h-4 w-4 mr-2" /> Редактировать
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="destructive"
                                size="sm"
                                disabled={localLoading}
                              >
                                <Trash2 className="h-4 w-4 mr-2" /> Удалить
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Вы уверены, что хотите удалить заведение?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Это действие нельзя отменить. Будут удалены все данные, связанные с заведением "{est.name}" (заявки, списания, товары).
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Отмена</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteEstablishment(est.id, est.name)}>Удалить навсегда</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={localLoading}
                              >
                                <Clock className="h-4 w-4 mr-2" /> Запланировать сброс
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Запланировать сброс данных?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Данные заведения "{est.name}" (заявки, списания, товары) будут удалены через 7 дней. В течение этого периода заведение будет скрыто для всех пользователей.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Отмена</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleScheduleDeletion(est.id, est.name)}>Запланировать</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {isAdmin(profile?.role) && scheduledForDeletionEstablishments && scheduledForDeletionEstablishments.length > 0 && (
            <div className="pt-6 border-t border-gray-200 dark:border-gray-700 space-y-4">
              <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white">Запланированные удаления</h3>
              <div className="overflow-x-auto">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-gray-900 dark:text-white">Название заведения</TableHead>
                      <TableHead className="text-gray-900 dark:text-white">Дата удаления</TableHead>
                      <TableHead className="text-right text-gray-900 dark:text-white">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {scheduledForDeletionEstablishments.map((est) => (
                      <TableRow key={est.id}>
                        <TableCell className="font-medium text-gray-800 dark:text-gray-200">{est.name}</TableCell>
                        <TableCell className="text-gray-800 dark:text-gray-200">
                          <span className="flex items-center text-orange-500">
                            <Clock className="h-4 w-4 mr-1" /> {est.deletion_scheduled_at ? format(new Date(est.deletion_scheduled_at), 'PPP', { locale: ru }) : 'N/A'}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={localLoading}
                                className="text-green-600 border-green-600 hover:bg-green-50 dark:text-green-400 dark:border-green-400 dark:hover:bg-green-900"
                              >
                                <XCircle className="h-4 w-4 mr-2" /> Отменить удаление
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Отменить запланированное удаление?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Вы уверены, что хотите отменить удаление заведения "{est.name}"? Оно снова станет активным.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Нет</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleCancelDeletion(est.id, est.name)}>Да, отменить</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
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