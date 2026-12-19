import { useEffect, useRef, useState, type FormEvent } from 'react'
import whatsappIcon from '../assets/icons/WhatsApp_icon.png'
import { restaurantWhatsAppNumber } from '../data/whatsapp'
import './WhatsAppButton.css'

export default function WhatsAppButton() {
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState('')
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (isOpen) messageRef.current?.focus()
  }, [isOpen])

  function closeChat() {
    setIsOpen(false)
    triggerRef.current?.focus()
  }

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = message.trim()
    if (!text) return

    const url = `https://wa.me/${restaurantWhatsAppNumber}?text=${encodeURIComponent(text)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    setMessage('')
    closeChat()
  }

  return (
    <>
      {isOpen && (
        <section
          id="whatsapp-chat-panel"
          className="whatsapp-chat"
          aria-labelledby="whatsapp-chat-title"
          onKeyDown={(event) => {
            if (event.key === 'Escape') closeChat()
          }}
        >
          <header className="whatsapp-chat-header">
            <div>
              <h2 id="whatsapp-chat-title">Escríbenos</h2>
              <p>WhatsApp · +51 986 225 226</p>
            </div>
            <button type="button" className="whatsapp-chat-close" onClick={closeChat} aria-label="Cerrar chat">
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <form className="whatsapp-chat-form" onSubmit={sendMessage}>
            <label htmlFor="whatsapp-message">Tu mensaje</label>
            <textarea
              ref={messageRef}
              id="whatsapp-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Escribe aquí tu mensaje..."
              maxLength={1000}
              required
            />
            <button type="submit" disabled={!message.trim()}>
              Enviar por WhatsApp
              <img src={whatsappIcon} alt="" aria-hidden="true" />
            </button>
            <p className="whatsapp-chat-note">WhatsApp se abrirá para que envíes el mensaje.</p>
          </form>
        </section>
      )}
      <button
        ref={triggerRef}
        type="button"
        className="whatsapp-button"
        aria-label={isOpen ? 'Cerrar chat de WhatsApp' : 'Abrir chat de WhatsApp'}
        aria-expanded={isOpen}
        aria-controls="whatsapp-chat-panel"
        title="Escríbenos por WhatsApp"
        onClick={() => setIsOpen((open) => !open)}
      >
        <img src={whatsappIcon} alt="" aria-hidden="true" />
      </button>
    </>
  )
}
