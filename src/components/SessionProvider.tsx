import React, { useState, useEffect, createContext, useContext } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, useLocation } from 'react-router-dom';

interface UserProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
}

interface SessionContextType {
  session: Session | null;
  profile: UserProfile | null;
  isLoading: boolean; // Добавляем состояние загрузки в контекст
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Переименовано для ясности
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchProfile = async (userId: string) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, role')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        setProfile(null);
      } else if (data) {
        setProfile(data as UserProfile);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      setSession(currentSession);
      if (currentSession?.user) {
        await fetchProfile(currentSession.user.id);
        if (location.pathname === '/login') {
          navigate('/');
        }
      } else {
        setProfile(null);
        if (location.pathname !== '/login') {
          navigate('/login');
        }
      }
      setIsLoading(false); // Завершаем загрузку после обработки состояния аутентификации
    });

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      setSession(initialSession);
      if (initialSession?.user) {
        await fetchProfile(initialSession.user.id);
        if (location.pathname === '/login') {
          navigate('/');
        }
      } else {
        if (location.pathname !== '/login') {
          navigate('/login');
        }
      }
      setIsLoading(false); // Завершаем загрузку после получения начальной сессии
    });

    return () => subscription.unsubscribe();
  }, [navigate, location.pathname]);

  // Всегда рендерим провайдер, даже во время загрузки.
  // Компоненты-потребители будут проверять isLoading из контекста.
  return (
    <SessionContext.Provider value={{ session, profile, isLoading }}>
      {children}
    </SessionContext.Provider>
  );
};

export const useSession = () => {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
};