import React, { useState } from 'react';
import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession } from "@/components/SessionProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RequestInputTable from "@/components/RequestInputTable"; // Импортируем новый компонент
import WriteOffForm from "@/components/WriteOffForm";
import RequestsTable from "@/components/RequestsTable";
import WriteOffsTable from "@/components/WriteOffsTable";
import DateSelector from "@/components/DateSelector";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import MasterItemManager from "@/components/MasterItemManager"; // Импортируем новый компонент

const Kitchen = () => {
  const { session } = useSession();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [refreshTrigger, setRefreshTrigger] = useState(0); // Для принудительного обновления таблиц
  const [isMasterItemManagerOpen, setIsMasterItemManagerOpen] = useState(false);

  if (!session) {
    return null; // SessionProvider will handle redirection
  }

  const handleFormSuccess = () => {
    setRefreshTrigger(prev => prev + 1); // Увеличиваем триггер для обновления таблиц
  };

  const handleMasterItemAdded = () => {
    // Если нужно обновить что-то после добавления мастер-элемента, можно сделать это здесь
    // Например, обновить список товаров в RequestInputTable, если он кэшируется
    // Для простоты, RequestInputTable сам перезагрузит список при монтировании или при изменении
  };

  // SVG-паттерн с контурами ножа и помидора на белом фоне, уменьшенный размер
  const kitchenPatternSvg = `data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2230%22%20height%3D%2230%22%20viewBox%3D%220%200%20100%20100%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22white%22%2F%3E%3Cpath%20d%3D%22M10%2020%20L40%2020%20L35%2030%20L10%2030%20Z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3Ccircle%20cx%3D%2270%22%20cy%3D%2270%22%20r%3D%2212%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3Cpath%20d%3D%22M70%2058%20L72%2054%20M68%2054%20L70%2058%22%20stroke%3D%22black%22%20stroke-width%3D%221%22%2F%3E%3C%2Fsvg%3E`;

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
            <Dialog open={isMasterItemManagerOpen} onOpenChange={setIsMasterItemManagerOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="mt-4 w-full">
                  Управление товарами
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Управление справочником товаров</DialogTitle>
                </DialogHeader>
                <MasterItemManager onItemAdded={handleMasterItemAdded} />
              </DialogContent>
            </Dialog>
          </div>

          <div className="md:w-2/3 bg-white dark:bg-gray-800 bg-opacity-80 dark:bg-opacity-80 rounded-lg shadow-lg p-4">
            <Tabs defaultValue="requests" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="requests">Заявка</TabsTrigger> {/* Переименовано */}
                <TabsTrigger value="write_offs">Списания</TabsTrigger>
              </TabsList>
              <TabsContent value="requests" className="mt-4 space-y-6">
                <RequestInputTable selectedDate={selectedDate} onSuccess={handleFormSuccess} /> {/* Новый компонент */}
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