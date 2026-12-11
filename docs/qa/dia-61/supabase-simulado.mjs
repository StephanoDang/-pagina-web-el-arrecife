// Supabase simulado para las revisiones de QA de los días 61 y 62 (panel administrativo).
// Intercepta con Playwright todas las peticiones a *.supabase.co: ninguna llega al proyecto
// real. Sesión de administrador ficticia y datos ficticios (pedidos, reservas y la carta de
// src/data/menu.ts), con estado en memoria para que los cambios se vean al recargar la lista.
import { menuDishes } from '../../../src/data/menu.ts'

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')

function fakeJwt(user) {
  const now = Math.floor(Date.now() / 1000)
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    sub: user.id, aud: 'authenticated', role: 'authenticated', email: user.email,
    app_metadata: user.app_metadata, iat: now, exp: now + 3600,
  })}.firma-de-prueba`
}

function limaIso(daysFromToday, hhmm) {
  const day = new Date(Date.now() + daysFromToday * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
  return { date: day, iso: `${day}T${hhmm}:00-05:00` }
}

export function createFakeSupabase() {
  const user = {
    id: '00000000-0000-4000-8000-0000000000ad', aud: 'authenticated', role: 'authenticated',
    email: 'admin.prueba@example.com', app_metadata: { provider: 'email', role: 'admin' }, user_metadata: {},
    created_at: '2026-12-01T00:00:00Z',
  }
  const dishes = menuDishes.map((dish, index) => ({
    code: dish.id, name: dish.name, description: dish.description, available: dish.available, sort_order: index,
    categoryId: dish.categoryId, additional: dish.additionalCategoryIds ?? [],
    presentations: dish.presentations.map((p, i) => ({ code: p.id, name: p.name, price_cents: p.priceInCents, sort_order: i })),
  }))
  const item = (id, dish_name, presentation_name, quantity, unit_price_cents) => ({ id, dish_name, presentation_name, quantity, unit_price_cents })
  const orders = [
    { id: '1a2b3c4d-0000-4000-8000-000000000001', received_at: limaIso(0, '12:05').iso, customer_name: 'Rosa Quispe Huamán', phone: '987654321', delivery_method: 'delivery', delivery_address: 'Av. Túpac Amaru 1234, Comas (frente al parque)', status: 'pending', total_cents: 9600, order_items: [item(1, 'Cebiche Clásico', 'Personal', 2, 3000), item(2, 'Chicha Morada', 'Jarra', 1, 3600)] },
    { id: '2b3c4d5e-0000-4000-8000-000000000002', received_at: limaIso(0, '12:40').iso, customer_name: 'Luis Mendoza', phone: '912345678', delivery_method: 'pickup', delivery_address: null, status: 'pending', total_cents: 4800, order_items: [item(3, 'Jalea Arrecife', 'Fuente', 1, 4800)] },
    { id: '3c4d5e6f-0000-4000-8000-000000000003', received_at: limaIso(0, '11:20').iso, customer_name: 'María Fernanda Torres Villanueva', phone: '955111222', delivery_method: 'delivery', delivery_address: 'Jr. Los Pinos 456, Comas', status: 'preparing', total_cents: 15400, order_items: [item(4, 'Arroz con Mariscos', 'Personal', 3, 3800), item(5, 'Leche de Tigre', 'Vaso', 2, 2000)] },
    { id: '4d5e6f70-0000-4000-8000-000000000004', received_at: limaIso(-1, '13:10').iso, customer_name: 'Carlos Ríos', phone: '944333444', delivery_method: 'pickup', delivery_address: null, status: 'delivered', total_cents: 3000, order_items: [item(6, 'Cebiche Clásico', 'Personal', 1, 3000)] },
  ]
  const reservations = [
    { id: '5e6f7081-0000-4000-8000-000000000005', visit_date: limaIso(1, '00:00').date, visit_time: '13:00:00', customer_name: 'Ana Lucía Paredes', phone: '987000111', people: 4, status: 'pending' },
    { id: '6f708192-0000-4000-8000-000000000006', visit_date: limaIso(1, '00:00').date, visit_time: '14:30:00', customer_name: 'Jorge Salazar', phone: '987000222', people: 8, status: 'pending' },
    { id: '708192a3-0000-4000-8000-000000000007', visit_date: limaIso(2, '00:00').date, visit_time: '12:00:00', customer_name: 'Patricia Gómez', phone: '987000333', people: 2, status: 'confirmed' },
    { id: '8192a3b4-0000-4000-8000-000000000008', visit_date: limaIso(3, '00:00').date, visit_time: '16:00:00', customer_name: 'Diego Castillo', phone: '987000444', people: 10, status: 'cancelled' },
  ]
  const requests = []

  const dishRow = (d) => ({
    code: d.code, name: d.name, description: d.description, available: d.available, sort_order: d.sort_order,
    dish_category_links: [d.categoryId, ...d.additional].map((code, i) => ({ is_primary: i === 0, sort_order: i, menu_categories: { code } })),
    dish_presentations: d.presentations,
  })

  // Filtros PostgREST que usa la web: col=eq.valor y col=in.(a,b).
  function matches(row, params) {
    for (const [key, raw] of params) {
      if (['select', 'order', 'limit'].includes(key)) continue
      if (raw.startsWith('eq.') && String(row[key]) !== raw.slice(3)) return false
      if (raw.startsWith('in.(') && !raw.slice(4, -1).split(',').includes(String(row[key]))) return false
    }
    return true
  }

  async function handle(route) {
    const request = route.request()
    const url = new URL(request.url())
    const method = request.method()
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    requests.push(`${method} ${url.pathname}`)

    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
    if (url.pathname === '/auth/v1/token') {
      const body = request.postDataJSON() ?? {}
      if (body.password !== 'prueba-qa') return json(400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
      const access = fakeJwt(user)
      return json(200, { access_token: access, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'refresco-de-prueba', user })
    }
    if (url.pathname === '/auth/v1/user') return json(200, user)
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204 })

    const table = url.pathname.replace('/rest/v1/', '')
    const params = [...url.searchParams]
    if (table === 'dishes' && method === 'GET') return json(200, dishes.map(dishRow))
    if (table === 'dishes' && method === 'PATCH') {
      const changes = request.postDataJSON()
      const hit = dishes.filter((d) => matches(d, params))
      hit.forEach((d) => Object.assign(d, changes))
      return json(200, hit.map((d) => ({ code: d.code })))
    }
    if (table === 'rpc/admin_save_dish') {
      const a = request.postDataJSON()
      let dish = dishes.find((d) => d.code === a.p_code)
      if (!dish && a.p_create) {
        dish = { code: a.p_code, available: true, sort_order: dishes.length, additional: [], presentations: [{ code: 'unica', name: 'Única', price_cents: a.p_price_cents, sort_order: 0 }] }
        dishes.push(dish)
      }
      Object.assign(dish, { name: a.p_name, description: a.p_description, categoryId: a.p_category_code })
      dish.presentations[0].price_cents = a.p_price_cents
      return json(200, null)
    }
    const collections = { orders, reservations }
    if (collections[table] && method === 'GET') return json(200, collections[table].filter((row) => matches(row, params)))
    if (collections[table] && method === 'PATCH') {
      const changes = request.postDataJSON()
      const hit = collections[table].filter((row) => matches(row, params))
      hit.forEach((row) => Object.assign(row, changes))
      return json(200, hit.map((row) => ({ id: row.id })))
    }
    if (method === 'GET') return json(200, [])
    return json(404, { message: `Simulación sin ruta para ${method} ${url.pathname}` })
  }

  return {
    requests,
    state: { dishes, orders, reservations },
    install: (context) => context.route(/^https:\/\/[a-z0-9-]+\.supabase\.co\//, handle),
    credentials: { email: user.email, password: 'prueba-qa' },
  }
}
