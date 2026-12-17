import assert from 'node:assert/strict'
import test from 'node:test'
import { groupStaff, mapRemoteStaff, resolveStaffAccess, validateStaffPassword, validateStaffSignup } from '../src/data/staff.ts'
import { parseAuthRedirect } from '../src/context/authRedirect.ts'

const valid = { fullName: 'Ana Torres', phone: '+51 987 654 321', email: 'ana@example.com', password: 'cebiche2026', confirmPassword: 'cebiche2026', requestedRole: 'staff' }

test('el registro válido no tiene errores', () => {
  assert.deepEqual(validateStaffSignup(valid), {})
  assert.deepEqual(validateStaffSignup({ ...valid, requestedRole: 'manager', phone: '(01) 525-3571' }), {})
})

test('el registro pide todos los datos básicos', () => {
  const errors = validateStaffSignup({ fullName: ' A ', phone: '', email: '', password: '', confirmPassword: '', requestedRole: '' })
  assert.deepEqual(Object.keys(errors).sort(), ['confirmPassword', 'email', 'fullName', 'password', 'phone', 'requestedRole'])
})

test('valida correo, teléfono, contraseña segura y que coincidan', () => {
  assert.match(validateStaffSignup({ ...valid, email: 'ana@correo' }).email, /correo válido/)
  assert.match(validateStaffSignup({ ...valid, phone: '12345' }).phone, /7 a 15/)
  assert.match(validateStaffSignup({ ...valid, phone: 'llámame' }).phone, /válido/)
  assert.match(validateStaffPassword('corta1'), /8 caracteres/)
  assert.match(validateStaffPassword('solamenteletras'), /letras y números/)
  assert.match(validateStaffPassword('12345678'), /letras y números/)
  assert.match(validateStaffPassword('a1'.repeat(37)), /72/)
  assert.match(validateStaffSignup({ ...valid, confirmPassword: 'cebiche2025' }).confirmPassword, /no coinciden/)
})

test('el acceso aprobado da el tipo de cuenta; el resto no entra', () => {
  assert.deepEqual(resolveStaffAccess({ ok: true, data: { status: 'approved', role: 'staff', full_name: 'Luis' } }, null), { status: 'approved', role: 'staff', fullName: 'Luis' })
  assert.deepEqual(resolveStaffAccess({ ok: true, data: { status: 'pending', role: null, full_name: 'Ana' } }, null), { status: 'pending', role: null, fullName: 'Ana' })
  assert.equal(resolveStaffAccess({ ok: true, data: { status: 'approved', role: 'admin' } }, null).status, 'none')
  assert.equal(resolveStaffAccess({ ok: true, data: null }, null).status, 'none')
})

test('si la función aún no existe, solo la cuenta admin de Supabase entra (como gerente)', () => {
  assert.deepEqual(resolveStaffAccess({ ok: false }, { email: 'g@example.com', app_metadata: { role: 'admin' } }), { status: 'approved', role: 'manager', fullName: 'g@example.com' })
  assert.equal(resolveStaffAccess({ ok: false }, { user_metadata: { role: 'admin' } }).status, 'none')
  assert.equal(resolveStaffAccess({ ok: false }, null).status, 'none')
})

test('el equipo se agrupa en pendientes, con acceso y sin acceso', () => {
  const members = mapRemoteStaff([
    { user_id: '1', full_name: 'Zoe', email: 'z@x.pe', requested_role: 'staff', status: 'pending', created_at: '2026-12-17T10:00:00Z' },
    { user_id: '2', full_name: 'Ana', email: 'a@x.pe', requested_role: 'manager', status: 'pending', created_at: '2026-12-16T10:00:00Z' },
    { user_id: '3', full_name: 'Bruno', role: 'staff', requested_role: 'staff', status: 'approved' },
    { user_id: '4', full_name: 'Carla', role: 'manager', requested_role: 'manager', status: 'approved' },
    { user_id: '5', full_name: 'Dino', requested_role: 'otro', status: 'rejected' },
    { full_name: 'sin id' },
  ])
  assert.equal(members.length, 5)
  assert.equal(members.find((m) => m.userId === '5').requestedRole, 'staff')
  const groups = groupStaff(members)
  assert.deepEqual(groups.pending.map((m) => m.fullName), ['Ana', 'Zoe'])
  assert.deepEqual(groups.active.map((m) => m.fullName), ['Carla', 'Bruno'])
  assert.deepEqual(groups.inactive.map((m) => m.fullName), ['Dino'])
})

test('lee los enlaces de los correos de Supabase', () => {
  assert.deepEqual(parseAuthRedirect('#access_token=a.b.c&refresh_token=r1&type=recovery'), { type: 'recovery', accessToken: 'a.b.c', refreshToken: 'r1', errorCode: '' })
  assert.equal(parseAuthRedirect('#error=access_denied&error_code=otp_expired').errorCode, 'otp_expired')
  assert.equal(parseAuthRedirect('#contenido'), null)
  assert.equal(parseAuthRedirect(''), null)
})
