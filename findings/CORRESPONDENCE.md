# Correspondence

## Draft Email to Founder (Pre-Launch Events App)

**Subject:** Un par de detalles rápidos antes de lanzar

Qué onda,

Revisando la app vi que el correo de soporte parece salir desde el mismo dominio, y anoté cinco cosas sencillas:

1. DMARC en `p=none` y sin `rua`.
2. Sin registro CAA.
3. `permissions-policy` bloquea la cámara mientras la app ofrece escaneo QR.
4. Sin límite de peticiones (`rate limiting`) en rutas públicas.
5. HSTS sin `includeSubDomains`.

Nada de esto es grave todavía y todo se cierra en una tarde. Si querés, te mando los scripts sin costo y sin venderte nada.

César
