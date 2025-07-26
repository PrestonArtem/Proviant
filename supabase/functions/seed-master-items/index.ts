// @ts-ignore
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const defaultKitchenItems = [
  { item_name: 'Мука пшеничная', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Сахар-песок', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Соль', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Рис', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Гречка', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Макароны', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Овсяные хлопья', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Манка', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Кукурузная крупа', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Панировочные сухари', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Крахмал', unit: 'кг', category: 'Бакалея' },
  { item_name: 'Дрожжи сухие', unit: 'г', category: 'Бакалея' },
  { item_name: 'Сода пищевая', unit: 'г', category: 'Бакалея' },
  { item_name: 'Разрыхлитель', unit: 'г', category: 'Бакалея' },

  { item_name: 'Молоко', unit: 'л', category: 'Молочная продукция' },
  { item_name: 'Сливки', unit: 'л', category: 'Молочная продукция' },
  { item_name: 'Сметана', unit: 'кг', category: 'Молочная продукция' },
  { item_name: 'Творог', unit: 'кг', category: 'Молочная продукция' },
  { item_name: 'Сыр твёрдый', unit: 'кг', category: 'Молочная продукция' },
  { item_name: 'Масло сливочное', unit: 'кг', category: 'Молочная продукция' },
  { item_name: 'Масло топлёное', unit: 'кг', category: 'Молочная продукция' },
  { item_name: 'Сыр плавленый', unit: 'кг', category: 'Молочная продукция' },
  { item_name: 'Кефир', unit: 'л', category: 'Молочная продукция' },

  { item_name: 'Куриное филе', unit: 'кг', category: 'Мясо и птица' },
  { item_name: 'Окорочка куриные', unit: 'кг', category: 'Мясо и птица' },
  { item_name: 'Фарш мясной', unit: 'кг', category: 'Мясо и птица' },
  { item_name: 'Говядина', unit: 'кг', category: 'Мясо и птица' },
  { item_name: 'Свинина', unit: 'кг', category: 'Мясо и птица' },
  { item_name: 'Колбаса варёная', unit: 'кг', category: 'Мясо и птица' },
  { item_name: 'Сосиски', unit: 'кг', category: 'Мясо и птица' },
  { item_name: 'Бекон', unit: 'кг', category: 'Мясо и птица' },
  { item_name: 'Ветчина', unit: 'кг', category: 'Мясо и птица' },

  { item_name: 'Филе трески/хека', unit: 'кг', category: 'Рыба и морепродукты' },
  { item_name: 'Красная рыба', unit: 'кг', category: 'Рыба и морепродукты' },
  { item_name: 'Консервы рыбные', unit: 'шт', category: 'Рыба и морепродукты' },
  { item_name: 'Кальмары', unit: 'кг', category: 'Рыба и морепродукты' },
  { item_name: 'Креветки', unit: 'кг', category: 'Рыба и морепродукты' },

  { item_name: 'Картофель', unit: 'кг', category: 'Овощи' },
  { item_name: 'Морковь', unit: 'кг', category: 'Овощи' },
  { item_name: 'Лук репчатый', unit: 'кг', category: 'Овощи' },
  { item_name: 'Лук зелёный', unit: 'пучок', category: 'Овощи' },
  { item_name: 'Чеснок', unit: 'головка', category: 'Овощи' },
  { item_name: 'Свекла', unit: 'кг', category: 'Овощи' },
  { item_name: 'Капуста белокочанная', unit: 'кг', category: 'Овощи' },
  { item_name: 'Капуста пекинская', unit: 'кг', category: 'Овощи' },
  { item_name: 'Огурцы свежие', unit: 'кг', category: 'Овощи' },
  { item_name: 'Помидоры свежие', unit: 'кг', category: 'Овощи' },
  { item_name: 'Перец болгарский', unit: 'кг', category: 'Овощи' },
  { item_name: 'Кабачки/цуккини', unit: 'кг', category: 'Овощи' },
  { item_name: 'Баклажаны', unit: 'кг', category: 'Овощи' },

  { item_name: 'Укроп', unit: 'пучок', category: 'Зелень и пряности' },
  { item_name: 'Петрушка', unit: 'пучок', category: 'Зелень и пряности' },
  { item_name: 'Кинза', unit: 'пучок', category: 'Зелень и пряности' },
  { item_name: 'Лавровый лист', unit: 'упак', category: 'Зелень и пряности' },
  { item_name: 'Перец чёрный молотый', unit: 'г', category: 'Зелень и пряности' },
  { item_name: 'Перец горошком', unit: 'г', category: 'Зелень и пряности' },
  { item_name: 'Смесь перцев', unit: 'г', category: 'Зелень и пряности' },
  { item_name: 'Куркума', unit: 'г', category: 'Зелень и пряности' },
  { item_name: 'Паприка', unit: 'г', category: 'Зелень и пряности' },
  { item_name: 'Карри', unit: 'г', category: 'Зелень и пряности' },
  { item_name: 'Итальянские травы', unit: 'г', category: 'Зелень и пряности' },
  { item_name: 'Базилик сушёный', unit: 'г', category: 'Зелень и пряности' },

  { item_name: 'Яйца куриные', unit: 'шт', category: 'Яйца и продукты из них' },
  { item_name: 'Яйцо перепелиное', unit: 'шт', category: 'Яйца и продукты из них' },
  { item_name: 'Белок/желток', unit: 'кг', category: 'Яйца и продукты из них' },

  { item_name: 'Масло подсолнечное', unit: 'л', category: 'Масла, уксусы, соусы' },
  { item_name: 'Масло оливковое', unit: 'л', category: 'Масла, уксусы, соусы' },
  { item_name: 'Уксус 9%', unit: 'л', category: 'Масла, уксусы, соусы' },
  { item_name: 'Соевый соус', unit: 'л', category: 'Масла, уксусы, соусы' },
  { item_name: 'Томатная паста', unit: 'кг', category: 'Масла, уксусы, соусы' },
  { item_name: 'Майонез', unit: 'кг', category: 'Масла, уксусы, соусы' },
  { item_name: 'Кетчуп', unit: 'кг', category: 'Масла, уксусы, соусы' },
  { item_name: 'Горчица', unit: 'кг', category: 'Масла, уксусы, соусы' },

  { item_name: 'Хлеб белый', unit: 'шт', category: 'Хлеб и хлебобулочные' },
  { item_name: 'Хлеб ржаной', unit: 'шт', category: 'Хлеб и хлебобулочные' },
  { item_name: 'Булочки для бургеров', unit: 'шт', category: 'Хлеб и хлебобулочные' },

  { item_name: 'Сухари', unit: 'упак', category: 'Прочее' },
  { item_name: 'Семечки', unit: 'кг', category: 'Прочее' },
  { item_name: 'Орехи', unit: 'кг', category: 'Прочее' },
  { item_name: 'Сахарная пудра', unit: 'кг', category: 'Прочее' },
  { item_name: 'Ванилин', unit: 'г', category: 'Прочее' },
  { item_name: 'Какао-порошок', unit: 'кг', category: 'Прочее' },

  { item_name: 'Шоколад', unit: 'кг', category: 'Сладкое / десерты' },
  { item_name: 'Сгущёнка', unit: 'банка', category: 'Сладкое / десерты' },
  { item_name: 'Варенье', unit: 'кг', category: 'Сладкое / десерты' },
  { item_name: 'Мёд', unit: 'кг', category: 'Сладкое / десерты' },
];

const defaultBarItems = [
  { item_name: 'Пиво светлое', unit: 'л', category: 'Алкоголь' },
  { item_name: 'Пиво темное', unit: 'л', category: 'Алкоголь' },
  { item_name: 'Вино красное', unit: 'бут', category: 'Алкоголь' },
  { item_name: 'Вино белое', unit: 'бут', category: 'Алкоголь' },
  { item_name: 'Водка', unit: 'л', category: 'Алкоголь' },
  { item_name: 'Виски', unit: 'л', category: 'Алкоголь' },
  { item_name: 'Ром', unit: 'л', category: 'Алкоголь' },
  { item_name: 'Джин', unit: 'л', category: 'Алкоголь' },
  { item_name: 'Текила', unit: 'л', category: 'Алкоголь' },
  { item_name: 'Ликер', unit: 'л', category: 'Алкоголь' },
  { item_name: 'Сиропы для коктейлей', unit: 'л', category: 'Напитки' },
  { item_name: 'Соки', unit: 'л', category: 'Напитки' },
  { item_name: 'Газированные напитки', unit: 'л', category: 'Напитки' },
  { item_name: 'Лимоны', unit: 'шт', category: 'Фрукты/Овощи' },
  { item_name: 'Лаймы', unit: 'шт', category: 'Фрукты/Овощи' },
  { item_name: 'Мята', unit: 'пучок', category: 'Зелень' },
  { item_name: 'Лед', unit: 'кг', category: 'Прочее' },
  { item_name: 'Кофе зерновой', unit: 'кг', category: 'Напитки' },
  { item_name: 'Чай', unit: 'пакет', category: 'Напитки' },
  { item_name: 'Молоко для кофе', unit: 'л', category: 'Молочная продукция' },
  { item_name: 'Сахар порционный', unit: 'шт', category: 'Прочее' },
  { item_name: 'Трубочки для коктейлей', unit: 'упак', category: 'Расходники' },
  { item_name: 'Салфетки барные', unit: 'упак', category: 'Расходники' },
  { item_name: 'Бокалы для вина', unit: 'шт', category: 'Посуда' },
  { item_name: 'Стаканы для коктейлей', unit: 'шт', category: 'Посуда' },
  { item_name: 'Шейкер', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Джиггер', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Мороженое', unit: 'кг', category: 'Десерты' },
  { item_name: 'Топпинги', unit: 'л', category: 'Десерты' },
  { item_name: 'Сиропы для кофе', unit: 'л', category: 'Напитки' },
  { item_name: 'Какао-порошок', unit: 'кг', category: 'Напитки' },
  { item_name: 'Сливки для кофе', unit: 'л', category: 'Молочная продукция' },
  { item_name: 'Лимонад', unit: 'л', category: 'Напитки' },
  { item_name: 'Энергетические напитки', unit: 'шт', category: 'Напитки' },
  { item_name: 'Оливки', unit: 'банка', category: 'Закуски' },
  { item_name: 'Чипсы', unit: 'пачка', category: 'Закуски' },
  { item_name: 'Орешки', unit: 'пачка', category: 'Закуски' },
];

const defaultHouseholdItems = [
  { item_name: 'Моющее средство для посуды', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Губки для посуды', unit: 'шт', category: 'Расходники' },
  { item_name: 'Полотенца бумажные', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Мусорные пакеты', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Средство для мытья полов', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Салфетки для уборки', unit: 'шт', category: 'Расходники' },
  { item_name: 'Перчатки резиновые', unit: 'пара', category: 'Расходники' },
  { item_name: 'Мыло для рук', unit: 'л', category: 'Гигиена' },
  { item_name: 'Туалетная бумага', unit: 'рулон', category: 'Гигиена' },
  { item_name: 'Освежитель воздуха', unit: 'шт', category: 'Прочее' },
  { item_name: 'Лампочки', unit: 'шт', category: 'Электрика' },
  { item_name: 'Батарейки', unit: 'шт', category: 'Электрика' },
  { item_name: 'Мешки для мусора', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Чистящее средство для стекол', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Дезинфицирующее средство', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Веник', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Совок', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Швабра', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Ведро', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Пакеты для продуктов', unit: 'упак', category: 'Расходники' },
  { item_name: 'Фольга', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Пищевая пленка', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Бумага для выпечки', unit: 'рулон', category: 'Расходники' },
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { establishment_id, sections } = await req.json();

    if (!establishment_id || !sections || !Array.isArray(sections) || sections.length === 0) {
      return new Response(JSON.stringify({ error: 'establishment_id and sections array are required' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const supabaseAdmin = createClient(
      // @ts-ignore
      Deno.env.get('SUPABASE_URL') ?? '',
      // @ts-ignore
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    let itemsToInsert: any[] = [];

    if (sections.includes('Кухня')) {
      itemsToInsert = itemsToInsert.concat(defaultKitchenItems.map(item => ({
        ...item,
        establishment_id: establishment_id,
        section: 'Кухня', // Исправлено на полное название
      })));
    }
    if (sections.includes('Бар')) {
      itemsToInsert = itemsToInsert.concat(defaultBarItems.map(item => ({
        ...item,
        establishment_id: establishment_id,
        section: 'Бар',
      })));
    }
    if (sections.includes('Хоз. товары')) {
      itemsToInsert = itemsToInsert.concat(defaultHouseholdItems.map(item => ({
        ...item,
        establishment_id: establishment_id,
        section: 'Хоз. товары',
      })));
    }

    if (itemsToInsert.length === 0) {
      return new Response(JSON.stringify({ message: 'No items to insert for selected sections.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    console.log('Attempting to upsert items:', JSON.stringify(itemsToInsert.slice(0, 5)));
    console.log('Total items to upsert:', itemsToInsert.length);

    const { error } = await supabaseAdmin
      .from('master_items')
      .upsert(itemsToInsert, { onConflict: 'item_name, establishment_id, section' }); // Указываем все поля для конфликта

    if (error) {
      console.error('Error seeding master items:', error);
      const errorMessage = error.message || 'Unknown database error';
      const errorDetails = error.details || 'No specific details provided by database.';
      const errorCode = error.code || 'N/A';
      const errorHint = error.hint || 'No hint provided.';

      return new Response(JSON.stringify({ 
        error: errorMessage, 
        code: errorCode,
        details: errorDetails,
        hint: errorHint,
        fullError: JSON.stringify(error)
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ message: 'Master items seeded successfully' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    console.error('Unexpected error in seed-master-items:', error);
    return new Response(JSON.stringify({ error: error.message || 'Unknown error', details: JSON.stringify(error) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});