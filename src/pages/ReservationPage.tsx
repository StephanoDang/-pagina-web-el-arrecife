import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { createReservationDraft, loadReservationDraft, saveReservationDraft } from '../data/reservationDraft'
import { getRestaurantClock, reservationHours, reservationPartyPolicy, validateReservationDate, validateReservationTime, validateReservationPeople } from '../data/reservationValidation'
import { supabase } from '../config/supabaseClient'
import { formatReservationCode } from '../data/publicCodes'
import { submitReservation, type SubmittedReservation } from '../data/remote/reservationRemote'
import { clearPendingReservation, loadPendingReservation, savePendingReservation } from '../data/reservationPending'
import type { RemoteError } from '../data/remote/remoteError'
import './ReservationPage.css'

import type { ReservationDetails, ReservationDraft } from '../data/reservationDraft'

const client = supabase
const phonePattern = /^\+?\d{7,15}$/

export default function ReservationPage() {
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<RemoteError | null>(null)
  const [sent, setSent] = useState<(SubmittedReservation & { date: string; time: string; people: number }) | null>(null)
  // Solicitud enviada sin confirmación (p. ej. se cortó la red y se recargó la página).
  const [pending] = useState(() => client ? loadPendingReservation() : null)
  const [recovered, setRecovered] = useState(pending !== null)
  // Un id por solicitud: los reintentos del mismo formulario no duplican la reserva.
  const [requestId, setRequestId] = useState(() => pending?.requestId ?? crypto.randomUUID())
  const [storedReservation] = useState(() => loadReservationDraft())
  const [savedDraft, setSavedDraft] = useState<ReservationDraft | null>(storedReservation.draft)
  const [saveError, setSaveError] = useState(storedReservation.error)
  const [clock, setClock] = useState(() => getRestaurantClock())
  const { register, handleSubmit, getValues, trigger, formState: { errors } } = useForm<ReservationDetails>({
    defaultValues: pending
      ? { date: pending.date, time: pending.time, people: String(pending.people), name: pending.name, phone: pending.phone }
      : storedReservation.draft
        ? { date: storedReservation.draft.date, time: storedReservation.draft.time, people: String(storedReservation.draft.people), name: '', phone: '' }
        : { date: '', time: '', people: '', name: '', phone: '' },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
  })

  useEffect(() => {
    const refresh = () => {
      setClock(getRestaurantClock())
      if (getValues('date')) void trigger(['date', 'time'])
    }
    const interval = window.setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
    }
  }, [getValues, trigger])

  return (
    <section className="reservation-page site-container" aria-labelledby="reservation-title">
      <p className="reservation-eyebrow">Reservas</p>
      <h1 id="reservation-title">Planifica tu visita</h1>
      <p className="reservation-intro">{client
        ? 'Indica tus datos de contacto, la fecha, la hora y el número de personas. Todos los campos son obligatorios.'
        : 'Elige una fecha, una hora y el número de personas. Todos los campos son obligatorios.'}</p>
      <p className="reservation-notice" id="reservation-availability">
        Horario de atención: todos los días, de 11:00 a 17:00 (hora de Perú).
        Elige una hora anterior al cierre. Disponibilidad por confirmar con el restaurante.
      </p>
      <form className="reservation-form" noValidate aria-describedby="reservation-availability"
        onChange={() => {
          setSavedDraft(null); setSaveError(''); setRecovered(false)
          if (!sending) { setSendError(null); setSent(null); setRequestId(crypto.randomUUID()) }
        }}
        onSubmit={handleSubmit(async (details) => {
          if (client) {
            if (sending) return
            setSending(true)
            setSendError(null)
            setRecovered(false)
            const request = { requestId, name: details.name ?? '', phone: details.phone ?? '', date: details.date, time: details.time, people: Number(details.people) }
            savePendingReservation(request)
            const result = await submitReservation(client, request)
            setSending(false)
            if (result.ok) {
              clearPendingReservation()
              setSent({ ...result.data, date: request.date, time: request.time, people: request.people })
              setRequestId(crypto.randomUUID())
            } else {
              setSendError(result.error)
            }
            return
          }
          try {
            const draft = createReservationDraft(details)
            const result = saveReservationDraft(draft)
            if (result.saved) {
              setSavedDraft(draft)
              setSaveError('')
            } else {
              setSavedDraft(null)
              setSaveError(result.error)
            }
          } catch (error) {
            setSavedDraft(null)
            setSaveError(error instanceof Error ? error.message : 'No se pudo guardar la reserva.')
          }
        }, () => { setSavedDraft(null); setSaveError('') })}>
        <div className="reservation-fields">
          {client && (
            <>
              <div className="reservation-field">
                <label htmlFor="reservation-name">Nombre</label>
                <input id="reservation-name" type="text" autoComplete="name" required maxLength={100}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'reservation-name-error' : undefined}
                  {...register('name', {
                    setValueAs: (value: string) => value.trim(),
                    required: 'Escribe tu nombre.',
                    maxLength: { value: 100, message: 'El nombre debe tener como máximo 100 caracteres.' },
                  })} />
                {errors.name && <p className="reservation-error" id="reservation-name-error" role="alert">{errors.name.message}</p>}
              </div>
              <div className="reservation-field">
                <label htmlFor="reservation-phone">Teléfono</label>
                <input id="reservation-phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={40}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'reservation-phone-error' : undefined}
                  {...register('phone', {
                    setValueAs: (value: string) => value.trim(),
                    required: 'Escribe tu teléfono.',
                    validate: (value) => phonePattern.test((value ?? '').replace(/[\s().-]/g, ''))
                      || 'Escribe un teléfono de entre 7 y 15 dígitos, con el código de país si corresponde.',
                  })} />
                {errors.phone && <p className="reservation-error" id="reservation-phone-error" role="alert">{errors.phone.message}</p>}
              </div>
            </>
          )}
          <div className="reservation-field">
            <label htmlFor="reservation-date">Fecha de la visita</label>
            <input id="reservation-date" type="date" required min={clock.date}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'reservation-date-error' : undefined}
              {...register('date', {
                required: 'Elige una fecha para tu visita.',
                validate: (value) => validateReservationDate(value),
                deps: ['time'],
              })} />
            {errors.date && <p className="reservation-error" id="reservation-date-error" role="alert">{errors.date.message}</p>}
          </div>
          <div className="reservation-field">
            <label htmlFor="reservation-time">Hora de la visita</label>
            <input id="reservation-time" type="time" step={60} required
              min={reservationHours.opens} max={reservationHours.lastStart}
              aria-invalid={Boolean(errors.time)}
              aria-describedby={errors.time ? 'reservation-time-error' : undefined}
              {...register('time', {
                required: 'Elige una hora para tu visita.',
                validate: (value) => validateReservationTime(value, getValues('date')),
              })} />
            {errors.time && <p className="reservation-error" id="reservation-time-error" role="alert">{errors.time.message}</p>}
          </div>
          <div className="reservation-field">
            <label htmlFor="reservation-people">Número de personas</label>
            <input id="reservation-people" type="number" inputMode="numeric" min={1} step={1} required
              max={reservationPartyPolicy.maxPerReservation ?? undefined}
              aria-invalid={Boolean(errors.people)}
              aria-describedby={`reservation-people-help${errors.people ? ' reservation-people-error' : ''}`}
              {...register('people', {
                required: 'Indica cuántas personas asistirán.',
                validate: (value) => validateReservationPeople(value),
              })} />
            <p className="reservation-help" id="reservation-people-help">
              Indica cuántas personas asistirán a la visita.
            </p>
            {errors.people && <p className="reservation-error" id="reservation-people-error" role="alert">{errors.people.message}</p>}
          </div>
        </div>
        <button type="submit" className="site-primary-link reservation-submit" disabled={sending}>
          {client ? sending ? 'Enviando solicitud…' : sendError?.retryable ? 'Reintentar envío' : 'Enviar solicitud de reserva' : 'Guardar reserva en este dispositivo'}
        </button>
        {client && (
          <p className="reservation-status" role="status" aria-atomic="true">
            {sending ? 'Enviando… No cierres esta página.' : sent
              ? 'Solicitud recibida por el restaurante. Está pendiente de confirmación: el personal se comunicará contigo.'
              : recovered ? 'Recuperamos tu solicitud anterior, pero no sabemos si llegó al restaurante. Vuelve a enviarla: si ya había llegado, no se duplicará.' : ''}
          </p>
        )}
        {sendError && (
          <p className="reservation-error" role="alert">
            {sendError.message} {sendError.retryable
              ? 'La reserva no está confirmada. Puedes reintentar: si ya llegó, no se duplicará.'
              : 'La solicitud no se envió.'}
          </p>
        )}
        <p className="reservation-status" role="status" aria-atomic="true">
          {savedDraft ? 'Reserva guardada en este dispositivo. Todavía no se ha enviado al restaurante ni está confirmada.' : ''}
        </p>
        {saveError && <p className="reservation-error" role="alert">{saveError}</p>}
      </form>
      {sent && (
        <section className="reservation-summary" aria-labelledby="reservation-sent-title">
          <h2 id="reservation-sent-title">Solicitud enviada</h2>
          <p>Estado: pendiente de confirmación por el restaurante.</p>
          <dl className="reservation-summary-details">
            <div><dt>Código</dt><dd>{formatReservationCode(sent.reservationId)}</dd></div>
            <div><dt>Fecha</dt><dd>{new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${sent.date}T00:00:00Z`))}</dd></div>
            <div><dt>Hora</dt><dd>{sent.time} (hora de Perú)</dd></div>
            <div><dt>Personas</dt><dd>{sent.people}</dd></div>
          </dl>
        </section>
      )}
      {savedDraft && (
        <section className="reservation-summary" aria-labelledby="reservation-summary-title">
          <h2 id="reservation-summary-title">Resumen de la reserva</h2>
          <p>Este registro está guardado solo en este navegador. El restaurante no lo ha recibido ni confirmado.</p>
          <dl className="reservation-summary-details">
            <div><dt>Identificador</dt><dd>{savedDraft.id}</dd></div>
            <div><dt>Fecha</dt><dd>{new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${savedDraft.date}T00:00:00Z`))}</dd></div>
            <div><dt>Hora</dt><dd>{savedDraft.time} (hora de Perú)</dd></div>
            <div><dt>Personas</dt><dd>{savedDraft.people}</dd></div>
          </dl>
        </section>
      )}
    </section>
  )
}
