import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import { useSession } from '@/components/SessionProvider';
import { supabase } from '@/integrations/supabase/client';
import ScrollToTopButton from './ScrollToTopButton'; // Импортируем новый компонент

const AuthenticatedLayout = () => {
  const { session } = useSession();

  // Обновление last_online_at при монтировании и каждые 5 минут
  useEffect(() => {
    let interval: NodeJS.Timeout;
    const updateLastOnline = async () => {
      if (session?.user) {
        const { error } = await supabase
          .from('profiles')
          .update({ last_online_at: new Date().toISOString() })
          .eq('id', session.user.id);
        if (error) {
          console.error('Ошибка при обновлении last_online_at:', error);
        }
      }
    };

    // Обновляем сразу при монтировании
    updateLastOnline();

    // Затем каждые 5 минут
    interval = setInterval(updateLastOnline, 5 * 60 * 1000); // 5 минут

    return () => {
      clearInterval(interval);
    };
  }, [session]);

  if (!session) {
    return null; // SessionProvider will handle redirection to login
  }

  return (
    <>
      <Header />
      <main className="pt-[72px]"> {/* Добавляем отступ сверху для фиксированного хедера, соответствующий высоте хедера */}
        <Outlet />
      </main>
      <ScrollToTopButton /> {/* Добавляем кнопку прокрутки наверх здесь */}
    </>
  );
};

export default AuthenticatedLayout;