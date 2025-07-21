import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession } from "@/components/SessionProvider"; // Импортируем useSession
import { Button } from "@/components/ui/button"; // Импортируем компонент Button
import { supabase } from "@/integrations/supabase/client"; // Импортируем supabase клиент

const Index = () => {
  const { session } = useSession();

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (!session) {
    // SessionProvider уже перенаправит на /login, но это для ясности
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white">
      <div className="text-center p-4">
        <h1 className="text-4xl font-bold mb-4">Добро пожаловать в ваше приложение!</h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">
          Вы успешно вошли в систему.
        </p>
        <Button onClick={handleLogout} className="mt-4">
          Выйти
        </Button>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Index;