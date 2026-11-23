// Exporta la carta de src/data/menu.ts como datos iniciales del backend.
// Uso: node --experimental-strip-types scripts/export-menu-seed.mjs
import { writeFile } from 'node:fs/promises'
import { menuCategories, menuDishes } from '../src/data/menu.ts'

const seed = {
  source: 'src/data/menu.ts',
  categories: menuCategories.map((category, index) => ({ code: category.id, name: category.name, sortOrder: index })),
  dishes: menuDishes.map((dish, index) => ({
    code: dish.id,
    categoryCode: dish.categoryId,
    additionalCategoryCodes: dish.additionalCategoryIds ?? [],
    name: dish.name,
    description: dish.description,
    available: dish.available,
    sortOrder: index,
    presentations: dish.presentations.map((presentation, order) => ({
      code: presentation.id, name: presentation.name, priceInCents: presentation.priceInCents, sortOrder: order,
    })),
  })),
}

const target = new URL('../backend/src/ElArrecife.Api/Data/Seed/menu.json', import.meta.url)
await writeFile(target, `${JSON.stringify(seed, null, 2)}\n`)
const presentations = seed.dishes.reduce((total, dish) => total + dish.presentations.length, 0)
console.log(`categorías ${seed.categories.length}, platos ${seed.dishes.length}, presentaciones ${presentations}`)
