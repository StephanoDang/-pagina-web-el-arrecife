import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  clearPendingReservation, loadPendingReservation, parsePendingReservation,
  RESERVATION_PENDING_KEY, savePendingReservation,
} from '../src/data/reservationPending.ts'

function memoryStorage() {
  const data = new Map()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value) },
    removeItem: (key) => { data.delete(key) },
  }
}

const request = {
  requestId: '3f6c2a1e-8b4d-4c7a-9e21-5d0b7a6f9c12',
  name: 'Cliente de Prueba',
  phone: '+51 987 654 321',
  date: '2026-12-20',
  time: '13:30',
  people: 4,
}

test('la solicitud pendiente sobrevive a una recarga con el mismo identificador', () => {
  const storage = memoryStorage()
  assert.equal(savePendingReservation(request, storage), true)
  assert.deepEqual(loadPendingReservation(storage), request)
})

test('al confirmarse la recepción se borra', () => {
  const storage = memoryStorage()
  savePendingReservation(request, storage)
  clearPendingReservation(storage)
  assert.equal(storage.data.has(RESERVATION_PENDING_KEY), false)
  assert.equal(loadPendingReservation(storage), null)
})

test('datos alterados o incompletos se ignoran', () => {
  const variants = [
    'no es json',
    JSON.stringify({ ...request }),
    JSON.stringify({ version: 1, ...request, requestId: 'abc' }),
    JSON.stringify({ version: 1, ...request, name: '  ' }),
    JSON.stringify({ version: 1, ...request, phone: '12' }),
    JSON.stringify({ version: 1, ...request, date: '20/12/2026' }),
    JSON.stringify({ version: 1, ...request, time: '25:00' }),
    JSON.stringify({ version: 1, ...request, people: 0 }),
    JSON.stringify({ version: 1, ...request, people: 2.5 }),
  ]
  for (const raw of variants) assert.equal(parsePendingReservation(raw), null, raw)
})

test('sin acceso al almacenamiento no falla', () => {
  const blocked = {
    getItem: () => { throw new Error('SecurityError') },
    setItem: () => { throw new Error('QuotaExceededError') },
    removeItem: () => { throw new Error('SecurityError') },
  }
  assert.equal(loadPendingReservation(blocked), null)
  assert.equal(savePendingReservation(request, blocked), false)
  assert.doesNotThrow(() => clearPendingReservation(blocked))
  assert.equal(loadPendingReservation(null), null)
})
