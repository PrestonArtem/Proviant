import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { useScrollDirection } from '@/hooks/use-scroll-direction';
import { cn } from '@/lib/utils';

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

  // Определяем класс видимости хедера
  const headerVisibilityClass = scrollDirection === 'down' ? '-translate-y-full' : 'translate-y-0';

  return (
    <header className={cn(
      "bg-white dark:bg-gray-800 shadow-md p-4 flex justify-between items-center fixed top-0 left-0 w-full z-10 transition-transform duration-300 ease-in-out",
      headerVisibilityClass
    )}>
      <nav className="flex space-x-4">
        <Link to="/" className="text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
          Кухня
        </Link>
        <Link to="/profile" className="text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
          Профиль
        </Link>
        <Link to="/participants" className="text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
          Участники
        </Link>
        <Link to="/reports" className="text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
          Отчеты
        </Link>
      </nav>
      <Button onClick={handleLogout} variant="outline">
        Выйти
      </Button>
    </header>
  );
};

export default Header;