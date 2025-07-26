import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useSession } from '@/components/SessionProvider';
import { useScrollDirection } from '@/hooks/use-scroll-direction';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Menu } from 'lucide-react';
import CurrentEstablishmentDisplay from './CurrentEstablishmentDisplay';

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
      <div className="flex items-center space-x-4">
        {/* Кнопка для выпадающего меню */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="md:hidden"> {/* Показываем только на мобильных */}
              <Menu className="h-5 w-5" />
              <span className="sr-only">Открыть меню навигации</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent 
            align="start" 
            className="w-48 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-lg rounded-md" 
            forceMount // Добавлено для улучшения стабильности рендеринга
          >
            <DropdownMenuItem asChild>
              <Link to="/">Кухня</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/bar">Бар</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/household">Хоз. товары</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/profile">Профиль</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/participants">Участники</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/reports">Отчеты</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/select-establishment">Заведения</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Навигационные ссылки для десктопа */}
        <nav className="hidden md:flex space-x-4 overflow-x-auto whitespace-nowrap no-scrollbar">
          <Link to="/" className="text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
            Кухня
          </Link>
          <Link to="/bar" className="text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
            Бар
          </Link>
          <Link to="/household" className="text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
            Хоз. товары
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
          <Link to="/select-establishment" className="text-lg font-semibold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
            Заведения
          </Link>
        </nav>
      </div>
      <div className="flex items-center space-x-4">
        <CurrentEstablishmentDisplay />
        <Button onClick={handleLogout} variant="outline" className="flex-shrink-0">
          Выйти
        </Button>
      </div>
    </header>
  );
};

export default Header;