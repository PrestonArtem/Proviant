import React, { useState, useEffect, createContext, useContext } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, useLocation } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner';

interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  is_blocked: boolean;
  last_online_at: string | null;
  establishment_id: string | null; // Добавляем establishment_id
}

interface SessionContextType {
  session: Session | null;
  profile: Profile | null;
  selectedEstablishmentId: string | null; // Добавляем выбранное заведение в контекст
  setSelectedEstablishmentId: (id: string | null) => void; // Функция для установки выбранного заведения
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export const isAdmin = (role: string | undefined | null) => {
  return role === 'Су-шеф' || role === 'Шеф повар';
};

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEstablishmentId, setSelectedEstablishmentIdState] = useState<string | null>(null); // Внутреннее состояние для выбранного заведения
  const navigate = useNavigate();
  const location = useLocation();

  // Функция для установки ID заведения, которая также сохраняет его в localStorage
  const setSelectedEstablishmentId = (id: string | null) => {
    setSelectedEstablishmentIdState(id);
    if (id) {
      localStorage.setItem('selectedEstablishmentId', id);
    } else {
      localStorage.removeItem('selectedEstablishmentId');
    }
  };

  useEffect(() => {
    const fetchProfile = async (userId: string) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, role, is_blocked, last_online_at, establishment_id') // Выбираем establishment_id
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        setProfile(null);
        setSelectedEstablishmentId(null);
        if (location.pathname !== '/login' && location.pathname !== '/blocked') {
          navigate('/login');
        }
      } else {
        setProfile(data);
        if (data.is_blocked) {
          await supabase.auth.signOut();
          navigate('/blocked');
        } else {
          // Если у пользователя нет заведения или оно не выбрано, перенаправляем на страницу выбора
          if (!data.establishment_id && location.pathname !== '/select-establishment') {
            navigate('/select-establishment');
          } else if (data.establishment_id) {
            // Если у пользователя есть заведение, устанавливаем его как выбранное
            setSelectedEstablishmentId(data.establishment_id);
            // Если пользователь на странице логина/блокировки, перенаправляем на главную
            if (location.pathname === '/login' || location.pathname === '/blocked' || location.pathname === '/select-establishment') {
              navigate('/');
            }
          }
        }
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      setSession(currentSession);
      setLoading(false);

      if (currentSession) {
        await fetchProfile(currentSession.user.id);
      } else {
        setProfile(null);
        setSelectedEstablishmentId(null);
        if (location.pathname !== '/login' && location.pathname !== '/blocked') {
          navigate('/login');
        }
      }
    });

    // При загрузке страницы пытаемся получить сессию и профиль
    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setLoading(false);
      if (initialSession) {
        await fetchProfile(initialSession.user.id);
      } else {
        if (location.pathname !== '/login' && location.pathname !== '/blocked') {
          navigate('/login');
        }
      }
    });

    // При инициализации пытаемся загрузить выбранное заведение из localStorage
    const storedEstablishmentId = localStorage.getItem('selectedEstablishmentId');
    if (storedEstablishmentId) {
      setSelectedEstablishmentIdState(storedEstablishmentId);
    }

    return () => subscription.unsubscribe();
  }, [navigate, location.pathname]);

  // Добавляем useEffect для обновления establishment_id в профиле, если он меняется в контексте
  useEffect(() => {
    if (profile && selectedEstablishmentId && profile.establishment_id !== selectedEstablishmentId) {
      // Это может произойти, если пользователь выбрал заведение на странице SelectEstablishment
      // и мы хотим обновить его профиль в базе данных.
      // Однако, в текущей логике, handleSelectEstablishment уже делает это.
      // Этот useEffect может быть полезен для синхронизации, если изменение происходит извне.
      // Пока оставим его пустым, так как handleSelectEstablishment уже обрабатывает обновление.
    }
  }, [profile, selectedEstablishmentId]);


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <SessionContext.Provider value={{ session, profile, selectedEstablishmentId, setSelectedEstablishmentId }}>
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