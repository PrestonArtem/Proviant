import React from 'react';
import { format, addDays, isSameDay } from 'date-fns';
import { ru } from 'date-fns/locale'; // Импортируем русскую локаль
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react'; // Для иконки календаря

interface DateSelectorProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

const DateSelector: React.FC<DateSelectorProps> = ({ selectedDate, onSelectDate }) => {
  const dates = [];
  // Генерируем даты: 2 дня до, текущий день, 2 дня после
  for (let i = -2; i <= 2; i++) { // Изменено с -7 до 7 на -2 до 2
    dates.push(addDays(new Date(), i)); // Используем new Date() для генерации относительно сегодняшнего дня
  }

  return (
    <div className="flex flex-col items-center w-full">
      {/* Горизонтальный скроллируемый список дат */}
      <div className="flex overflow-x-auto pb-2 space-x-2 w-full justify-center md:justify-start no-scrollbar">
        {dates.map((date) => (
          <Button
            key={date.toISOString()}
            variant={isSameDay(date, selectedDate) ? 'default' : 'outline'}
            onClick={() => onSelectDate(date)}
            className={cn(
              "flex-shrink-0 px-4 py-2 rounded-full flex flex-col items-center justify-center",
              isSameDay(date, selectedDate) ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-white text-gray-800 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
            )}
          >
            <span className="block text-sm font-medium">
              {format(date, 'dd MMM', { locale: ru })}
            </span>
            <span className="block text-xs">
              {isSameDay(date, new Date()) ? 'Сегодня' : format(date, 'EEE', { locale: ru })}
            </span>
          </Button>
        ))}
      </div>

      {/* Кнопка для открытия календаря в Popover */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={"outline"}
            className={cn(
              "w-[280px] justify-start text-left font-normal mt-4",
              !selectedDate && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {selectedDate ? (
              format(selectedDate, "PPP", { locale: ru })
            ) : (
              <span>Выберите дату</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(date) => {
              if (date) {
                onSelectDate(date);
              }
            }}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default DateSelector;