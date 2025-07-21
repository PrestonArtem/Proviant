import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession } from "@/components/SessionProvider";

const Kitchen = () => {
  const { session } = useSession();

  if (!session) {
    return null; // SessionProvider will handle redirection
  }

  // SVG-паттерн с контурами ножа и помидора на белом фоне, уменьшенный размер
  const kitchenPatternSvg = `data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2230%22%20height%3D%2230%22%20viewBox%3D%220%200%20100%20100%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22white%22%2F%3E%3Cpath%20d%3D%22M10%2020%20L40%2020%20L35%2030%20L10%2030%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3Ccircle%20cx%3D%2270%22%20cy%3D%2270%22%20r%3D%2212%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3Cpath%20d%3D%22M70%2058%20L72%2054%20M68%2054%20L70%2058%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3C%2Fsvg%3E`;

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center bg-cover bg-center"
      style={{ backgroundImage: `url('${kitchenPatternSvg}')`, backgroundRepeat: 'repeat' }}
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