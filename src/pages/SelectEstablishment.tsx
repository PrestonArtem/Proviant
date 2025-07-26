import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSession, isAdmin } from '@/components/SessionProvider';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import { PlusCircle, Building2, Pencil, Trash2, Clock, XCircle, CheckCircle2 } from 'lucide-react';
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
import { format, addDays } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Checkbox } from '@/components/ui/checkbox'; // Импортируем Checkbox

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
  const [selectedSections, setSelectedSections] = useState<string[]>(['Кухня']); // Новое состояние для выбранных разделов
  const [localLoading, setLocalLoading] = useState(false);
  const [editingEstablishment, setEditingEstablishment] = useState<Establishment | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { register, handleSubmit, reset: resetEditForm, formState: { errors: editErrors } } = useForm<EditEstablishmentFormValues>({
    resolver: zodResolver(editEstablishmentSchema),
  });

  const availableSections = ['Кухня', 'Бар', 'Хоз. товары']; // Доступные разделы

  // Разделяем заведения на активные, запланированные к удалению и принадлежащие текущему пользователю
  const { activeEstablishments, scheduledForDeletionEstablishments, ownedEstablishments } = useMemo(() => {
    const now = new Date();
    const active: Establishment[] = [];
    const scheduled: Establishment[] = [];
    const owned: Establishment[] = [];

    (allEstablishmentsIncludingScheduled || []).forEach(est => {
      if (est.deletion_scheduled_at && new Date(est.deletion_scheduled_at) > now) {
        scheduled.push(est);
      } else {
        active.push(est);
      }
      // Проверяем, является ли текущий пользователь владельцем этого заведения
      if (profile && est.owner_id === profile.id) {
        owned.push(est);
      }
    });
    return { activeEstablishments: active, scheduledForDeletionEstablishments: scheduled, ownedEstablishments: owned };
  }, [allEstablishmentsIncludingScheduled, profile]);

  useEffect(() => {
    if (!sessionLoading && !session) {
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
    if (selectedSections.length === 0) {
      toast.error('Выберите хотя бы один раздел для нового заведения.');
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
      console.log('Заведение успешно создано:', data);
      try {
        const { data: seedData, error: seedError } = await supabase.functions.invoke('seed-master-items', {
          body: { establishment_id: data.id, sections: selectedSections },
        });
  
        if (seedError) {
          console.error('Raw seedError object from Edge Function invocation:', seedError); // Log the full error object
          let displayMessage = 'Произошла ошибка при заполнении списка товаров.';
          
          // Check if seedError.context exists and is a Response object
          if (seedError.context instanceof Response) {
            try {
              const errorBody = await seedError.context.json(); // Attempt to parse JSON from Response body
              console.error('Parsed Edge Function error body:', errorBody);
              if (errorBody.error) {
                displayMessage = errorBody.error;
              } else if (errorBody.message) {
                displayMessage = errorBody.message;
              }
              if (errorBody.details) {
                displayMessage += ` Детали: ${errorBody.details}`;
              }
              if (errorBody.hint) {
                displayMessage += ` Подсказка: ${errorBody.hint}`;
              }
            } catch (parseError) {
              console.error('Failed to parse Edge Function error response as JSON:', parseError);
              displayMessage = `Edge Function вернула ошибку: ${seedError.context.status} ${seedError.context.statusText}`;
            }
          } else if (seedError.message) {
            displayMessage = seedError.message;
          }
          toast.error('Заведение создано, но произошла ошибка: ' + displayMessage);
        } else {
          console.log('Результат заполнения мастер-товаров:', seedData);
          toast.success('Заведение успешно создано и список товаров заполнен!');
        }
      } catch (invokeError: any) {
        console.error('Непредвиденная ошибка при вызове Edge Function:', invokeError);
        toast.error('Непредвиденная ошибка при вызове функции заполнения товаров: ' + invokeError.message);
      }
      
      setNewEstablishmentName('');
      setSelectedSections(['Кухня']);
      await refreshEstablishments();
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
      toast.success(`Удаление "${establishmentName}" запланировано на ${format(deletionDate, 'PPP', { locale: ru })}. Заведение будет скрыто.`);
      await refreshEstablishments();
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

  const handleSectionCheckboxChange = (section: string, checked: boolean) => {
    setSelectedSections(prev =>
      checked ? [...prev, section] : prev.filter(s => s !== section)
    );
  };

  const handleForceDeleteEstablishment = async (establishmentId: string, establishmentName: string) => {
    if (!session?.user || !profile) {
      toast.error('Вы не авторизованы или профиль не загружен.');
      return;
    }

    setLocalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('delete-establishment-and-data', {
        body: { establishment_id: establishmentId },
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (error) {
        console.error('Ошибка при вызове Edge Function delete-establishment-and-data:', error);
        toast.error('Ошибка при немедленном удалении: ' + (error.context?.message || error.message));
      } else {
        console.log('Edge Function response:', data);
        toast.success(`Заведение "${establishmentName}" и все связанные данные удалены немедленно!`);
        await refreshEstablishments(); // Refresh the list of establishments

        // If the deleted establishment was the currently selected one, clear it and navigate
        if (selectedEstablishmentId === establishmentId) {
          setSelectedEstablishmentId(null);
          navigate('/select-establishment');
        }
      }
    } catch (error: any) {
      console.error('Непредвиденная ошибка при немедленном удалении заведения:', error);
      toast.error('Непредвиденная ошибка при немедленном удалении: ' + error.message);
    } finally {
      setLocalLoading(false);
    }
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
      <Card className="w-full max-w-4xl p-6 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold flex items-center justify-center">
            <Building2 className="h-6 w-6 mr-2" /> Управление заведениями
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Создать новое заведение */}
          <div className="border rounded-lg shadow-sm p-4 bg-gray-50 dark:bg-gray-700">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <PlusCircle className="h-5 w-5 mr-2 text-blue-600 dark:text-blue-400" /> Создать новое заведение
            </h3>
            <div className="space-y-2 mb-4">
              <Label htmlFor="new-establishment-name">Название нового заведения</Label>
              <Input
                id="new-establishment-name"
                type="text"
                value={newEstablishmentName}
                onChange={(e) => setNewEstablishmentName(e.target.value)}
                placeholder="Введите название заведения"
              />
            </div>
            <div className="space-y-2 mb-4">
              <Label className="block text-gray-900 dark:text-white mb-2">Выберите разделы для заполнения:</Label>
              <div className="flex flex-wrap gap-4">
                {availableSections.map(section => (
                  <div key={section} className="flex items-center space-x-2">
                    <Checkbox
                      id={`section-${section}`}
                      checked={selectedSections.includes(section)}
                      onCheckedChange={(checked) => handleSectionCheckboxChange(section, checked as boolean)}
                    />
                    <Label htmlFor={`section-${section}`}>{section}</Label>
                  </div>
                ))}
              </div>
            </div>
            <Button
              onClick={handleCreateEstablishment}
              disabled={!newEstablishmentName.trim() || selectedSections.length === 0 || localLoading}
              className="w-full mt-4"
            >
              Создать и войти
            </Button>
          </div>

          {/* Активные заведения */}
          {activeEstablishments && activeEstablishments.length > 0 && (
            <div className="border rounded-lg shadow-sm p-4 bg-gray-50 dark:bg-gray-700">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Активные заведения</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeEstablishments.map((est) => (
                  <Card key={est.id} className="bg-white dark:bg-gray-800 shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                        <Building2 className="h-5 w-5 mr-2 text-blue-600 dark:text-blue-400" />
                        {est.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex items-center text-gray-700 dark:text-gray-300">
                        <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" />
                        <span>Активно</span>
                      </div>
                      <div className="pt-2 border-t border-gray-100 dark:border-gray-700 space-y-2">
                        {selectedEstablishmentId !== est.id ? (
                          <Button
                            onClick={() => handleSelectEstablishment(est.id)}
                            disabled={localLoading}
                            className="w-full"
                          >
                            Выбрать
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            disabled
                            className="w-full border-green-500 text-green-500 dark:border-green-400 dark:text-green-400"
                          >
                            Выбрано
                          </Button>
                        )}
                        {isAdmin(profile?.role) && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditClick(est)}
                              disabled={localLoading}
                              className="w-full"
                            >
                              <Pencil className="h-4 w-4 mr-2" /> Редактировать
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  disabled={localLoading}
                                  className="w-full"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" /> Удалить
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Запланировать удаление заведения?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Заведение "{est.name}" будет запланировано к удалению. Все данные будут удалены через 7 дней. В течение этого периода заведение будет скрыто для всех пользователей.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Отмена</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleScheduleDeletion(est.id, est.name)}>Запланировать удаление</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Запланированные удаления */}
          {isAdmin(profile?.role) && scheduledForDeletionEstablishments && scheduledForDeletionEstablishments.length > 0 && (
            <div className="pt-6 border-t border-gray-200 dark:border-gray-700 space-y-4">
              <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white">Запланированные удаления</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {scheduledForDeletionEstablishments.map((est) => (
                  <Card key={est.id} className="bg-white dark:bg-gray-800 shadow-sm border-orange-500">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                        <Building2 className="h-5 w-5 mr-2 text-orange-600 dark:text-orange-400" />
                        {est.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex items-center text-gray-700 dark:text-gray-300">
                        <Clock className="h-4 w-4 mr-2 text-orange-500" />
                        <span>Удаление: {est.deletion_scheduled_at ? format(new Date(est.deletion_scheduled_at), 'PPP', { locale: ru }) : 'N/A'}</span>
                      </div>
                      <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={localLoading}
                              className="w-full text-green-600 border-green-600 hover:bg-green-50 dark:text-green-400 dark:border-green-400 dark:hover:bg-green-900"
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
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Немедленное удаление (только для владельцев или админов) */}
          {(isAdmin(profile?.role) || ownedEstablishments.length > 0) && (
            <div className="pt-6 border-t border-gray-200 dark:border-gray-700 space-y-4">
              <h3 className="text-xl font-bold text-center text-red-600 dark:text-red-400">Немедленное удаление заведений</h3>
              <p className="text-center text-gray-600 dark:text-gray-400">
                Внимание: Это действие необратимо и немедленно удалит заведение и все связанные с ним данные.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ownedEstablishments.map((est) => (
                  <Card key={est.id} className="bg-white dark:bg-gray-800 shadow-sm border-red-500">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
                        <Building2 className="h-5 w-5 mr-2 text-red-600 dark:text-red-400" />
                        {est.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex items-center text-gray-700 dark:text-gray-300">
                        <span className="font-medium mr-2">Владелец:</span>
                        <span>{est.owner_id === profile?.id ? 'Вы' : 'Другой пользователь'}</span>
                      </div>
                      <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={localLoading}
                              className="w-full"
                            >
                              <Trash2 className="h-4 w-4 mr-2" /> Удалить немедленно
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Вы уверены, что хотите удалить заведение немедленно?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Это действие **необратимо**. Заведение "{est.name}" и **все связанные с ним данные (заявки, списания, товары) будут удалены немедленно и безвозвратно**.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Отмена</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleForceDeleteEstablishment(est.id, est.name)}>Удалить немедленно</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </CardContent>
                  </Card>
                ))}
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