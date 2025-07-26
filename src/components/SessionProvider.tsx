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
  allEstablishments: Establishment[] | null; // Добавлено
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
  const [allEstablishments, setAllEstablishments] = useState<Establishment[] | null>(null); // Добавлено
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
    const fetchProfileAndEstablishments = async (userId: string) => {
      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, role, is_blocked, last_online_at, establishment_id')
        .eq('id', userId)
        .single();

      if (profileError) {
        console.error('Error fetching profile:', profileError);
        toast.error('Ошибка при загрузке профиля: ' + profileError.message);
        setProfile(null);
        setSelectedEstablishmentId(null);
        if (location.pathname !== '/login' && location.pathname !== '/blocked') {
          navigate('/login');
        }
      } else {
        console.log('SessionProvider: Fetched profile data:', profileData);
        setProfile(profileData);
        if (profileData.is_blocked) {
          await supabase.auth.signOut();
          navigate('/blocked');
        } else {
          if (!profileData.establishment_id && location.pathname !== '/select-establishment') {
            console.log('SessionProvider: No establishment_id in profile, redirecting to /select-establishment');
            navigate('/select-establishment');
          } 
          else if (profileData.establishment_id) {
            console.log('SessionProvider: Profile has establishment_id:', profileData.establishment_id);
            setSelectedEstablishmentId(profileData.establishment_id);
            if (location.pathname === '/login' || location.pathname === '/blocked') {
              console.log('SessionProvider: Redirecting from login/blocked to /');
              navigate('/');
            }
          } else {
            console.log('SessionProvider: Profile has no establishment_id, but on /select-establishment. Staying put.');
          }
        }
      }

      // Fetch all establishments
      const { data: establishmentsData, error: establishmentsError } = await supabase
        .from('establishments')
        .select('id, name');

      if (establishmentsError) {
        console.error('Error fetching all establishments:', establishmentsError);
        toast.error('Ошибка при загрузке списка заведений: ' + establishmentsError.message);
        setAllEstablishments([]);
      } else {
        console.log('SessionProvider: Fetched all establishments:', establishmentsData);
        setAllEstablishments(establishmentsData || []);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, currentSession) => {
      console.log('SessionProvider: Auth state change event:', _event, 'Session:', currentSession);
      setSession(currentSession);
      setLoading(false);

      if (currentSession) {
        await fetchProfileAndEstablishments(currentSession.user.id);
      } else {
        console.log('SessionProvider: No current session. Clearing profile and establishments.');
        setProfile(null);
        setSelectedEstablishmentId(null);
        setAllEstablishments(null); // Очищаем список заведений при выходе
        if (location.pathname !== '/login' && location.pathname !== '/blocked') {
          navigate('/login');
        }
      }
    });

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      console.log('SessionProvider: Initial session check:', initialSession);
      setSession(initialSession);
      setLoading(false);
      if (initialSession) {
        await fetchProfileAndEstablishments(initialSession.user.id);
      } else {
        if (location.pathname !== '/login' && location.pathname !== '/blocked') {
          navigate('/login');
        }
      }
    });

    const storedEstablishmentId = localStorage.getItem('selectedEstablishmentId');
    if (storedEstablishmentId) {
      console.log('SessionProvider: Found stored establishment ID in localStorage:', storedEstablishmentId);
      setSelectedEstablishmentIdState(storedEstablishmentId);
    }

    return () => subscription.unsubscribe();
  }, [navigate, location.pathname]);

  useEffect(() => {
    console.log('SessionProvider: Current selectedEstablishmentId from context:', selectedEstablishmentId);
  }, [selectedEstablishmentId]);


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <SessionContext.Provider value={{ session, profile, selectedEstablishmentId, setSelectedEstablishmentId, allEstablishments }}>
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