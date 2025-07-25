import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { useScrollDirection } from '@/hooks/use-scroll-direction';
import { cn } from '@/lib/utils';
import EstablishmentSwitcher from './EstablishmentSwitcher'; // Импортируем новый компонент

const Header = () => {
  const navigate = useNavigate();
  const { session } = useSession();
  const scrollDirection = useScrollDirection();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login'); // Redirect to login after logout
  };

  if (!session) {
    return null; // Only show header if session exists
  }

  const headerVisibilityClass = scrollDirection === 'down' ? '-translate-y-full' : 'translate-y-0';

  return (
    <header className={cn(
      "bg-white dark:bg-gray-800 shadow-md p-4 flex justify-between items-center fixed top-0 left-0 w-full z-10 transition-transform duration-300 ease-in-out",
      headerVisibilityClass
    )}>
      <nav className="flex space-x-2 md:space-x-4 overflow-x-auto whitespace-nowrap no-scrollbar">
        <Link to="/" className="text-sm md:text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 px-2 md:px-0">
          Кухня
        </Link>
        <Link to="/profile" className="text-sm md:text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 px-2 md:px-0">
          Профиль
        </Link>
        <Link to="/participants" className="text-sm md:text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 px-2 md:px-0">
          Участники
        </Link>
        <Link to="/reports" className="text-sm md:text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 px-2 md:px-0">
          Отчеты
        </Link>
        <Link to="/select-establishment" className="text-sm md:text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 px-2 md:px-0">
          Заведения
        </Link>
      </nav>
      <div className="flex items-center space-x-4">
        <EstablishmentSwitcher /> {/* Добавляем переключатель заведений */}
        <Button onClick={handleLogout} variant="outline" className="flex-shrink-0">
          Выйти
        </Button>
      </div>
    </header>
  );
};

export default Header;