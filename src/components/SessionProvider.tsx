import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  is_blocked: boolean;
  establishment_id: string | null;
}

interface SessionContextType {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  selectedEstablishmentId: string | null;
  setSelectedEstablishmentId: (id: string | null) => void;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export const isAdmin = (role: string | undefined | null): boolean => {
  return role === 'Су-шеф' || role === 'Шеф повар';
};

export const SessionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEstablishmentId, setSelectedEstablishmentIdState] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('selectedEstablishmentId');
    }
    return null;
  });

  const setSelectedEstablishmentId = (id: string | null) => {
    setSelectedEstablishmentIdState(id);
    if (typeof window !== 'undefined') {
      if (id) {
        localStorage.setItem('selectedEstablishmentId', id);
      } else {
        localStorage.removeItem('selectedEstablishmentId');
      }
    }
  };

  useEffect(() => {
    const fetchSessionAndProfile = async () => {
      setLoading(true);
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        console.error('Error fetching session:', sessionError);
        toast.error('Ошибка получения сессии: ' + sessionError.message);
        setSession(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setSession(session);

      if (session) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profileError) {
          console.error('Error fetching profile:', profileError);
          toast.error('Ошибка получения профиля: ' + profileError.message);
          setProfile(null);
        } else {
          setProfile(profileData);
          // If user has an establishment_id in their profile and none is selected, set it
          if (profileData.establishment_id && !selectedEstablishmentId) {
            setSelectedEstablishmentId(profileData.establishment_id);
          }
        }
      } else {
        setProfile(null);
        setSelectedEstablishmentId(null); // Clear selected establishment if no session
      }
      setLoading(false);
    };

    fetchSessionAndProfile();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        const fetchProfileOnAuthChange = async () => {
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profileError) {
            console.error('Error fetching profile on auth change:', profileError);
            setProfile(null);
          } else {
            setProfile(profileData);
            if (profileData.establishment_id && !selectedEstablishmentId) {
              setSelectedEstablishmentId(profileData.establishment_id);
            }
          }
        };
        fetchProfileOnAuthChange();
      } else {
        setProfile(null);
        setSelectedEstablishmentId(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []); // Removed selectedEstablishmentId from dependencies to prevent infinite loop

  return (
    <SessionContext.Provider value={{ session, profile, loading, selectedEstablishmentId, setSelectedEstablishmentId }}>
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