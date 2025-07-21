import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import { useSession } from '@/components/SessionProvider';

const AuthenticatedLayout = () => {
  const { session, isLoading } = useSession(); // Получаем состояние загрузки сессии

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Загрузка...</div>;
  }

  // SessionProvider's useEffect будет обрабатывать перенаправление на страницу входа,
  // поэтому AuthenticatedLayout не должен возвращать null здесь.
  // Если сессии нет, SessionProvider уже перенаправит пользователя.

  return (
    <>
      <Header />
      <main className="pt-16"> {/* Добавляем отступ сверху для фиксированного хедера */}
        <Outlet />
      </main>
    </>
  );
};

export default AuthenticatedLayout;