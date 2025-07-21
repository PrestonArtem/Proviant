import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession } from "@/components/SessionProvider";

const Kitchen = () => {
  const { session } = useSession();

  if (!session) {
    return null; // SessionProvider will handle redirection
  }

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('https://source.unsplash.com/random/1920x1080/?kitchen,food')" }}
    >
      {/* Полупрозрачный оверлей для лучшей читаемости текста */}
      <div className="absolute inset-0 bg-black opacity-40"></div>

      {/* Контейнер для содержимого, расположенный над оверлеем */}
      <div className="relative z-10 flex flex-col items-center justify-between h-screen w-full p-4">
        <div className="flex-grow flex items-center justify-center">
          <div className="text-center p-8 bg-white dark:bg-gray-800 bg-opacity-80 dark:bg-opacity-80 rounded-lg shadow-lg max-w-lg mx-auto">
            <h1 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">Добро пожаловать на Кухню!</h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">
              Здесь будет контент вашей кухни.
            </p>
          </div>
        </div>
        <MadeWithDyad />
      </div>
    </div>
  );
};

export default Kitchen;