// Genera supabase/seed.sql a partir de src/data/menu.ts (fuente única de la carta).
// Uso: npm run seed:generate. El seed es idempotente: actualiza por código y no borra
// filas que el panel haya creado. No contiene datos personales.
import { writeFileSync } from 'node:fs'
import { menuCategories, menuDishes } from '../src/data/menu.ts'

const codePattern = /^[a-z0-9]+(-[a-z0-9]+)*$/

function literal(value: string): string {
  return `'${value.replaceAll("'", "''")}'`
}

function checkCode(code: string, context: string): string {
  if (!codePattern.test(code) || code.length > 80) throw new Error(`Código no válido para ${context}: ${code}`)
  return literal(code)
}

export function buildMenuSeed(): string {
  const categories = menuCategories.map((category, index) =>
    `  (${checkCode(category.id, 'categoría')}, ${literal(category.name)}, ${index})`)
  const dishes = menuDishes.map((dish, index) =>
    `  (${checkCode(dish.id, 'plato')}, ${literal(dish.name)}, ${literal(dish.description)}, ${dish.available}, ${index})`)
  const presentations = menuDishes.flatMap((dish) => dish.presentations.map((option, index) =>
    `  (${literal(dish.id)}, ${checkCode(option.id, `presentación de ${dish.id}`)}, ${literal(option.name)}, ${option.priceInCents}, ${index})`))
  const links = menuDishes.flatMap((dish) => [dish.categoryId, ...(dish.additionalCategoryIds ?? [])]
    .map((categoryId, index) => `  (${literal(dish.id)}, ${literal(categoryId)}, ${index === 0}, ${index})`))

  return `-- Generado por scripts/generate-menu-seed.ts desde src/data/menu.ts. No editar a mano.
-- Carta de febrero de 2026: ${menuCategories.length} categorías, ${menuDishes.length} productos y ${presentations.length} presentaciones.
-- Requiere las migraciones de supabase/migrations. Idempotente: actualiza por código.

begin;

insert into public.menu_categories (code, name, sort_order) values
${categories.join(',\n')}
on conflict (code) do update set name = excluded.name, sort_order = excluded.sort_order;

insert into public.dishes (code, name, description, available, sort_order) values
${dishes.join(',\n')}
on conflict (code) do update set name = excluded.name, description = excluded.description,
  sort_order = excluded.sort_order;

insert into public.dish_presentations (dish_id, code, name, price_cents, sort_order)
select d.id, v.code, v.name, v.price_cents, v.sort_order
from (values
${presentations.join(',\n')}
) as v(dish_code, code, name, price_cents, sort_order)
join public.dishes d on d.code = v.dish_code
on conflict (dish_id, code) do update set name = excluded.name, price_cents = excluded.price_cents,
  sort_order = excluded.sort_order;

-- Vínculos: la categoría principal primero; las adicionales repiten el producto en otras secciones.
delete from public.dish_category_links l using public.dishes d
where l.dish_id = d.id and d.code in (${menuDishes.map((dish) => literal(dish.id)).join(', ')});

insert into public.dish_category_links (dish_id, category_id, is_primary, sort_order)
select d.id, c.id, v.is_primary, v.sort_order
from (values
${links.join(',\n')}
) as v(dish_code, category_code, is_primary, sort_order)
join public.dishes d on d.code = v.dish_code
join public.menu_categories c on c.code = v.category_code;

commit;
`
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const target = new URL('../supabase/seed.sql', import.meta.url)
  writeFileSync(target, buildMenuSeed())
  console.log(`Seed escrito en ${target.pathname}`)
}
