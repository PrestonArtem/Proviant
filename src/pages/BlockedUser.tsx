import React from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

const BlockedUser: React.FC = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-md text-center">
        <h2 className="text-3xl font-bold text-red-600 dark:text-red-400 mb-4">Доступ заблокирован</h2>
        <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
          Ваш аккаунт был заблокирован администратором. Пожалуйста, свяжитесь с поддержкой для получения дополнительной информации.
        </p>
        <Button onClick={handleLogout} variant="destructive" className="w-full">
          Выйти
        </Button>
      </div>
    </div>
  );
};

export default BlockedUser;