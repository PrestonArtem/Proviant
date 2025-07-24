import React from 'react';
import { UtensilsCrossed } from 'lucide-react'; // Изменено с Knife на UtensilsCrossed

const LoadingSpinner: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center space-y-2 text-gray-600 dark:text-gray-400">
      <UtensilsCrossed className="h-12 w-12 animate-knife-spin-fade text-blue-600 dark:text-blue-400" /> {/* Использование UtensilsCrossed */}
      <span>Загрузка...</span>
    </div>
  );
};

export default LoadingSpinner;