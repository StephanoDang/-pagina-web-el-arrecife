// Datos confirmados del restaurante (23/11/2026). Hay una sola sede.
// Pendientes: RUC, teléfono y correo (el horario se confirmó el 30/11, ver reservationValidation.ts).
export const restaurantAddress = 'Av. El Maestro Peruano 570, Comas 15311'

// Enlace directo a la ficha del local en Google Maps (identificador «cid» de la ficha).
// Una búsqueda por nombre y dirección mostraba también otra sede con el mismo nombre.
export const restaurantMapsUrl = 'https://www.google.com/maps?cid=2288759844635832864'

/** Coordenadas de la ficha del local en Google Maps (Av. El Maestro Peruano 570). */
export const restaurantCoordinates = { lat: -11.9641699, lng: -77.0596989 }

/** Mapa insertable de Google Maps (sin clave de API), centrado en el local con su marcador. */
export const restaurantMapEmbedUrl =
  `https://maps.google.com/maps?q=${restaurantCoordinates.lat},${restaurantCoordinates.lng}&z=17&hl=es&output=embed`

export const socialLinks = {
  instagram: 'https://www.instagram.com/el_arrecife_de_mamafe/',
  facebook: 'https://www.facebook.com/p/El-Arrecife-de-Mamafe-100063865410355/?locale=es_LA',
}
