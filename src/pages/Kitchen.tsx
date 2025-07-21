import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession } from "@/components/SessionProvider";

const Kitchen = () => {
  const { session } = useSession();

  if (!session) {
    return null; // SessionProvider will handle redirection
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white p-4">
      <div className="text-center p-4">
        <h1 className="text-4xl font-bold mb-4">Добро пожаловать на Кухню!</h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">
          Здесь будет контент вашей кухни.
        </p>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Kitchen;