import React, { useState } from 'react';
import { MadeWithDyad } from "@/components/made-with-dyad";
import { useSession, isAdmin } from "@/components/SessionProvider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MasterRequestForm from "@/components/MasterRequestForm";
import MasterWriteOffForm from "@/components/MasterWriteOffForm";
import RequestsTable from "@/components/RequestsTable";
import WriteOffsTable from "@/components/WriteOffsTable";
import DateSelector from "@/components/DateSelector";
import MasterItemManagement from "@/components/MasterItemManagement";

const Household = () => {
  const { session, profile, selectedEstablishmentId } = useSession();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  if (!session) {
    return null;
  }

  const handleFormSuccess = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const householdBackgroundImage = '/images/household-pattern.jpg'; // Предполагаемое изображение для хоз. товаров

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-start bg-cover bg-center bg-repeat p-4"
      style={{ backgroundImage: `url('${householdBackgroundImage}')`, backgroundRepeat: 'repeat' }}
    >
      <div className="absolute inset-0 bg-black opacity-40"></div>

      <div className="relative z-10 w-full max-w-4xl mx-auto flex flex-col items-center">
        <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg mb-8 w-full">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900 dark:text-white">Добро пожаловать в Хоз. товары!</h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-6">
            Управляйте заявками и списаниями для хозяйственных товаров.
          </p>
        </div>

        {!selectedEstablishmentId ? (
          <div className="w-full max-w-md p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg text-center text-gray-700 dark:text-gray-300">
            <p className="text-lg font-semibold mb-4">Пожалуйста, выберите заведение, чтобы начать работу.</p>
            <p className="text-sm">Вы можете сделать это через выпадающий список в шапке или на странице выбора заведения.</p>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row md:items-start gap-8 w-full">
            <div className="md:w-1/3 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 flex flex-col items-center">
              <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Выберите дату</h2>
              <DateSelector selectedDate={selectedDate} onSelectDate={setSelectedDate} />
            </div>

            <div className="md:w-2/3 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4">
              <Tabs defaultValue="requests" className="w-full">
                <TabsList className={`flex w-full overflow-x-auto whitespace-nowrap no-scrollbar ${isAdmin(profile?.role) ? 'md:grid md:grid-cols-3' : 'md:grid md:grid-cols-2'}`}>
                  <TabsTrigger value="requests" className="flex-shrink-0">Заявка</TabsTrigger>
                  <TabsTrigger value="write_offs" className="flex-shrink-0">Списания</TabsTrigger>
                  {isAdmin(profile?.role) && (
                    <TabsTrigger value="manage_items" className="flex-shrink-0">Управление товарами</TabsTrigger>
                  )}
                </TabsList>
                <TabsContent value="requests" className="mt-4 space-y-6">
                  <MasterRequestForm selectedDate={selectedDate} onSuccess={handleFormSuccess} section="Хоз. товары" />
                  <RequestsTable selectedDate={selectedDate} refreshTrigger={refreshTrigger} section="Хоз. товары" />
                </TabsContent>
                <TabsContent value="write_offs" className="mt-4 space-y-6">
                  <MasterWriteOffForm selectedDate={selectedDate} onSuccess={handleFormSuccess} section="Хоз. товары" />
                  <WriteOffsTable selectedDate={selectedDate} refreshTrigger={refreshTrigger} section="Хоз. товары" />
                </TabsContent>
                {isAdmin(profile?.role) && (
                  <TabsContent value="manage_items" className="mt-4 space-y-6">
                    <MasterItemManagement onItemChange={handleFormSuccess} section="Хоз. товары" />
                  </TabsContent>
                )}
              </Tabs>
            </div>
          </div>
        )}
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Household;