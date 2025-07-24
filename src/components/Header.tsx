import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';

const Header = () => {
  const navigate = useNavigate();
  const { session } = useSession();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login'); // Redirect to login after logout
  };

  if (!session) {
    return null; // Only show header if session exists
  }

  return (
    <header className="bg-white dark:bg-gray-800 shadow-md p-4 flex justify-between items-center fixed top-0 left-0 w-full z-10">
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