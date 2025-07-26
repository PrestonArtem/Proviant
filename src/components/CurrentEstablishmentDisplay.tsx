import React from 'react';
import { useSession } from '@/components/SessionProvider';
import { Building2 } from 'lucide-react';

const CurrentEstablishmentDisplay: React.FC = () => {
  const { selectedEstablishmentId, allEstablishments } = useSession();

  const currentEstablishmentName = allEstablishments?.find(
    (est) => est.id === selectedEstablishmentId
  )?.name;

  if (!selectedEstablishmentId || !currentEstablishmentName) {
    return null; // Не показываем, если заведение не выбрано
  }

  return (
    <div className="flex items-center space-x-2 px-3 py-1 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-sm font-medium flex-shrink-0">
      <Building2 className="h-4 w-4 text-gray-600 dark:text-gray-400" />
      <span>{currentEstablishmentName}</span>
    </div>
  );
};

export default CurrentEstablishmentDisplay;