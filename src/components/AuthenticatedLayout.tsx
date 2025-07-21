import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import { useSession } from '@/components/SessionProvider';

const AuthenticatedLayout = () => {
  const { session } = useSession();

  if (!session) {
    return null; // SessionProvider will handle redirection to login
  }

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