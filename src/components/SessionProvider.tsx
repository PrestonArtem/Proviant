import React, { useState, useEffect, createContext, useContext } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, useLocation } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner';
import { toast } from 'sonner';

interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  is_blocked: boolean;
  last_online_at: string | null;
  establishment_id: string | null;
}

interface Establishment {
  id: string;
  name: string;
}

interface SessionContextType {
  session: Session | null;
  profile: Profile | null;
  selectedEstablishmentId: string | null;
  setSelectedEstablishmentId: (id: string | null) => void;
  allEstablishments: Establishment[] | null;
  loading: boolean; // Добавлено состояние загрузки
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export const isAdmin = (role: string | undefined | null) => {
  return role === 'Су-шеф' || role === 'Шеф повар';
};

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true); // Изначальное состояние - загрузка
  const [selectedEstablishmentId, setSelectedEstablishmentIdState] = useState<string | null>(null);
  const [allEstablishments, setAllEstablishments] = useState<Establishment[] | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const setSelectedEstablishmentId = (id: string | null) => {
    setSelectedEstablishmentIdState(id);
    if (id) {
      localStorage.setItem('selectedEstablishmentId', id);
    } else {
      localStorage.removeItem('selectedEstablishmentId');
    }
  };

  useEffect(() => {
    const fetchInitialData = async (initialSession: Session | null) => {
      setLoading(true); // Убедимся, что загрузка активна в начале получения данных
      setSession(initialSession);

      if (initialSession) {
        // Получаем профиль
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, role, is_blocked, last_online_at, establishment_id')
          .eq('id', initialSession.user.id)
          .single();

        if (profileError) {
          console.error('SessionProvider: Ошибка при загрузке профиля:', profileError);
          toast.error('Ошибка при загрузке профиля: ' + profileError.message);
          setProfile(null);
          setSelectedEstablishmentId(null);
          setAllEstablishments([]); // Устанавливаем пустой массив при ошибке
          if (location.pathname !== '/login' && location.pathname !== '/blocked') {
            navigate('/login');
          }
        } else {
          console.log('SessionProvider: Получены данные профиля:', profileData);
          setProfile(profileData);
          if (profileData.is_blocked) {
            await supabase.auth.signOut();
            navigate('/blocked');
            setAllEstablishments([]); // Устанавливаем пустой массив, если заблокирован и вышел
          } else {
            if (!profileData.establishment_id && location.pathname !== '/select-establishment') {
              console.log('SessionProvider: Нет establishment_id в профиле, перенаправление на /select-establishment');
              navigate('/select-establishment');
            } 
            else if (profileData.establishment_id) {
              console.log('SessionProvider: В профиле есть establishment_id:', profileData.establishment_id);
              setSelectedEstablishmentId(profileData.establishment_id);
              if (location.pathname === '/login' || location.pathname === '/blocked') {
                console.log('SessionProvider: Перенаправление с login/blocked на /');
                navigate('/');
              }
            } else {
              console.log('SessionProvider: В профиле нет establishment_id, но на /select-establishment. Остаемся.');
            }
          }
        }

        // Получаем все заведения
        const { data: establishmentsData, error: establishmentsError } = await supabase
          .from('establishments')
          .select('id, name');

        if (establishmentsError) {
          console.error('SessionProvider: Ошибка при загрузке всех заведений:', establishmentsError);
          toast.error('Ошибка при загрузке списка заведений: ' + establishmentsError.message);
          setAllEstablishments([]);
        } else {
          console.log('SessionProvider: Получены все заведения:', establishmentsData);
          setAllEstablishments(establishmentsData || []);
        }
      } else {
        // Нет сессии
        console.log('SessionProvider: Нет текущей сессии. Очистка профиля и заведений.');
        setProfile(null);
        setSelectedEstablishmentId(null);
        setAllEstablishments([]); // Устанавливаем пустой массив, если нет сессии
        if (location.pathname !== '/login' && location.pathname !== '/blocked') {
          navigate('/login');
        }
      }
      setLoading(false); // Устанавливаем загрузку в false после всех операций
    };

    // Изначальная проверка сессии
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      console.log('SessionProvider: Изначальная проверка сессии:', initialSession);
      fetchInitialData(initialSession);
    });

    // Слушаем изменения состояния аутентификации
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      console.log('SessionProvider: Событие изменения состояния аутентификации:', _event, 'Сессия:', currentSession);
      // Повторно получаем все данные при изменении состояния аутентификации
      fetchInitialData(currentSession);
    });

    const storedEstablishmentId = localStorage.getItem('selectedEstablishmentId');
    if (storedEstablishmentId) {
      console.log('SessionProvider: Найден сохраненный ID заведения в localStorage:', storedEstablishmentId);
      setSelectedEstablishmentIdState(storedEstablishmentId);
    }

    return () => subscription.unsubscribe();
  }, [navigate, location.pathname]);

  useEffect(() => {
    console.log('SessionProvider: Текущий selectedEstablishmentId из контекста:', selectedEstablishmentId);
  }, [selectedEstablishmentId]);


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <SessionContext.Provider value={{ session, profile, selectedEstablishmentId, setSelectedEstablishmentId, allEstablishments, loading }}>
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