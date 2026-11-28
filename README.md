# Cine — Sistema integral de gestión de cine

Aplicación web (PWA) para gestionar un cine de punta a punta: cartelera, compra de entradas con selección de butacas en tiempo real, candy bar, QR de ingreso, perfil de usuario y panel de administración.

## Stack

- **Angular 22** con TypeScript estricto, standalone components y rutas con lazy loading.
- **Supabase**: PostgreSQL, Auth, Realtime (butacas y notificaciones) y RPC atómicas.
- **PWA** con Service Worker, manifest e iconos.
- **PDF/QR**: `jspdf`, `jspdf-autotable`, `qrcode`. **Escáner**: `@zxing/ngx-scanner`. **Reportes**: `xlsx`. **Gráficos**: `chart.js` / `ng2-charts`.

## Funcionalidades principales

- Cartelera con Top 3 de películas más vendidas, búsqueda por título, filtro por géneros, calificación promedio y badges de preventa.
- Ficha de película con reseñas visibles antes de comprar, restricción por edad y próximamente con alertas.
- Propuestas de películas de clientes (1 activa por usuario) que el admin puede aceptar o rechazar.
- Mapa exacto de sala: filas A–T, bloques 4-20-4, filas J/K accesibles (2-10-2) y filas R/S/T VIP con recargo.
- Bloqueo temporal de butacas, suscripción a Realtime y lista de espera con turnos de 15 minutos.
- Checkout con combos, candy bar, canje de puntos, cupones, crédito a favor y pagos simulados.
- Entrada PDF con código QR profundo `/validar-qr?codigo=<UUID>`, uso único para cine y candy.
- Módulo de empleado con escáner de cámara e ingreso manual de código.
- Perfil con "Mis películas", reseñas, puntos, crédito, notificaciones y cancelación hasta 2 horas antes.
- Admin con asignación automática de salas (buffer de 30 min), cancelación atómica de funciones, roles granulares, reportes PDF/Excel y log de auditoría.

## Credenciales demo para probar

Funcionan con un bypass local: la sesión se guarda en `localStorage`, por lo que **no necesitan existir en `auth.users` de Supabase** y siguen siendo válidas en el deploy incluso si la base de datos está vacía.

| Rol | Email | Contraseña | Acceso |
| :--- | :--- | :--- | :--- |
| Administrador total | `admin@cine.com` | `admin1234` | Panel admin completo, reportes, salas, funciones, precios, roles, cancelaciones y logs. |
| Empleado / Boletería | `empleado@cine.com` | `empleado1234` | Escáner QR por cámara y código manual. |
| Cliente registrado | `cliente@cine.com` | `cliente1234` | Cartelera, compras con descuento/puntos, crédito, lista de espera, propuestas, reseñas y "Mis películas". |
| Admin Reportes | `reportes@cine.com` | `reportes1234` | Solo facturación, gráficos y exportación PDF/Excel. |

También están listadas en `credenciales-demo.txt`. En la pantalla de login hay botones para completar cada credencial automáticamente.

## Configuración

La URL y la anon key de Supabase están en `src/environments/environment.ts`. En Vercel se pueden overridear con las variables `SUPABASE_URL` y `SUPABASE_ANON_KEY` (`npm run build:vercel` las inyecta). Nunca uses la `service_role` key en el frontend.

Si querés trabajar con datos reales en Supabase, ejecutá en el SQL Editor, en este orden:

1. `supabase/01_schema_y_realtime.sql` — tablas, relaciones, RLS, Realtime y funciones RPC.
2. `supabase/02_seed_datos_iniciales.sql` — salas con el mapa exacto de butacas, roles, géneros, películas, candy, combos, cupones y perfiles demo.

Sin esos scripts la app usa un conjunto de datos de ejemplo en memoria, así que se puede probar igual.

## Comandos

```bash
npm start              # servidor de desarrollo en http://localhost:4200
npm run test:ci        # tests unitarios (Vitest)
npm run build          # build de producción
npm run build:vercel   # build aplicando variables de entorno
```

## Despliegue

`vercel.json` incluye el rewrite `/(.*) -> /index.html` para el enrutamiento SPA y los headers necesarios para el Service Worker. El output de build es `dist/cine/browser`.
