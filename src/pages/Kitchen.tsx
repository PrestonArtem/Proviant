import React, { useState } from 'react';
import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession, isAdmin } from "@/components/SessionProvider"; // Импортируем isAdmin
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MasterRequestForm from "@/components/MasterRequestForm";
import MasterWriteOffForm from "@/components/MasterWriteOffForm";
import RequestsTable from "@/components/RequestsTable";
import WriteOffsTable from "@/components/WriteOffsTable";
import DateSelector from "@/components/DateSelector";
import MasterItemManagement from "@/components/MasterItemManagement";

const Kitchen = () => {
  const { session, profile } = useSession();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  if (!session) {
    return null;
  }

  const handleFormSuccess = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Удаляем старый SVG-паттерн и используем путь к новому изображению
  const kitchenBackgroundImage = '/images/kitchen-pattern.jpg';

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-start bg-cover bg-center bg-repeat p-4 pt-20"
      style={{ backgroundImage: `url('${kitchenBackgroundImage}')`, backgroundRepeat: 'repeat' }}
    >
      <div className="absolute inset-0 bg-black opacity-40"></div>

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
            <DateSelector selectedDate={selectedDate} onSelectDate={setSelectedDate} />
          </div>

          <div className="md:w-2/3 bg-white dark:bg-gray-800 bg-opacity-80 dark:bg-opacity-80 rounded-lg shadow-lg p-4">
            <Tabs defaultValue="requests" className="w-full">
              <TabsList className={`grid w-full ${isAdmin(profile?.role) ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <TabsTrigger value="requests">Заявка</TabsTrigger>
                <TabsTrigger value="write_offs">Списания</TabsTrigger>
                {isAdmin(profile?.role) && (
                  <TabsTrigger value="manage_items">Управление товарами</TabsTrigger>
                )}
              </TabsList>
              <TabsContent value="requests" className="mt-4 space-y-6">
                <MasterRequestForm selectedDate={selectedDate} onSuccess={handleFormSuccess} />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Заявки на {selectedDate.toLocaleDateString()}</h3>
                <RequestsTable selectedDate={selectedDate} refreshTrigger={refreshTrigger} />
              </TabsContent>
              <TabsContent value="write_offs" className="mt-4 space-y-6">
                <MasterWriteOffForm selectedDate={selectedDate} onSuccess={handleFormSuccess} />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Списания на {selectedDate.toLocaleDateString()}</h3>
                <WriteOffsTable selectedDate={selectedDate} refreshTrigger={refreshTrigger} />
              </TabsContent>
              {isAdmin(profile?.role) && (
                <TabsContent value="manage_items" className="mt-4 space-y-6">
                  <MasterItemManagement onItemChange={handleFormSuccess} />
                </TabsContent>
              )}
            </Tabs>
          </div>
        </div>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Kitchen;