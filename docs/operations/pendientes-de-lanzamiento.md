# Pendientes para el lanzamiento con clientes

Tareas que se dejan a propósito para cuando la app salga a la venta con clientes reales. Marcar cada una al hacerla.

## 1. Dominio propio y verificación de Google OAuth

**Estado actual (18-12-2026):** el inicio de sesión con Google funciona en modo **Prueba** (solo para los usuarios de
prueba cargados en Google Cloud). Google rechazó la verificación de la marca de la pantalla de consentimiento porque la
página principal `market-plum-one.vercel.app` no está registrada a nombre de la marca: un subdominio de `vercel.app`
no se puede verificar en Google Search Console. La política de privacidad ya cumple lo que pide Google
(`/privacidad`, con la declaración de Uso Limitado).

Pasos, en orden:

- [ ] Registrar el dominio propio de la marca (p. ej. en punto.pe para `.pe`, o un registrador para `.com`).
- [ ] Conectarlo a Vercel: *Settings → Domains*, agregar el dominio y crear los registros DNS que indique Vercel.
- [ ] Actualizar `NEXT_PUBLIC_SITE_URL` en Vercel (Production) y volver a desplegar.
- [ ] Supabase → *Authentication → URL Configuration*: Site URL = dominio nuevo y agregar `https://<dominio>/auth/callback` a Redirect URLs.
- [ ] Verificar el dominio en [Google Search Console](https://search.google.com/search-console) con la misma cuenta de Google dueña del proyecto de Google Cloud (registro TXT en el DNS).
- [ ] Google Cloud → *Google Auth Platform → Branding*: página principal `https://<dominio>`, política de privacidad `https://<dominio>/privacidad`, condiciones `https://<dominio>/legal#terminos` y dominio autorizado `<dominio>`.
- [ ] *Google Auth Platform → Audience*: pasar la app de **Prueba** a **En producción** y enviar la verificación de la marca.
- [ ] Probar "Continuar con Google" con una cuenta que no esté en la lista de usuarios de prueba.

Permisos que usa la app: `openid`, `email` y `profile` (no sensibles), así que solo se verifica la marca, no hace falta
el video ni la auditoría de seguridad de los permisos sensibles.

## 2. Datos legales y de contacto definitivos

- [ ] Reemplazar los datos temporales de la empresa en Vercel (`NEXT_PUBLIC_LEGAL_NAME`, `NEXT_PUBLIC_LEGAL_RUC`,
      `NEXT_PUBLIC_LEGAL_ADDRESS`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`) y volver a desplegar.
- [ ] Usar un correo de contacto del dominio propio y comprobar que recibe mensajes.
- [ ] Inscribir el banco de datos personales "Clientes y usuarios" en el Registro Nacional de Protección de Datos
      Personales de la ANPD (la política de privacidad lo menciona).
- [ ] Revisión legal de términos, privacidad y cancelaciones (`src/data/legal/`, `src/data/demo-data.ts`). Al cambiar
      un texto, subir su versión y agregar la migración que lo actualiza (ver `src/data/legal/privacidad.ts`).

## 3. Otros pendientes ya documentados

- Prueba de carga sobre producción (`prueba-de-carga.md`).
- Correos por Resend con remitente del dominio propio (`correos.md`).
