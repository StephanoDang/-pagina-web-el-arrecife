import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  buildEventRow,
  createEventImagePath,
  eventPopupStorageKey,
  getEventStatus,
  mapRemoteEvents,
  markEventPopupSeen,
  pickCurrentEvent,
  shouldShowEventPopup,
  sortAdminEvents,
  validateAdminEventForm,
} from '../src/data/events.ts'

function event(id, startsOn, endsOn, active = true) {
  return { id, title: id, description: '', imagePath: '2026-12/a.webp', linkPath: null, startsOn, endsOn, active }
}

const validForm = { title: 'Noche de salsa', description: '', startsOn: '2026-12-20', endsOn: '2026-12-20', linkPath: '/reservas', active: true }

describe('estado del evento', () => {
  test('las fechas incluyen el primer y el último día', () => {
    const item = event('a', '2026-12-10', '2026-12-12')
    assert.equal(getEventStatus(item, '2026-12-09'), 'scheduled')
    assert.equal(getEventStatus(item, '2026-12-10'), 'visible')
    assert.equal(getEventStatus(item, '2026-12-12'), 'visible')
    assert.equal(getEventStatus(item, '2026-12-13'), 'ended')
    assert.equal(getEventStatus({ ...item, active: false }, '2026-12-11'), 'hidden')
  })

  test('se muestra el evento vigente que empezó más tarde', () => {
    const events = [event('largo', '2026-12-01', '2026-12-31'), event('nuevo', '2026-12-14', '2026-12-15'),
      event('futuro', '2026-12-20', '2026-12-20'), event('oculto', '2026-12-14', '2026-12-14', false)]
    assert.equal(pickCurrentEvent(events, '2026-12-14')?.id, 'nuevo')
    assert.equal(pickCurrentEvent(events, '2026-12-16')?.id, 'largo')
    assert.equal(pickCurrentEvent(events, '2027-01-01'), null)
  })

  test('el panel ordena: en la web, programados, terminados y ocultos', () => {
    const events = [event('terminado', '2026-11-01', '2026-11-02'), event('oculto', '2026-12-14', '2026-12-14', false),
      event('programado', '2026-12-20', '2026-12-20'), event('hoy', '2026-12-14', '2026-12-14')]
    assert.deepEqual(sortAdminEvents(events, '2026-12-14').map((item) => item.id), ['hoy', 'programado', 'terminado', 'oculto'])
  })
})

describe('ventana una vez por visita', () => {
  test('no vuelve a salir el mismo evento en la misma pestaña, pero sí uno nuevo', () => {
    const data = new Map()
    const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
    assert.equal(shouldShowEventPopup(storage, 'a'), true)
    markEventPopupSeen(storage, 'a')
    assert.equal(data.get(eventPopupStorageKey), 'a')
    assert.equal(shouldShowEventPopup(storage, 'a'), false)
    assert.equal(shouldShowEventPopup(storage, 'b'), true)
  })

  test('si el almacenamiento falla, la ventana sale y no rompe la página', () => {
    const broken = { getItem() { throw new Error('bloqueado') }, setItem() { throw new Error('bloqueado') } }
    assert.equal(shouldShowEventPopup(broken, 'a'), true)
    assert.doesNotThrow(() => markEventPopupSeen(broken, 'a'))
    assert.equal(shouldShowEventPopup(null, 'a'), true)
  })
})

describe('formulario del evento', () => {
  test('acepta un evento completo y arma la fila para Supabase', () => {
    assert.deepEqual(validateAdminEventForm(validForm, true), {})
    assert.deepEqual(buildEventRow({ ...validForm, title: '  Noche de salsa ', linkPath: '' }, '2026-12/x.webp'), {
      title: 'Noche de salsa', description: '', image_path: '2026-12/x.webp', link_path: null,
      starts_on: '2026-12-20', ends_on: '2026-12-20', active: true,
    })
  })

  test('pide nombre, afiche y fechas coherentes', () => {
    const errors = validateAdminEventForm({ ...validForm, title: '  ', endsOn: '2026-12-19' }, false)
    assert.ok(errors.title && errors.endsOn && errors.image)
    assert.ok(validateAdminEventForm({ ...validForm, startsOn: '2026-02-30' }, true).startsOn)
    assert.ok(validateAdminEventForm({ ...validForm, endsOn: '2028-01-01' }, true).endsOn)
    assert.ok(validateAdminEventForm({ ...validForm, linkPath: 'https://otro.sitio' }, true).linkPath)
  })

  test('solo acepta imágenes JPG, PNG o WebP', () => {
    assert.ok(validateAdminEventForm(validForm, true, { type: 'application/pdf', size: 1000 }).image)
    assert.ok(validateAdminEventForm(validForm, true, { type: 'image/jpeg', size: 30 * 1024 * 1024 }).image)
    assert.equal(validateAdminEventForm(validForm, true, { type: 'image/png', size: 8 * 1024 * 1024 }).image, undefined)
  })

  test('el nombre del afiche cumple el formato que exige la base de datos', () => {
    const path = createEventImagePath('webp', '2026-12-14', '3F2504E0-4F89-11D3-9A0C-0305E82C3301')
    assert.equal(path, '2026-12/3f2504e0-4f89-11d3-9a0c-0305e82c3301.webp')
    assert.match(path, /^[a-z0-9-]+\/[a-z0-9-]+\.(jpg|png|webp)$/)
  })
})

describe('filas del servicio', () => {
  test('descarta filas incompletas y enlaces que no son de la web', () => {
    const rows = [
      { id: '1', title: 'Salsa', description: null, image_path: '2026-12/a.webp', link_path: '/reservas', starts_on: '2026-12-14', ends_on: '2026-12-14', active: true },
      { id: '2', title: 'Sin afiche', image_path: '../x.exe', starts_on: '2026-12-14', ends_on: '2026-12-14' },
      { id: '3', title: 'Enlace raro', image_path: '2026-12/b.jpg', link_path: 'javascript:alert(1)', starts_on: '2026-12-14', ends_on: '2026-12-14', active: false },
      null,
    ]
    const events = mapRemoteEvents(rows)
    assert.deepEqual(events.map((item) => [item.id, item.linkPath, item.active, item.description]), [
      ['1', '/reservas', true, ''],
      ['3', null, false, ''],
    ])
    assert.deepEqual(mapRemoteEvents('nada'), [])
  })
})
