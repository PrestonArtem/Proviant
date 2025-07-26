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
  // Алкоголь (существующие)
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

  // Кофе и чай
  { item_name: 'Кофе зерновой', unit: 'кг', category: 'Кофе и чай' }, // Стандартизировано
  { item_name: 'Кофе молотый', unit: 'кг', category: 'Кофе и чай' },
  { item_name: 'Кофе растворимый', unit: 'кг', category: 'Кофе и чай' },
  { item_name: 'Чай чёрный', unit: 'пакет', category: 'Кофе и чай' },
  { item_name: 'Чай зелёный', unit: 'пакет', category: 'Кофе и чай' },
  { item_name: 'Чай фруктовый', unit: 'пакет', category: 'Кофе и чай' },
  { item_name: 'Матча', unit: 'г', category: 'Кофе и чай' },
  { item_name: 'Сироп для чая', unit: 'л', category: 'Кофе и чай' },

  // Молочные продукты и замены
  { item_name: 'Молоко', unit: 'л', category: 'Молочные продукты' },
  { item_name: 'Сливки', unit: 'л', category: 'Молочные продукты' },
  { item_name: 'Молоко безлактозное', unit: 'л', category: 'Молочные продукты' },
  { item_name: 'Растительное молоко (овсяное)', unit: 'л', category: 'Молочные продукты' },
  { item_name: 'Растительное молоко (миндальное)', unit: 'л', category: 'Молочные продукты' },
  { item_name: 'Растительное молоко (кокосовое)', unit: 'л', category: 'Молочные продукты' },
  { item_name: 'Молоко для кофе', unit: 'л', category: 'Молочные продукты' }, // Перенесено из "Прочее"

  // Сиропы и топпинги
  { item_name: 'Сироп ванильный', unit: 'л', category: 'Сиропы и топпинги' },
  { item_name: 'Сироп карамельный', unit: 'л', category: 'Сиропы и топпинги' },
  { item_name: 'Сироп клубничный', unit: 'л', category: 'Сиропы и топпинги' },
  { item_name: 'Сироп шоколадный', unit: 'л', category: 'Сиропы и топпинги' },
  { item_name: 'Сироп ореховый', unit: 'л', category: 'Сиропы и топпинги' },
  { item_name: 'Топпинг карамельный', unit: 'кг', category: 'Сиропы и топпинги' },
  { item_name: 'Топпинг шоколадный', unit: 'кг', category: 'Сиропы и топпинги' },
  { item_name: 'Топпинг ягодный', unit: 'кг', category: 'Сиропы и топпинги' },

  // Соки и напитки
  { item_name: 'Сок апельсиновый', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Сок яблочный', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Сок вишнёвый', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Сок томатный', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Морс клюквенный', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Лимонад', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Газированная вода', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Вода без газа', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Энергетики', unit: 'шт', category: 'Соки и напитки' },
  { item_name: 'Coca-Cola', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Fanta', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Sprite', unit: 'л', category: 'Соки и напитки' },
  { item_name: 'Чай (различные виды)', unit: 'пакет', category: 'Кофе и чай' }, // Стандартизировано и перенесено

  // Фрукты и добавки
  { item_name: 'Лимон', unit: 'шт', category: 'Фрукты и добавки' },
  { item_name: 'Лайм', unit: 'шт', category: 'Фрукты и добавки' },
  { item_name: 'Апельсин', unit: 'шт', category: 'Фрукты и добавки' },
  { item_name: 'Мята свежая', unit: 'пучок', category: 'Фрукты и добавки' },
  { item_name: 'Корица (палочки)', unit: 'г', category: 'Фрукты и добавки' },
  { item_name: 'Корица (молотая)', unit: 'г', category: 'Фрукты и добавки' },
  { item_name: 'Гвоздика', unit: 'г', category: 'Фрукты и добавки' },
  { item_name: 'Имбирь свежий', unit: 'кг', category: 'Фрукты и добавки' },
  { item_name: 'Сахар', unit: 'кг', category: 'Фрукты и добавки' },
  { item_name: 'Сахар тростниковый', unit: 'кг', category: 'Фрукты и добавки' },
  { item_name: 'Сахар в саше', unit: 'шт', category: 'Фрукты и добавки' },
  { item_name: 'Мёд', unit: 'кг', category: 'Фрукты и добавки' },
  { item_name: 'Ваниль', unit: 'г', category: 'Фрукты и добавки' },
  { item_name: 'Шоколад тёртый/в каплях', unit: 'кг', category: 'Фрукты и добавки' },
  { item_name: 'Взбитые сливки', unit: 'баллон', category: 'Фрукты и добавки' },
  { item_name: 'Лёд кубиками', unit: 'кг', category: 'Фрукты и добавки' },
  { item_name: 'Лёд дроблёный', unit: 'кг', category: 'Фрукты и добавки' },

  // Расходники и инвентарь (перенесены из "Прочее" и добавлены новые)
  { item_name: 'Трубочки для коктейлей', unit: 'упак', category: 'Расходники' },
  { item_name: 'Салфетки барные', unit: 'упак', category: 'Расходники' },
  { item_name: 'Бокалы для вина', unit: 'шт', category: 'Посуда' },
  { item_name: 'Стаканы для коктейлей', unit: 'шт', category: 'Посуда' },
  { item_name: 'Шейкер', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Джиггер', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Сахар порционный', unit: 'шт', category: 'Прочее' }, // Оставлено в "Прочее"
];

const defaultHouseholdItems = [
  // Уборка и чистящие средства
  { item_name: 'Универсальное моющее средство', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Средство для мытья посуды', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Средство для полов', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Средство для стекла', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Санитарный гель/дезсредство', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Средство для туалета', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Отбеливатель', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Жидкость для прочистки труб', unit: 'л', category: 'Чистящие средства' },
  { item_name: 'Жидкое мыло', unit: 'л', category: 'Гигиена' },
  { item_name: 'Антисептик', unit: 'л', category: 'Гигиена' },

  // Моющие и расходные материалы
  { item_name: 'Губки для посуды', unit: 'шт', category: 'Расходники' },
  { item_name: 'Салфетки вискозные', unit: 'шт', category: 'Расходники' },
  { item_name: 'Тряпки для пола', unit: 'шт', category: 'Расходники' },
  { item_name: 'Мопы/насадки для швабр', unit: 'шт', category: 'Расходники' },
  { item_name: 'Перчатки резиновые', unit: 'пара', category: 'Расходники' },
  { item_name: 'Перчатки одноразовые', unit: 'упак', category: 'Расходники' },
  { item_name: 'Пакеты для мусора', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Плёнка пищевая', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Фольга алюминиевая', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Бумага пергаментная', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Бумажные полотенца', unit: 'рулон', category: 'Расходники' },
  { item_name: 'Туалетная бумага', unit: 'рулон', category: 'Гигиена' },
  { item_name: 'Салфетки бумажные', unit: 'упак', category: 'Расходники' },
  { item_name: 'Скотч малярный/пищевой', unit: 'шт', category: 'Расходники' },
  { item_name: 'Одноразовые контейнеры', unit: 'шт', category: 'Расходники' },

  // Инвентарь и оборудование
  { item_name: 'Вёдра', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Швабра', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Щётка с совком', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Совок напольный', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Ершики для унитаза', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Сито для слива', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Лотки для сушки посуды', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Контейнеры пластиковые', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Мешки для белья/тряпок', unit: 'шт', category: 'Инвентарь' },
  { item_name: 'Запасные мешки для ведра', unit: 'шт', category: 'Инвентарь' },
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
        section: 'Кухня',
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

    console.log('Items to be upserted:', JSON.stringify(itemsToInsert.slice(0, 10))); // Log first 10 items for brevity
    console.log('Total items to upsert:', itemsToInsert.length);

    const { error } = await supabaseAdmin
      .from('master_items')
      .upsert(itemsToInsert, { onConflict: 'item_name, establishment_id, section' });

    if (error) {
      console.error('Supabase upsert error details (from Edge Function):', error);
      // Ensure the response body is always a JSON object with clear keys
      return new Response(JSON.stringify({
        status: 'error',
        message: error.message || 'Unknown database error',
        code: error.code || 'DB_ERROR',
        details: error.details || 'No specific details provided by database.',
        hint: error.hint || 'No hint provided.',
        fullSupabaseError: JSON.stringify(error) // Stringify the full error object
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500, // Always return 500 for database errors
      });
    }

    return new Response(JSON.stringify({ message: 'Master items seeded successfully' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    console.error('Unexpected error in seed-master-items Edge Function (catch block):', error);
    // Ensure the response body is always a JSON object with clear keys
    return new Response(JSON.stringify({
      status: 'error',
      message: error.message || 'Unknown error in Edge Function',
      code: 'UNEXPECTED_ERROR',
      details: error.stack || 'No stack trace available.',
      fullError: JSON.stringify(error)
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500, // Always return 500 for unexpected errors
    });
  }
});