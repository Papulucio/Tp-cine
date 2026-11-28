# 🎬 Plan Maestro de Desarrollo: Sistema Integral de Cine (Angular + TypeScript + Supabase + Vercel)

Este documento contiene las especificaciones funcionales, reglas de negocio, arquitectura técnica, scripts de base de datos y plan de ejecución paso a paso para desarrollar y desplegar la aplicación completa del cine.

---

## 1. Stack Tecnológico y Despliegue (Vercel)
* **Framework Frontend:** Angular (última versión estable) con **TypeScript** estricto.
* **Arquitectura:** Standalone Components, **Lazy Loading** obligatorio por rutas/módulos y Reactive Forms.
* **Backend & Base de Datos:** **Supabase** (PostgreSQL, Auth, Realtime para butacas, Storage para pósters, RPC/Funciones transaccionales atómicas).
* **PWA:** `@angular/pwa` configurado con Service Workers, Manifest, iconos y soporte offline básico para entradas/QRs guardados.
* **Librerías Clave:**
  * Generación de PDF y QR: `jspdf`, `qrcode` (o `angularx-qrcode`).
  * Escaneo de QR con cámara: `@zxing/ngx-scanner` (más fallback de ingreso manual de código).
  * Exportación de reportes: `jspdf` + `jspdf-autotable` (PDF) y `xlsx` (Excel).
  * Gráficos en Admin: `chart.js` / `ng2-charts`.
* **Configuración para Vercel (`vercel.json`):**
  * Asegurar que el proyecto incluya un archivo `vercel.json` en la raíz con rewrites hacia `index.html` para soportar el enrutamiento SPA de Angular (`"rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]`) y headers adecuados para el Service Worker de la PWA.

---

## 2. Arquitectura y Conceptos Clave a Implementar

### A. ¿Qué es el Lazy Loading y por qué es crítico en este proyecto?
* **Definición:** Es un patrón de diseño que retrasa la carga de módulos, componentes o recursos hasta el momento exacto en que el usuario navega hacia ellos, en lugar de descargar toda la aplicación en el primer acceso.
* **Importancia en este proyecto:**
  1. **Separación de roles:** Un cliente que solo entra a ver la cartelera no debe descargar el código pesado del panel de administración (gráficos, generadores de Excel/PDF de reportes, logs) ni el escáner de cámara de los empleados.
  2. **Rendimiento en móviles (PWA):** Reduce drásticamente el *Time to Interactive (TTI)* y el consumo de datos móviles cuando un usuario abre la app en la puerta del cine para mostrar su QR.
  3. **Implementación:** Configurar todas las rutas principales (`admin`, `empleado`, `perfil`, `checkout`, `proximamente`, `mis-peliculas`) mediante `loadComponent` o `loadChildren` en `app.routes.ts`.

### B. Lógica de Superposición de Salas y Asignación Automática
* **Regla de Buffer (30 minutos):** Ninguna función puede comenzar en una sala antes de que transcurran **30 minutos** desde la finalización de la función anterior en esa misma sala (para limpieza y recambio).
  * *Fórmula de validación:* Para una nueva función con `Inicio_Nuevo` y `Fin_Nuevo = Inicio_Nuevo + Duracion_Pelicula + 30 min`, existe conflicto si para una función existente en la misma sala se cumple:
    $$\text{Inicio\_Nuevo} < (\text{Fin\_Existente} + 30\text{ min}) \quad \land \quad (\text{Fin\_Nuevo} + 30\text{ min}) > \text{Inicio\_Existente}$$
* **Asignación Automática de Salas:** Cuando el administrador programa una película para ciertos días y horarios (ej. Lunes, Martes y Viernes a las 18:00 hs), el sistema debe recorrer las salas disponibles, verificar la fórmula anterior y asignar automáticamente la primera sala libre. Si todas las salas están ocupadas en esa franja (incluyendo el margen de 30 min), debe bloquear la creación e informar el conflicto.

---

## 3. Credenciales Demo (Bypass / Mock Auth)
Implementar un servicio de autenticación híbrido (`AuthService`) que permita iniciar sesión tanto con usuarios reales de Supabase como con **credenciales demo preconfiguradas** (sin necesidad de que existan previamente en `auth.users` de Supabase, guardando la sesión simulada en `localStorage` con un estado reactivo `Signal`/`BehaviorSubject`):

| Rol | Email Demo | Contraseña | Permisos / Acceso |
| :--- | :--- | :--- | :--- |
| **Administrador Total** | `admin@cine.com` | `admin1234` | Acceso total al panel admin, reportes, salas, funciones, precios, roles, cancelaciones y logs. |
| **Empleado / Boletería** | `empleado@cine.com` | `empleado1234` | Acceso exclusivo al escáner QR (cámara y código manual) para validar entradas y entregas de Candy Bar. |
| **Cliente Registrado** | `cliente@cine.com` | `cliente1234` | Acceso a cartelera, compra con descuento/puntos, crédito a favor, lista de espera, propuestas, reseñas y "Mis películas". |
| **Admin Reportes (Rol Custom)** | `reportes@cine.com` | `reportes1234` | Ejemplo de rol granular: solo accede a la vista de facturación, gráficos y exportación PDF/Excel. |

---

## 4. Requerimientos Funcionales Detallados

### 4.1. Cartelera, Búsqueda y Películas
* **Destacados:** Mostrar primero en la página principal el **Top 3 de películas más vendidas**.
* **Buscador y Filtros:** Búsqueda por título y filtrado por **géneros** (relación muchos a muchos: una película tiene varios géneros).
* **Ficha de Película:** Imagen (póster), nombre, sinopsis, duración (en minutos), formatos disponibles (`2D`, `3D`, `4D`, `5D`), idioma (`Castellano`, `Subtitulada`), clasificación por edad (`ATP`, `+13`, `+18`) y **puntuación promedio** con listado de reseñas visibles *antes* de comprar.
* **Restricción de Edad:** Bloquear la compra si el usuario registrado no cumple con la edad (`+13` o `+18`). Si es compra anónima o validada para película con restricción, imprimir en el PDF/entrada la leyenda obligatoria: *"Requiere acompañamiento de un adulto responsable"*.
* **Sección "Próximamente" y Preventa:**
  * Películas a estrenar próximamente con botón **"Activar alerta / Notificarme"** (guarda suscripción y dispara notificación push/in-app cuando se habilita la venta).
  * **Lógica de Preventa:** Configurable por película. Permite abrir la venta **7 días antes del estreno** con un **precio especial de preventa**. Al cumplirse la fecha de estreno, el sistema cambia automáticamente al precio regular.
* **Propuestas de Películas por Clientes:**
  * Usuarios registrados pueden proponer una película que no esté en cartelera (título, descripción y por qué quieren verla). **Límite:** 1 propuesta activa por usuario a la vez.
  * El administrador ve las propuestas y puede **Rechazarlas** o **Aceptarlas** (al aceptar, redirige al formulario de "Crear Película" pre-rellenado con el título y sinopsis propuestos).

### 4.2. Diseño de Salas y Butacas en Tiempo Real
* **Estructura Física Exacta de Cada Sala:**
  * **20 filas** identificadas con letras de la **A** a la **T**.
  * **3 bloques/columnas de butacas** por fila separados por dos pasillos verticales:
    * **Filas estándar (A-I y L-Q):** Bloques de `4` - pasillo - `20` - pasillo - `4` butacas (28 butacas por fila).
    * **Filas J y K (Accesibilidad / Discapacidad):** Se redujeron a la mitad para dar espacio. Bloques de `2` - pasillo - `10` - pasillo - `2` butacas. Deben resaltarse visualmente con icono/color distintivo de accesibilidad (azul/celeste).
    * **Filas R, S y T (Sector VIP):** Últimas 3 filas. Tienen un **precio diferencial más alto** y diseño visual distintivo (dorado/púrpura). El usuario debe ver una advertencia clara del recargo VIP antes de confirmar el pago.
* **Tiempo Real (Supabase Realtime):**
  * Al entrar a seleccionar butacas, suscribirse al canal de la función. Si otro usuario selecciona o compra una butaca, debe bloquearse/marcarse como ocupada instantáneamente en pantalla sin recargar.
  * Implementar bloqueo temporal (ej. 5-10 minutos) mientras el usuario está en el proceso de pago.

### 4.3. Lista de Espera (Funciones Agotadas)
* Si una función tiene el 100% de sus butacas ocupadas, habilitar botón **"Anotarme en lista de espera"** (solo usuarios registrados).
* **Automatización de Liberación:** Si un usuario cancela su compra y se liberan butacas, el sistema notifica automáticamente (notificación push/in-app) al **primero en la fila**, otorgándole una ventana de **15 minutos** para concretar la compra. Si expira el tiempo, el turno pasa automáticamente al siguiente de la lista.
* **Visibilidad:** El usuario ve en su perfil en qué listas está anotado y su posición actual. El admin ve la cantidad de gente en espera por función.

### 4.4. Candy Bar, Combos y Fidelización
* **Candy Bar:** Catálogo por categorías (Pochoclos, Bebidas, Golosinas) configurable desde el admin. Se compra junto con las entradas y se incluye en el **mismo código QR**.
* **Combos Especiales:** Paquetes armados (ej. Entrada + Pochoclos + Bebida) a precio fijo configurable desde admin, destacados al inicio del flujo de compra.
* **Programa de Puntos:**
  * Usuarios registrados suman **1 punto por cada $1 gastado** (no transferibles).
  * Canjeables por entradas gratis o productos del Candy Bar (costo en puntos configurable por el admin).
  * Historial de puntos acumulados y canjes visible en el perfil del usuario.

### 4.5. Registro, Cupones, Pagos y Crédito a Favor
* **Registro de Usuarios:** Solicitar: Email, Contraseña, Nombre, Apellido, Fecha de nacimiento, Tipo de sangre, Color de ojos y Cantidad de días de vacaciones por año.
  * *Nota UI/UX:* Prohibido usar selectores de fecha con scroll infinito o calendarios incómodos (usar inputs segmentados Día/Mes/Año o selector rápido accesible).
* **Compras Anónimas:** Permitidas sin registro (no suman puntos ni usan cupones de usuario).
* **Cupones de Descuento:**
  * **Cupón de Bienvenida:** Porcentaje configurable desde admin (por defecto 20%). **Uso estricto de una sola vez** en la primera compra del usuario registrado (marcar flag `bienvenida_usado = true` en base de datos).
  * **Cupones +50 años:** Cupones configurables que validan automáticamente la fecha de nacimiento del usuario (`edad >= 50`).
* **Detalle de Formas de Pago y Crédito:**
  * Permitir combinar **Crédito en cuenta** (saldo a favor) + **Tarjeta de Crédito/Débito** o **Mercado Pago / Transferencia** (simulación detallada con validaciones de tarjeta, cuotas, resumen de desglose: subtotal entradas, recargo VIP, candy, descuento cupón, crédito aplicado, total final).
* **Cancelación por el Usuario (Hasta 2 horas antes):**
  * El usuario puede cancelar su compra hasta 2 horas antes del inicio de la función.
  * No se devuelve dinero: el 100% del monto (entradas + candy) se acredita como **saldo a favor** en su cuenta y se liberan las butacas.

### 4.6. Entradas PDF, Escaneo QR y Perfil ("Mis Películas")
* **Generación de Entrada PDF + QR:** Al finalizar la compra, generar un PDF descargable con datos de la función, sala, filas/butacas, detalle del candy bar, advertencia de edad (si aplica) y un **código QR único**.
* **Lectura y Redirección de QR:**
  * El QR debe contener una URL profunda (ej. `https://tu-app.vercel.app/validar-qr?codigo=UUID-UNICO`) o token identificable.
  * Si se escanea con la cámara del celular fuera de la app, redirige directamente a la página de validación.
  * Dentro de la app (vista Empleado), cuenta con lector por cámara (`@zxing/ngx-scanner`) y campo para **ingresar el código manualmente**.
  * **Uso Único:** Al validar el QR para la entrada al cine o entrega de Candy Bar, se marca como consumido (`usado_cine = true` / `usado_candy = true`) y deja de ser válido para futuros escaneos.
* **Sección "Mis Películas" y Reseñas:**
  * Historial visual con pósters y fechas de las películas cuya función ya pasó (o cuyo QR fue validado).
  * Permite al usuario calificar de 1 a 5 estrellas y dejar un comentario corto sobre las películas que ya vio.

### 4.7. Panel de Administración, Cancelación Masiva y Auditoría
* **Roles Granulares Configurables:** El admin puede crear roles personalizados marcando checkboxes de permisos por módulo (ej. `ver_reportes`, `gestionar_peliculas`, `gestionar_funciones`, `gestionar_candy`, `validar_qr`, `gestionar_roles`) y asignarlos a cualquier usuario.
* **Cancelación Atómica de Función por el Cine:**
  * Por fallas técnicas, el admin puede cancelar una función completa.
  * Ejecuta una **transacción atómica (RPC en PostgreSQL)**:
    1. Marca la función como `cancelada`.
    2. Libera todas las butacas.
    3. Devuelve el 100% del importe (entradas + candy) como **crédito en cuenta** a cada comprador afectado (o genera cupón de reembolso si fue anónimo).
    4. Envía notificación a cada usuario afectado ofreciéndole **reubicarse en otra función de la misma película** utilizando su crédito recién acreditado.
* **Reportes y Gráficos:**
  * Facturación diaria y cantidad de entradas vendidas.
  * Gráficos de películas más vistas (semanal/mensual) y producto de Candy Bar más vendido.
  * Exportación a **PDF** y **Excel (.xlsx)**.
* **Log de Actividad (Auditoría):** Tabla inmutable que registra fecha, hora, usuario y acción realizada (creación de función, cambio de precios, validación de QR, cancelación de función, etc.).

---

## 5. Scripts SQL para Supabase (Crear y Ejecutar en SQL Editor)

Generar dos archivos SQL listos para ejecutar en el **SQL Editor** de Supabase:
1. `supabase/01_schema_y_realtime.sql` (Tablas, relaciones, triggers, políticas RLS, publicación Realtime y funciones RPC atómicas).
2. `supabase/02_seed_datos_iniciales.sql` (Salas con su mapa exacto de butacas A-T, roles iniciales, películas de ejemplo, productos de candy y combos).

### Estructura de `supabase/01_schema_y_realtime.sql` a implementar:

```sql
-- Habilitar extensión UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ROLES Y PERMISOS GRANULARES
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(50) UNIQUE NOT NULL,
    permisos JSONB NOT NULL DEFAULT '{}'::jsonb,
    -- Ejemplo permisos: {"reportes": true, "funciones": false, "peliculas": false, "candy": false, "roles": false}
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. PERFILES DE USUARIO (Extiende auth.users o usuarios demo)
CREATE TABLE perfiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_user_id UUID UNIQUE, -- Nullable para soportar usuarios demo sin auth
    email VARCHAR(150) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE NOT NULL,
    tipo_sangre VARCHAR(10) NOT NULL,
    color_ojos VARCHAR(30) NOT NULL,
    dias_vacaciones INTEGER NOT NULL DEFAULT 0,
    rol_id UUID REFERENCES roles(id),
    puntos_acumulados INTEGER NOT NULL DEFAULT 0,
    credito_disponible NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    cupon_bienvenida_usado BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PELÍCULAS Y GÉNEROS
CREATE TABLE generos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE peliculas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    titulo VARCHAR(200) NOT NULL,
    sinopsis TEXT NOT NULL,
    duracion_minutos INTEGER NOT NULL,
    imagen_url TEXT NOT NULL,
    clasificacion_edad VARCHAR(10) NOT NULL DEFAULT 'ATP', -- 'ATP', '+13', '+18'
    es_estreno_proximo BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_estreno DATE NOT NULL,
    tiene_preventa BOOLEAN NOT NULL DEFAULT FALSE,
    precio_preventa NUMERIC(10, 2),
    precio_regular NUMERIC(10, 2) NOT NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE peliculas_generos (
    pelicula_id UUID REFERENCES peliculas(id) ON DELETE CASCADE,
    genero_id INTEGER REFERENCES generos(id) ON DELETE CASCADE,
    PRIMARY KEY (pelicula_id, genero_id)
);

-- 4. PROPUESTAS DE PELÍCULAS POR CLIENTES
CREATE TABLE propuestas_peliculas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT NOT NULL,
    motivo TEXT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente', -- 'pendiente', 'aceptada', 'rechazada'
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Índice único parcial: solo 1 propuesta pendiente por usuario a la vez
CREATE UNIQUE INDEX idx_una_propuesta_activa ON propuestas_peliculas (usuario_id) WHERE (estado = 'pendiente');

-- 5. SALAS Y FUNCIONES
CREATE TABLE salas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL,
    capacidad_total INTEGER NOT NULL DEFAULT 532 -- 15 filas x 28 + 2 filas disc x 14 + 3 filas VIP x 28
);

CREATE TABLE funciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pelicula_id UUID REFERENCES peliculas(id) ON DELETE CASCADE,
    sala_id INTEGER REFERENCES salas(id),
    fecha_hora_inicio TIMESTAMPTZ NOT NULL,
    fecha_hora_fin TIMESTAMPTZ NOT NULL, -- Calculado: inicio + duracion
    formato VARCHAR(10) NOT NULL, -- '2D', '3D', '4D', '5D'
    idioma VARCHAR(20) NOT NULL, -- 'Castellano', 'Subtitulada'
    estado VARCHAR(20) NOT NULL DEFAULT 'programada', -- 'programada', 'cancelada', 'finalizada'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. ESTADO DE BUTACAS POR FUNCIÓN (HABILITADO PARA SUPABASE REALTIME)
CREATE TABLE reservas_butacas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    funcion_id UUID REFERENCES funciones(id) ON DELETE CASCADE,
    fila CHAR(1) NOT NULL, -- 'A' a 'T'
    numero INTEGER NOT NULL,
    tipo_butaca VARCHAR(20) NOT NULL DEFAULT 'estandar', -- 'estandar', 'discapacidad', 'vip'
    estado VARCHAR(20) NOT NULL DEFAULT 'disponible', -- 'seleccionada', 'ocupada'
    usuario_id UUID REFERENCES perfiles(id),
    bloqueada_hasta TIMESTAMPTZ,
    compra_id UUID,
    UNIQUE (funcion_id, fila, numero)
);

-- 7. CANDY BAR, COMBOS Y RECOMPENSAS
CREATE TABLE productos_candy (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL,
    categoria VARCHAR(50) NOT NULL, -- 'Pochoclos', 'Bebidas', 'Golosinas'
    precio NUMERIC(10, 2) NOT NULL,
    costo_puntos INTEGER, -- NULL si no es canjeable
    imagen_url TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE combos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT NOT NULL,
    precio_fijo NUMERIC(10, 2) NOT NULL,
    destacado BOOLEAN NOT NULL DEFAULT TRUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- 8. CUPONES Y CONFIGURACIÓN GLOBAL
CREATE TABLE configuracion_cine (
    clave VARCHAR(50) PRIMARY KEY,
    valor TEXT NOT NULL
);
-- Valores iniciales: ('porcentaje_bienvenida', '20'), ('puntos_entrada_gratis', '500')

CREATE TABLE cupones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    codigo VARCHAR(50) UNIQUE NOT NULL,
    porcentaje_descuento INTEGER NOT NULL,
    solo_mayores_50 BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

-- 9. COMPRAS, DETALLES Y QR
CREATE TABLE compras (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES perfiles(id), -- NULL si es compra anónima
    funcion_id UUID REFERENCES funciones(id),
    codigo_qr UUID UNIQUE NOT NULL DEFAULT uuid_generate_v4(),
    qr_cine_usado BOOLEAN NOT NULL DEFAULT FALSE,
    qr_candy_usado BOOLEAN NOT NULL DEFAULT FALSE,
    subtotal NUMERIC(10, 2) NOT NULL,
    descuento_aplicado NUMERIC(10, 2) NOT NULL DEFAULT 0,
    credito_usado NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_pagado NUMERIC(10, 2) NOT NULL,
    metodo_pago VARCHAR(50) NOT NULL,
    puntos_ganados INTEGER NOT NULL DEFAULT 0,
    estado VARCHAR(20) NOT NULL DEFAULT 'completada', -- 'completada', 'cancelada_usuario', 'cancelada_cine'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE compras_candy (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    compra_id UUID REFERENCES compras(id) ON DELETE CASCADE,
    producto_id UUID REFERENCES productos_candy(id),
    combo_id UUID REFERENCES combos(id),
    cantidad INTEGER NOT NULL,
    precio_unitario NUMERIC(10, 2) NOT NULL
);

-- 10. RESEÑAS, LISTA DE ESPERA, ALERTAS PREVENTA Y LOGS
CREATE TABLE resenas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pelicula_id UUID REFERENCES peliculas(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    puntuacion INTEGER CHECK (puntuacion >= 1 AND puntuacion <= 5),
    comentario VARCHAR(300),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (pelicula_id, usuario_id)
);

CREATE TABLE lista_espera (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    funcion_id UUID REFERENCES funciones(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    posicion INTEGER NOT NULL,
    notificado BOOLEAN NOT NULL DEFAULT FALSE,
    expira_turno TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (funcion_id, usuario_id)
);

CREATE TABLE alertas_preventa (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pelicula_id UUID REFERENCES peliculas(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    notificado BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (pelicula_id, usuario_id)
);

CREATE TABLE notificaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    titulo VARCHAR(150) NOT NULL,
    mensaje TEXT NOT NULL,
    tipo VARCHAR(30) NOT NULL, -- 'preventa', 'lista_espera', 'cancelacion_funcion'
    pelicula_relacionada_id UUID REFERENCES peliculas(id),
    leida BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE logs_actividad (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_email VARCHAR(150) NOT NULL,
    accion VARCHAR(100) NOT NULL,
    detalle TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. HABILITAR REALTIME PARA BUTACAS Y NOTIFICACIONES
ALTER PUBLICATION supabase_realtime ADD TABLE reservas_butacas;
ALTER PUBLICATION supabase_realtime ADD TABLE notificaciones;

-- 12. FUNCIÓN RPC ATÓMICA: CANCELACIÓN DE FUNCIÓN POR EL CINE
CREATE OR REPLACE FUNCTION cancelar_funcion_atomica(p_funcion_id UUID, p_admin_email VARCHAR)
RETURNS VOID AS $$
DECLARE
    v_compra RECORD;
    v_pelicula_id UUID;
    v_pelicula_titulo VARCHAR;
BEGIN
    -- Obtener datos de la película
    SELECT f.pelicula_id, p.titulo INTO v_pelicula_id, v_pelicula_titulo
    FROM funciones f JOIN peliculas p ON f.pelicula_id = p.id
    WHERE f.id = p_funcion_id;

    -- 1. Marcar función como cancelada
    UPDATE funciones SET estado = 'cancelada' WHERE id = p_funcion_id;

    -- 2. Liberar todas las butacas
    DELETE FROM reservas_butacas WHERE funcion_id = p_funcion_id;

    -- 3. Recorrer compras completadas, acreditar saldo y notificar
    FOR v_compra IN SELECT * FROM compras WHERE funcion_id = p_funcion_id AND estado = 'completada'
    LOOP
        UPDATE compras SET estado = 'cancelada_cine' WHERE id = v_compra.id;

        IF v_compra.usuario_id IS NOT NULL THEN
            -- Acreditar el total pagado + crédito previamente usado
            UPDATE perfiles
            SET credito_disponible = credito_disponible + v_compra.total_pagado + v_compra.credito_usado
            WHERE id = v_compra.usuario_id;

            -- Crear notificación con opción de reubicación
            INSERT INTO notificaciones (usuario_id, titulo, mensaje, tipo, pelicula_relacionada_id)
            VALUES (
                v_compra.usuario_id,
                'Función Cancelada - Crédito Acreditado',
                'Lamentamos informar que la función de "' || v_pelicula_titulo || '" fue cancelada por problemas técnicos. Se acreditaron $' || (v_compra.total_pagado + v_compra.credito_usado) || ' en tu cuenta para que puedas reubicarte en otra función.',
                'cancelacion_funcion',
                v_pelicula_id
            );
        END IF;
    END LOOP;

    -- 4. Registrar en log de auditoría
    INSERT INTO logs_actividad (usuario_email, accion, detalle)
    VALUES (p_admin_email, 'CANCELACION_FUNCION', 'Cancelación atómica de función ID: ' || p_funcion_id);
END;
$$ LANGUAGE plpgsql;
```

---

## 6. Plan de Ejecución Paso a Paso para OpenCode

Sigue este orden estricto de implementación:

1. **Configuración Base & Vercel:**
   * Inicializar/revisar estructura Angular con TypeScript estricto, configurar `environment.ts` con credenciales de Supabase y crear `vercel.json` para el manejo de rutas SPA.
   * Configurar `@angular/pwa` (`ngsw-config.json` y `manifest.webmanifest`).
2. **Base de Datos Supabase:**
   * Generar los archivos `supabase/01_schema_y_realtime.sql` y `supabase/02_seed_datos_iniciales.sql` con datos realistas para pruebas inmediatas.
3. **Autenticación Híbrida (Supabase + Demo):**
   * Implementar `AuthService` soportando tanto el login real con Supabase como las 4 credenciales demo (`admin@cine.com`, `empleado@cine.com`, `cliente@cine.com`, `reportes@cine.com`).
   * Implementar `RoleGuard` dinámico que evalúe el objeto JSON de permisos granulares del usuario.
4. **Módulo Cartelera, Búsqueda, Reseñas y Propuestas (Lazy Loaded):**
   * Vista principal con Top 3 más vendidas, buscador en tiempo real, filtro múltiple por géneros, badge de preventa y calificación promedio.
   * Detalle de película con reseñas visibles antes de comprar.
   * Sección "Próximamente" con suscripción a alertas de preventa y formulario para proponer películas (máximo 1 activa por usuario).
5. **Selector de Butacas en Tiempo Real y Lista de Espera:**
   * Renderizar el mapa exacto de la sala: Filas `A-I` y `L-Q` (`4-20-4`), Filas `J-K` (`2-10-2` accesibles), Filas `R-T` (`4-20-4` VIP con indicador de precio diferencial).
   * Conectar canal de Supabase Realtime a `reservas_butacas` para bloquear asientos en vivo.
   * Si está agotada, habilitar botón de Lista de Espera y lógica de turnos de 15 minutos al liberarse asientos.
6. **Checkout, Candy Bar, Cupones, Pagos y PDF/QR:**
   * Flujo de selección de combos destacados y productos de Candy Bar (con opción de canje por puntos).
   * Aplicación de cupón de bienvenida (verificando uso único en BD) y cupones `+50 años`.
   * Desglose detallado de pago combinando saldo a favor (crédito) + tarjeta/billetera.
   * Generación de PDF descargable con código QR que apunte a `/validar-qr?codigo=<UUID>`.
7. **Módulo Empleado (Escáner QR):**
   * Vista protegida con lector de cámara (`@zxing/ngx-scanner`) + ingreso manual.
   * Validación independiente para ingreso a sala y retiro de Candy Bar, invalidando el QR tras su uso.
8. **Módulo Perfil de Usuario ("Mis Películas", Puntos, Crédito y Cancelación):**
   * Historial visual "Mis películas" con modal para puntuar (1-5 estrellas) y comentar.
   * Gestión de puntos, historial de canjes, estado en listas de espera y botón de cancelación (hasta 2 hs antes) que acredita el dinero como saldo.
9. **Módulo Administración Completo:**
   * Programador de funciones con **asignación automática de salas** y validación estricta de superposición + **30 minutos de limpieza**.
   * Gestión de películas (aceptando propuestas de clientes), precios de preventa, combos, candy, cupones y roles granulares.
   * Botón de **Cancelación Atómica de Función** invocando el RPC `cancelar_funcion_atomica`.
   * Dashboard con gráficos (`Chart.js`), exportación a **PDF y Excel**, y tabla de **Logs de Actividad**.
10. **Verificación Final:**
    * Ejecutar `ng build --configuration production` sin errores de TypeScript para garantizar despliegue limpio en Vercel.