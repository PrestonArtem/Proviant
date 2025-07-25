import React from 'react';
import { useSession } from '@/components/SessionProvider';
import { supabase } from '@/integrations/supabase/client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Building2 } from 'lucide-react';

const EstablishmentSwitcher: React.FC = () => {
  const { session, profile, selectedEstablishmentId, setSelectedEstablishmentId, allEstablishments } = useSession();

  const currentEstablishmentName = allEstablishments?.find(
    (est) => est.id === selectedEstablishmentId
  )?.name || 'Выберите заведение';

  const handleEstablishmentChange = async (newEstablishmentId: string) => {
    if (!session?.user || !profile) {
      toast.error('Вы не авторизованы.');
      return;
    }

    if (newEstablishmentId === selectedEstablishmentId) {
      return; // No change needed
    }

    toast.loading('Переключение заведения...');
    const { error } = await supabase
      .from('profiles')
      .update({ establishment_id: newEstablishmentId })
      .eq('id', session.user.id);

    if (error) {
      console.error('Ошибка при обновлении заведения в профиле:', error);
      toast.error('Ошибка при переключении заведения: ' + error.message);
    } else {
      setSelectedEstablishmentId(newEstablishmentId);
      toast.success('Заведение успешно изменено!');
    }
  };

  if (!session || !profile || !allEstablishments || allEstablishments.length <= 1) {
    // Не показываем переключатель, если нет сессии, профиля, заведений или только одно заведение
    return null;
  }

  return (
    <div className="flex items-center space-x-2">
      <Building2 className="h-5 w-5 text-gray-600 dark:text-gray-400" />
      <Select value={selectedEstablishmentId || ''} onValueChange={handleEstablishmentChange}>
        <SelectTrigger className="w-[180px] md:w-[200px]">
          <SelectValue placeholder="Выберите заведение">
            {currentEstablishmentName}
          </SelectValue>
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
  );
};

export default EstablishmentSwitcher;