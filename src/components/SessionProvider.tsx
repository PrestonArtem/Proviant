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
  owner_id: string | null;
  deletion_scheduled_at: string | null;
}

interface SessionContextType {
  session: Session | null;
  profile: Profile | null;
  selectedEstablishmentId: string | null;
  setSelectedEstablishmentId: (id: string | null) => void;
  allEstablishments: Establishment[] | null; // Активные заведения
  allEstablishmentsIncludingScheduled: Establishment[] | null; // Все заведения, включая запланированные к удалению
  loading: boolean;
  refreshEstablishments: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export const isAdmin = (role: string | undefined | null) => {
  return role === 'Су-шеф' || role === 'Шеф повар';
};

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEstablishmentId, setSelectedEstablishmentIdState] = useState<string | null>(null);
  const [allEstablishments, setAllEstablishments] = useState<Establishment[] | null>(null); // Активные
  const [allEstablishmentsIncludingScheduled, setAllEstablishmentsIncludingScheduled] = useState<Establishment[] | null>(null); // Все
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

  const fetchEstablishments = async () => {
    const { data: establishmentsData, error: establishmentsError } = await supabase
      .from('establishments')
      .select('id, name, owner_id, deletion_scheduled_at');

    if (establishmentsError) {
      console.error('SessionProvider: Ошибка при загрузке всех заведений:', establishmentsError);
      toast.error('Ошибка при загрузке списка заведений: ' + establishmentsError.message);
      setAllEstablishments([]);
      setAllEstablishmentsIncludingScheduled([]);
    } else {
      const now = new Date();
      const filteredEstablishments = (establishmentsData || []).filter(est => {
        if (est.deletion_scheduled_at) {
          return new Date(est.deletion_scheduled_at) <= now;
        }
        return true;
      });
      console.log('SessionProvider: Получены активные заведения:', filteredEstablishments);
      setAllEstablishments(filteredEstablishments);
      setAllEstablishmentsIncludingScheduled(establishmentsData || []); // Сохраняем все заведения
    }
  };

  useEffect(() => {
    const fetchInitialData = async (initialSession: Session | null) => {
      setLoading(true);
      setSession(initialSession);

      if (initialSession) {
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
          setAllEstablishments([]);
          setAllEstablishmentsIncludingScheduled([]);
          if (location.pathname !== '/login' && location.pathname !== '/blocked') {
            navigate('/login');
          }
        } else {
          console.log('SessionProvider: Получены данные профиля:', profileData);
          setProfile(profileData);
          if (profileData.is_blocked) {
            await supabase.auth.signOut();
            navigate('/blocked');
            setAllEstablishments([]);
            setAllEstablishmentsIncludingScheduled([]);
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
            await fetchEstablishments(); // Загружаем заведения после профиля
          }
        }
      } else {
        console.log('SessionProvider: Нет текущей сессии. Очистка профиля и заведений.');
        setProfile(null);
        setSelectedEstablishmentId(null);
        setAllEstablishments([]);
        setAllEstablishmentsIncludingScheduled([]);
        if (location.pathname !== '/login' && location.pathname !== '/blocked') {
          navigate('/login');
        }
      }
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      console.log('SessionProvider: Изначальная проверка сессии:', initialSession);
      fetchInitialData(initialSession);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      console.log('SessionProvider: Событие изменения состояния аутентификации:', _event, 'Сессия:', currentSession);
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
    <SessionContext.Provider value={{ session, profile, selectedEstablishmentId, setSelectedEstablishmentId, allEstablishments, allEstablishmentsIncludingScheduled, loading, refreshEstablishments: fetchEstablishments }}>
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