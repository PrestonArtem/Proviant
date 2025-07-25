import React, { useState, useEffect, createContext, useContext } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate, useLocation } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner';
import { toast } from 'sonner'; // Импортируем toast

interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  is_blocked: boolean;
  last_online_at: string | null;
  establishment_id: string | null;
}

interface SessionContextType {
  session: Session | null;
  profile: Profile | null;
  selectedEstablishmentId: string | null;
  setSelectedEstablishmentId: (id: string | null) => void;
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
    const fetchProfile = async (userId: string) => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, role, is_blocked, last_online_at, establishment_id')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        toast.error('Ошибка при загрузке профиля: ' + error.message); // Добавлено уведомление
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
          if (!data.establishment_id && location.pathname !== '/select-establishment') {
            navigate('/select-establishment');
          } else if (data.establishment_id) {
            setSelectedEstablishmentId(data.establishment_id);
            if (location.pathname === '/login' || location.pathname === '/blocked' || location.pathname === '/select-establishment') {
              navigate('/');
            }
          }
        }
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      console.log('Auth state change event:', _event, 'Session:', currentSession); // Добавлено логирование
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

    const storedEstablishmentId = localStorage.getItem('selectedEstablishmentId');
    if (storedEstablishmentId) {
      setSelectedEstablishmentIdState(storedEstablishmentId);
    }

    return () => subscription.unsubscribe();
  }, [navigate, location.pathname]);

  useEffect(() => {
    if (profile && selectedEstablishmentId && profile.establishment_id !== selectedEstablishmentId) {
      // Этот useEffect намеренно оставлен пустым, так как обновление в базе данных
      // уже обрабатывается в handleSelectEstablishment на странице SelectEstablishment.tsx.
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