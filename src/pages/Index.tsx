import React, { useState } from 'react';
import { MadeWithDyad } from "@/components/made-with-dyad";
import MasterItemManagement from '@/components/MasterItemManagement';
import MasterWriteOffForm from '@/components/MasterWriteOffForm';
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";

const Index = () => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const section = "Кухня"; // Устанавливаем раздел по умолчанию

  // Функция для обновления данных после изменения товаров или списаний
  const handleDataChange = () => {
    // В реальном приложении здесь можно было бы обновить данные,
    // например, перевызвать fetch-функции в дочерних компонентах
    console.log("Данные изменились, возможно, требуется обновление.");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">Управление запасами и списаниями</h1>
        <p className="text-xl text-gray-600 dark:text-gray-400">
          Добро пожаловать в ваше приложение для управления товарами и списаниями.
        </p>
      </div>

      <div className="w-full max-w-4xl space-y-8">
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md">
          <div className="mb-4 sm:mb-0 sm:mr-4">
            <span className="text-lg font-medium text-gray-900 dark:text-white">Выбранный раздел: </span>
            <span className="text-lg text-blue-600 dark:text-blue-400 font-semibold">{section}</span>
          </div>
          <div>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={"outline"}
                  className={cn(
                    "w-[240px] justify-start text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "PPP") : <span>Выберите дату</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <MasterItemManagement onItemChange={handleDataChange} section={section} />
        <MasterWriteOffForm selectedDate={selectedDate} onSuccess={handleDataChange} section={section} />
      </div>

      <MadeWithDyad />
    </div>
  );
};

export default Index;