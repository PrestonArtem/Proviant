import React from 'react';
import { format, addDays, isSameDay, differenceInDays } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';

interface DateSelectorProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

const DateSelector: React.FC<DateSelectorProps> = ({ selectedDate, onSelectDate }) => {
  const today = new Date(); // Определяем 'сегодня' один раз для консистентности

  const dates = [];
  // Генерируем даты: 2 дня до, текущий день, 2 дня после ОТ ВЫБРАННОЙ ДАТЫ
  for (let i = -2; i <= 2; i++) {
    dates.push(addDays(selectedDate, i)); // Изменено: теперь даты генерируются относительно selectedDate
  }

  return (
    <div className="flex flex-col items-center w-full">
      {/* Горизонтальная лента дат */}
      <div className="flex overflow-x-auto w-full justify-center md:justify-start no-scrollbar border-y border-gray-200 dark:border-gray-700">
        {dates.map((date) => {
          const diff = Math.abs(differenceInDays(date, selectedDate));
          let opacityClass = 'opacity-100'; // По умолчанию 0% прозрачности (полностью непрозрачная)
          if (diff === 1) {
            opacityClass = 'opacity-50'; // 50% прозрачности
          } else if (diff === 2) {
            opacityClass = 'opacity-30'; // 70% прозрачности (крайние)
          }

          return (
            <div
              key={date.toISOString()}
              onClick={() => onSelectDate(date)}
              className={cn(
                "flex-shrink-0 flex flex-col items-center justify-center py-3 cursor-pointer transition-opacity duration-200",
                "min-w-[100px]", // Изменено: теперь минимальная ширина 100px
                isSameDay(date, selectedDate)
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-800 dark:bg-gray-800 dark:text-gray-200",
                opacityClass
              )}
            >
              <span className="block text-sm font-medium">
                {format(date, 'dd MMM', { locale: ru })}
              </span>
              <span className="block text-xs">
                {isSameDay(date, today) ? 'Сегодня' : format(date, 'EEE', { locale: ru })}
              </span>
            </div>
          );
        })}
      </div>

      {/* Кнопка для открытия календаря в Popover */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={"outline"}
            className={cn(
              "w-full justify-start text-left font-normal mt-4", // Изменено w-[280px] на w-full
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