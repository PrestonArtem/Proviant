// @ts-ignore
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
// @ts-ignore
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const defaultMasterItems = [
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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { establishment_id } = await req.json();

    if (!establishment_id) {
      return new Response(JSON.stringify({ error: 'establishment_id is required' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    // Добавляем логирование переменных окружения
    console.log('SUPABASE_URL:', Deno.env.get('SUPABASE_URL'));
    console.log('SUPABASE_SERVICE_ROLE_KEY (first 5 chars):', (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '').substring(0, 5));


    const supabaseAdmin = createClient(
      // @ts-ignore
      Deno.env.get('SUPABASE_URL') ?? '',
      // @ts-ignore
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const itemsToInsert = defaultMasterItems.map(item => ({
      ...item,
      establishment_id: establishment_id,
    }));

    console.log('Attempting to upsert items:', JSON.stringify(itemsToInsert.slice(0, 5)));
    console.log('Total items to upsert:', itemsToInsert.length);

    // Используем upsert вместо insert
    const { error } = await supabaseAdmin
      .from('master_items')
      .upsert(itemsToInsert, { onConflict: 'item_name, establishment_id' }); // Указываем поля для конфликта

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