import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession } from "@/components/SessionProvider";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom"; // Импортируем useNavigate

const Index = () => {
  const { session } = useSession();
  const navigate = useNavigate(); // Инициализируем useNavigate

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleGoToProfile = () => {
    navigate('/profile'); // Переход на страницу профиля
  };

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
      <div className="text-center p-4">
        <h1 className="text-4xl font-bold mb-4">Добро пожаловать в ваше приложение!</h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">
          Вы успешно вошли в систему.
        </p>
        <div className="flex space-x-4 justify-center">
          <Button onClick={handleGoToProfile}>
            Мой профиль
          </Button>
          <Button onClick={handleLogout} variant="outline">
            Выйти
          </Button>
        </div>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Index;