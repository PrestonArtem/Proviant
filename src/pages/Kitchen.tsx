import React, { useState } from 'react';
import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession } from "@/components/SessionProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RequestForm from "@/components/RequestForm";
import WriteOffForm from "@/components/WriteOffForm";
import RequestsTable from "@/components/RequestsTable";
import WriteOffsTable from "@/components/WriteOffsTable";
import DateSelector from "@/components/DateSelector";
import MasterItemsList from "@/components/MasterItemsList"; // Импортируем новый компонент

const Kitchen = () => {
  const { session } = useSession();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [refreshTrigger, setRefreshTrigger] = useState(0); // Для принудительного обновления таблиц

  if (!session) {
    return null; // SessionProvider will handle redirection
  }

  const handleFormSuccess = () => {
    setRefreshTrigger(prev => prev + 1); // Увеличиваем триггер для обновления таблиц
  };

  // Новый SVG-паттерн в стиле современной ксилографии с множеством элементов
  const kitchenPatternSvg = `data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2230%22%20height%3D%2230%22%20viewBox%3D%220%200%2050%2050%22%20xmlns%3D%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20width%3D%2250%22%20height%3D%2250%22%20fill%3D%22white%22%2F%3E%3C!--%20Apple%20--%3E%3Cpath%20d%3D%22M10%2010%20C8%205%2C%2012%205%2C%2010%2010%20M9%208%20L11%208%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Carrot%20--%3E%3Cpath%20d%3D%22M35%205%20L45%2015%20L35%2025%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3Cpath%20d%3D%22M38%2010%20L40%2012%20M37%2018%20L39%2020%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%220.8%22%2F%3E%3C!--%20Banana%20--%3E%3Cpath%20d%3D%22M5%2030%20Q10%2025%2015%2030%20Q20%2035%2015%2040%20Q10%2045%205%2040%20Q0%2035%205%2030%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Grapes%20--%3E%3Ccircle%20cx%3D%2225%22%20cy%3D%2235%22%20r%3D%223%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3Ccircle%20cx%3D%2228%22%20cy%3D%2238%22%20r%3D%223%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3Ccircle%20cx%3D%2222%20%22cy%3D%2238%22%20r%3D%223%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3Ccircle%20cx%3D%2225%22%20cy%3D%2241%22%20r%3D%223%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3C!--%20Bell%20Pepper%20--%3E%3Cpath%20d%3D%22M40%2030%20C42%2025%2C%2048%2025%2C%2045%2030%20C48%2035%2C%2042%2040%2C%2040%2035%20C38%2040%2C%2032%2035%2C%2035%2030%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Knife%20--%3E%3Cpath%20d%3D%22M2%2020%20L15%2015%20L17%2017%20L4%2022%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3Crect%20x%3D%220%22%20y%3D%2220%22%20width%3D%225%22%20height%3D%225%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Cutting%20Board%20--%3E%3Crect%20x%3D%2220%22%20y%3D%2245%22%20width%3D%2220%22%20height%3D%225%22%20rx%3D%221%22%20ry%3D%221%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Whisk%20--%3E%3Cpath%20d%3D%22M18%2040%20L20%2035%20M22%2040%20L24%2035%20M20%2042%20L22%2037%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3Crect%20x%3D%2219%22%20y%3D%2242%22%20width%3D%224%22%20height%3D%225%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Chef%20Hat%20--%3E%3Cpath%20d%3D%22M30%2040%20Q32%2030%2035%2040%20L40%2040%20L40%2045%20L30%2045%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Mushroom%20--%3E%3Cpath%20d%3D%22M5%205%20Q10%200%2015%205%20L15%2010%20Q10%2015%205%2010%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Lemon%20Slice%20--%3E%3Cpath%20d%3D%22M45%2045%20A5%205%200%200%200%2040%2040%20L45%2040%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Spoon%20--%3E%3Cpath%20d%3D%22M2%2045%20Q5%2040%208%2045%20L10%2048%20L0%2048%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C!--%20Pot%20--%3E%3Cpath%20d%3D%22M25%205%20L20%2015%20L30%2015%20L25%205%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221.5%22%2F%3E%3C%2Fsvg%3E`;

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-start bg-cover bg-center bg-repeat p-4 pt-20"
      style={{ backgroundImage: `url('${kitchenPatternSvg}')`, backgroundRepeat: 'repeat' }}
    >
      {/* Полупрозрачный оверлей для лучшей читаемости текста */}
      <div className="absolute inset-0 bg-black opacity-40"></div>

      {/* Контейнер для содержимого, расположенный над оверлеем */}
      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center">
        <div className="text-center p-8 bg-white dark:bg-gray-800 bg-opacity-80 dark:bg-opacity-80 rounded-lg shadow-lg mb-8 w-full">
          <h1 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">Добро пожаловать на Кухню!</h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">
            Управляйте заявками и списаниями.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-8 w-full">
          <div className="md:w-1/3 bg-white dark:bg-gray-800 bg-opacity-80 dark:bg-opacity-80 rounded-lg shadow-lg p-4 flex flex-col items-center">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Выберите дату</h2>
            {/* Используем новый компонент DateSelector */}
            <DateSelector selectedDate={selectedDate} onSelectDate={setSelectedDate} />
          </div>

          <div className="md:w-2/3 bg-white dark:bg-gray-800 bg-opacity-80 dark:bg-opacity-80 rounded-lg shadow-lg p-4">
            <Tabs defaultValue="items" className="w-full"> {/* Изменено defaultValue на 'items' */}
              <TabsList className="grid w-full grid-cols-3"> {/* Изменено grid-cols-2 на grid-cols-3 */}
                <TabsTrigger value="items">Товары</TabsTrigger> {/* Новая вкладка */}
                <TabsTrigger value="requests">Заявки</TabsTrigger>
                <TabsTrigger value="write_offs">Списания</TabsTrigger>
              </TabsList>
              <TabsContent value="items" className="mt-4 space-y-6"> {/* Контент для новой вкладки */}
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Список товаров</h3>
                <MasterItemsList />
              </TabsContent>
              <TabsContent value="requests" className="mt-4 space-y-6">
                <RequestForm selectedDate={selectedDate} onSuccess={handleFormSuccess} />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Заявки на {selectedDate.toLocaleDateString()}</h3>
                <RequestsTable selectedDate={selectedDate} refreshTrigger={refreshTrigger} />
              </TabsContent>
              <TabsContent value="write_offs" className="mt-4 space-y-6">
                <WriteOffForm selectedDate={selectedDate} onSuccess={handleFormSuccess} />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Списания на {selectedDate.toLocaleDateString()}</h3>
                <WriteOffsTable selectedDate={selectedDate} refreshTrigger={refreshTrigger} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Kitchen;