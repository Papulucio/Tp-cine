CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(50) UNIQUE NOT NULL,
    permisos JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS perfiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    auth_user_id UUID UNIQUE,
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

CREATE TABLE IF NOT EXISTS generos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS peliculas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    titulo VARCHAR(200) NOT NULL,
    sinopsis TEXT NOT NULL,
    duracion_minutos INTEGER NOT NULL,
    imagen_url TEXT NOT NULL,
    clasificacion_edad VARCHAR(10) NOT NULL DEFAULT 'ATP',
    es_estreno_proximo BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_estreno DATE NOT NULL,
    tiene_preventa BOOLEAN NOT NULL DEFAULT FALSE,
    precio_preventa NUMERIC(10, 2),
    precio_regular NUMERIC(10, 2) NOT NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS peliculas_generos (
    pelicula_id UUID REFERENCES peliculas(id) ON DELETE CASCADE,
    genero_id INTEGER REFERENCES generos(id) ON DELETE CASCADE,
    PRIMARY KEY (pelicula_id, genero_id)
);

CREATE TABLE IF NOT EXISTS propuestas_peliculas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT NOT NULL,
    motivo TEXT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_una_propuesta_activa ON propuestas_peliculas (usuario_id) WHERE (estado = 'pendiente');

CREATE TABLE IF NOT EXISTS salas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL,
    capacidad_total INTEGER NOT NULL DEFAULT 532
);

CREATE TABLE IF NOT EXISTS funciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pelicula_id UUID REFERENCES peliculas(id) ON DELETE CASCADE,
    sala_id INTEGER REFERENCES salas(id),
    fecha_hora_inicio TIMESTAMPTZ NOT NULL,
    fecha_hora_fin TIMESTAMPTZ NOT NULL,
    formato VARCHAR(10) NOT NULL,
    idioma VARCHAR(20) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'programada',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservas_butacas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    funcion_id UUID REFERENCES funciones(id) ON DELETE CASCADE,
    fila CHAR(1) NOT NULL,
    numero INTEGER NOT NULL,
    tipo_butaca VARCHAR(20) NOT NULL DEFAULT 'estandar',
    estado VARCHAR(20) NOT NULL DEFAULT 'disponible',
    usuario_id UUID REFERENCES perfiles(id),
    bloqueada_hasta TIMESTAMPTZ,
    compra_id UUID,
    UNIQUE (funcion_id, fila, numero)
);

CREATE TABLE IF NOT EXISTS productos_candy (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL,
    categoria VARCHAR(50) NOT NULL,
    precio NUMERIC(10, 2) NOT NULL,
    costo_puntos INTEGER,
    imagen_url TEXT,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS combos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT NOT NULL,
    precio_fijo NUMERIC(10, 2) NOT NULL,
    destacado BOOLEAN NOT NULL DEFAULT TRUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS configuracion_cine (
    clave VARCHAR(50) PRIMARY KEY,
    valor TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cupones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    codigo VARCHAR(50) UNIQUE NOT NULL,
    porcentaje_descuento INTEGER NOT NULL,
    solo_mayores_50 BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS compras (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES perfiles(id),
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
    estado VARCHAR(20) NOT NULL DEFAULT 'completada',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compras_candy (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    compra_id UUID REFERENCES compras(id) ON DELETE CASCADE,
    producto_id UUID REFERENCES productos_candy(id),
    combo_id UUID REFERENCES combos(id),
    cantidad INTEGER NOT NULL,
    precio_unitario NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS resenas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pelicula_id UUID REFERENCES peliculas(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    puntuacion INTEGER CHECK (puntuacion >= 1 AND puntuacion <= 5),
    comentario VARCHAR(300),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (pelicula_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS lista_espera (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    funcion_id UUID REFERENCES funciones(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    posicion INTEGER NOT NULL,
    notificado BOOLEAN NOT NULL DEFAULT FALSE,
    expira_turno TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (funcion_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS alertas_preventa (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pelicula_id UUID REFERENCES peliculas(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    notificado BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (pelicula_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS notificaciones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID REFERENCES perfiles(id) ON DELETE CASCADE,
    titulo VARCHAR(150) NOT NULL,
    mensaje TEXT NOT NULL,
    tipo VARCHAR(30) NOT NULL,
    pelicula_relacionada_id UUID REFERENCES peliculas(id),
    leida BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS logs_actividad (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_email VARCHAR(150) NOT NULL,
    accion VARCHAR(100) NOT NULL,
    detalle TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reservas_funcion ON reservas_butacas (funcion_id);
CREATE INDEX IF NOT EXISTS idx_compras_funcion ON compras (funcion_id);
CREATE INDEX IF NOT EXISTS idx_funciones_inicio ON funciones (fecha_hora_inicio);

DO $$
DECLARE t RECORD;
BEGIN
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
        IF NOT EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = 'public' AND tablename = t.tablename AND policyname = 'acceso_demo_total'
        ) THEN
            EXECUTE format(
                'CREATE POLICY acceso_demo_total ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)',
                t.tablename
            );
        END IF;
    END LOOP;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'reservas_butacas') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE reservas_butacas;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notificaciones') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE notificaciones;
    END IF;
END $$;

CREATE OR REPLACE FUNCTION asignar_sala_automatica(
    p_pelicula_id UUID,
    p_inicio TIMESTAMPTZ,
    p_duracion INTEGER,
    p_sala_preferida INTEGER DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
    v_sala RECORD;
    v_fin TIMESTAMPTZ;
BEGIN
    v_fin := p_inicio + (p_duracion || ' minutes')::INTERVAL;
    FOR v_sala IN SELECT * FROM salas ORDER BY CASE WHEN id = p_sala_preferida THEN 0 ELSE 1 END, id LOOP
        IF NOT EXISTS (
            SELECT 1 FROM funciones f
            JOIN peliculas p ON p.id = f.pelicula_id
            WHERE f.sala_id = v_sala.id
              AND f.estado <> 'cancelada'
              AND p_inicio < (f.fecha_hora_fin + INTERVAL '30 minutes')
              AND (v_fin + INTERVAL '30 minutes') > f.fecha_hora_inicio
        ) THEN
            RETURN v_sala.id;
        END IF;
    END LOOP;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION cancelar_funcion_atomica(p_funcion_id UUID, p_admin_email VARCHAR)
RETURNS VOID AS $$
DECLARE
    v_compra RECORD;
    v_pelicula_id UUID;
    v_pelicula_titulo VARCHAR;
BEGIN
    SELECT f.pelicula_id, p.titulo INTO v_pelicula_id, v_pelicula_titulo
    FROM funciones f JOIN peliculas p ON f.pelicula_id = p.id
    WHERE f.id = p_funcion_id;

    UPDATE funciones SET estado = 'cancelada' WHERE id = p_funcion_id;
    DELETE FROM reservas_butacas WHERE funcion_id = p_funcion_id;

    FOR v_compra IN SELECT * FROM compras WHERE funcion_id = p_funcion_id AND estado = 'completada' LOOP
        UPDATE compras SET estado = 'cancelada_cine' WHERE id = v_compra.id;
        IF v_compra.usuario_id IS NOT NULL THEN
            UPDATE perfiles
            SET credito_disponible = credito_disponible + v_compra.total_pagado + v_compra.credito_usado
            WHERE id = v_compra.usuario_id;
            INSERT INTO notificaciones (usuario_id, titulo, mensaje, tipo, pelicula_relacionada_id)
            VALUES (
                v_compra.usuario_id,
                'Funcion Cancelada - Credito Acreditado',
                'La funcion de ' || COALESCE(v_pelicula_titulo, 'la pelicula') || ' fue cancelada. Se acredito $' || (v_compra.total_pagado + v_compra.credito_usado) || ' para reubicarte.',
                'cancelacion_funcion',
                v_pelicula_id
            );
        END IF;
    END LOOP;

    INSERT INTO logs_actividad (usuario_email, accion, detalle)
    VALUES (p_admin_email, 'CANCELACION_FUNCION', 'Cancelacion atomica de funcion ID: ' || p_funcion_id);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION crear_compra_atomica(
    p_usuario_id UUID,
    p_funcion_id UUID,
    p_butacas JSONB,
    p_candy JSONB,
    p_subtotal NUMERIC,
    p_descuento NUMERIC,
    p_credito NUMERIC,
    p_total NUMERIC,
    p_metodo VARCHAR,
    p_puntos INTEGER
)
RETURNS UUID AS $$
DECLARE
    v_compra_id UUID;
    v_butaca JSONB;
    v_item JSONB;
BEGIN
    INSERT INTO compras (usuario_id, funcion_id, subtotal, descuento_aplicado, credito_usado, total_pagado, metodo_pago, puntos_ganados)
    VALUES (p_usuario_id, p_funcion_id, p_subtotal, p_descuento, p_credito, p_total, p_metodo, p_puntos)
    RETURNING id INTO v_compra_id;

    FOR v_butaca IN SELECT * FROM jsonb_array_elements(p_butacas) LOOP
        UPDATE reservas_butacas
        SET estado = 'ocupada', compra_id = v_compra_id, usuario_id = p_usuario_id, bloqueada_hasta = NULL
        WHERE funcion_id = p_funcion_id
          AND fila = v_butaca->>'fila'
          AND numero = (v_butaca->>'numero')::INTEGER
          AND estado IN ('disponible', 'seleccionada');
    END LOOP;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_candy) LOOP
        INSERT INTO compras_candy (compra_id, producto_id, combo_id, cantidad, precio_unitario)
        VALUES (
            v_compra_id,
            NULLIF(v_item->>'producto_id', '')::UUID,
            NULLIF(v_item->>'combo_id', '')::UUID,
            (v_item->>'cantidad')::INTEGER,
            (v_item->>'precio_unitario')::NUMERIC
        );
    END LOOP;

    IF p_usuario_id IS NOT NULL THEN
        UPDATE perfiles
        SET puntos_acumulados = puntos_acumulados + p_puntos,
            credito_disponible = GREATEST(credito_disponible - p_credito, 0)
        WHERE id = p_usuario_id;
    END IF;

    RETURN v_compra_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION validar_qr_code(p_codigo UUID, p_tipo VARCHAR)
RETURNS JSONB AS $$
DECLARE
    v_compra RECORD;
    v_campo VARCHAR;
BEGIN
    SELECT * INTO v_compra FROM compras WHERE codigo_qr = p_codigo;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', FALSE, 'mensaje', 'Codigo QR no encontrado');
    END IF;
    IF v_compra.estado <> 'completada' THEN
        RETURN jsonb_build_object('ok', FALSE, 'mensaje', 'La compra fue cancelada');
    END IF;

    v_campo := CASE WHEN p_tipo = 'candy' THEN 'qr_candy_usado' ELSE 'qr_cine_usado' END;
    IF p_tipo = 'candy' AND v_compra.qr_candy_usado THEN
        RETURN jsonb_build_object('ok', FALSE, 'mensaje', 'El candy bar ya fue retirado');
    END IF;
    IF p_tipo = 'cine' AND v_compra.qr_cine_usado THEN
        RETURN jsonb_build_object('ok', FALSE, 'mensaje', 'La entrada ya fue escaneada');
    END IF;

    EXECUTE format('UPDATE compras SET %I = TRUE WHERE id = $1', v_campo) USING v_compra.id;
    INSERT INTO logs_actividad (usuario_email, accion, detalle)
    VALUES ('sistema', 'VALIDACION_QR', p_tipo || ' - compra ' || v_compra.id);

    RETURN jsonb_build_object(
        'ok', TRUE,
        'mensaje', CASE WHEN p_tipo = 'candy' THEN 'Candy bar entregado' ELSE 'Ingreso permitido' END,
        'compra_id', v_compra.id
    );
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION cancelar_compra_usuario(p_compra_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_compra RECORD;
    v_primero RECORD;
BEGIN
    SELECT * INTO v_compra FROM compras WHERE id = p_compra_id;
    IF NOT FOUND OR v_compra.estado <> 'completada' THEN
        RETURN jsonb_build_object('ok', FALSE, 'mensaje', 'Compra no cancelable');
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM funciones f
        WHERE f.id = v_compra.funcion_id
          AND f.fecha_hora_inicio > NOW() + INTERVAL '2 hours'
    ) THEN
        RETURN jsonb_build_object('ok', FALSE, 'mensaje', 'Solo se puede cancelar hasta 2 horas antes');
    END IF;

    UPDATE compras SET estado = 'cancelada_usuario' WHERE id = p_compra_id;
    UPDATE reservas_butacas
    SET estado = 'disponible', compra_id = NULL, usuario_id = NULL, bloqueada_hasta = NULL
    WHERE compra_id = p_compra_id;

    IF v_compra.usuario_id IS NOT NULL THEN
        UPDATE perfiles
        SET credito_disponible = credito_disponible + v_compra.total_pagado + v_compra.credito_usado
        WHERE id = v_compra.usuario_id;
    END IF;

    SELECT * INTO v_primero FROM lista_espera
    WHERE funcion_id = v_compra.funcion_id AND notificado = FALSE
    ORDER BY posicion LIMIT 1;

    IF FOUND THEN
        UPDATE lista_espera SET notificado = TRUE, expira_turno = NOW() + INTERVAL '15 minutes' WHERE id = v_primero.id;
        INSERT INTO notificaciones (usuario_id, titulo, mensaje, tipo)
        VALUES (v_primero.usuario_id, 'Hay lugar en tu funcion', 'Se libero una butaca. Tenes 15 minutos para comprar.', 'lista_espera');
    END IF;

    RETURN jsonb_build_object('ok', TRUE, 'mensaje', 'Compra cancelada. Saldo acreditado.');
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION rotar_lista_espera(p_funcion_id UUID)
RETURNS VOID AS $$
DECLARE v_primero RECORD;
BEGIN
    SELECT * INTO v_primero FROM lista_espera
    WHERE funcion_id = p_funcion_id AND notificado = FALSE
    ORDER BY posicion LIMIT 1;
    IF FOUND THEN
        UPDATE lista_espera SET notificado = TRUE, expira_turno = NOW() + INTERVAL '15 minutes' WHERE id = v_primero.id;
        INSERT INTO notificaciones (usuario_id, titulo, mensaje, tipo)
        VALUES (v_primero.usuario_id, 'Tu turno en la lista de espera', 'Tenes 15 minutos para concretar la compra.', 'lista_espera');
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION liberar_butacas_expiradas()
RETURNS INTEGER AS $$
DECLARE v_cantidad INTEGER;
BEGIN
    UPDATE reservas_butacas
    SET estado = 'disponible', usuario_id = NULL, bloqueada_hasta = NULL
    WHERE estado = 'seleccionada' AND bloqueada_hasta < NOW();
    GET DIAGNOSTICS v_cantidad = ROW_COUNT;
    RETURN v_cantidad;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION activar_preventas()
RETURNS INTEGER AS $$
DECLARE v_cantidad INTEGER;
BEGIN
    UPDATE peliculas
    SET es_estreno_proximo = FALSE
    WHERE es_estreno_proximo = TRUE AND fecha_estreno <= CURRENT_DATE;
    GET DIAGNOSTICS v_cantidad = ROW_COUNT;
    RETURN v_cantidad;
END;
$$ LANGUAGE plpgsql;
