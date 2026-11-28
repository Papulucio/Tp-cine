INSERT INTO roles (id, nombre, permisos) VALUES
    ('a1111111-1111-4111-8111-111111111111', 'administrador', '{"reportes":true,"peliculas":true,"funciones":true,"candy":true,"roles":true,"validar_qr":true,"compras":true,"resenas":true,"propuestas":true,"perfil":true}'),
    ('a2222222-2222-4222-8222-222222222222', 'empleado', '{"validar_qr":true,"perfil":true}'),
    ('a3333333-3333-4333-8333-333333333333', 'cliente', '{"compras":true,"resenas":true,"propuestas":true,"perfil":true}'),
    ('a4444444-4444-4444-8444-444444444444', 'reportes', '{"reportes":true,"perfil":true}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO perfiles (id, email, nombre, apellido, fecha_nacimiento, tipo_sangre, color_ojos, dias_vacaciones, rol_id, puntos_acumulados, credito_disponible) VALUES
    ('11111111-1111-4111-8111-111111111111', 'admin@cine.com', 'Ana', 'Administradora', '1980-05-12', 'O+', 'Marron', 25, 'a1111111-1111-4111-8111-111111111111', 0, 0),
    ('22222222-2222-4222-8222-222222222222', 'empleado@cine.com', 'Ezequiel', 'Boleteria', '1994-09-03', 'A+', 'Negro', 14, 'a2222222-2222-4222-8222-222222222222', 0, 0),
    ('33333333-3333-4333-8333-333333333333', 'cliente@cine.com', 'Camila', 'Cliente', '1996-02-20', 'B+', 'Verde', 18, 'a3333333-3333-4333-8333-333333333333', 1250, 2500),
    ('44444444-4444-4444-8444-444444444444', 'reportes@cine.com', 'Ramiro', 'Reportes', '1988-11-30', 'AB+', 'Azul', 20, 'a4444444-4444-4444-8444-444444444444', 0, 0)
ON CONFLICT (id) DO NOTHING;

INSERT INTO generos (id, nombre) VALUES
    (1, 'Accion'), (2, 'Aventura'), (3, 'Ciencia ficcion'), (4, 'Drama'),
    (5, 'Comedia'), (6, 'Terror'), (7, 'Animacion'), (8, 'Romance')
ON CONFLICT (id) DO NOTHING;

INSERT INTO peliculas (id, titulo, sinopsis, duracion_minutos, imagen_url, clasificacion_edad, es_estreno_proximo, fecha_estreno, tiene_preventa, precio_preventa, precio_regular, activa) VALUES
    ('c1111111-1111-4111-8111-111111111111', 'Neon Horizon', 'Un piloto de drones descubre que la ciudad que protege es una simulacion. Debera elegir entre la verdad y la supervivencia.', 118, '', 'ATP', FALSE, CURRENT_DATE - 10, FALSE, NULL, 6500, TRUE),
    ('c2222222-2222-4222-8222-222222222222', 'La Ultima Estacion', 'Tres desconocidos comparten un tren nocturno que nunca llega a destino. Cada uno guarda una parte de la misma historia.', 105, '', '+13', FALSE, CURRENT_DATE - 5, FALSE, NULL, 5800, TRUE),
    ('c3333333-3333-4333-8333-333333333333', 'Reino de Ceniza', 'Una guerrera exiliada regresa al reino que la expulso para impedir que un antiguo fuego vuelva a consumirlo todo.', 130, '', '+13', FALSE, CURRENT_DATE - 20, FALSE, NULL, 7200, TRUE),
    ('c4444444-4444-4444-8444-444444444444', 'Micro Mundo', 'Una familia de insectos descubre que su jardin sera demolido y emprende un viaje epico hacia un nuevo hogar.', 96, '', 'ATP', FALSE, CURRENT_DATE - 30, FALSE, NULL, 5200, TRUE),
    ('c5555555-5555-4555-8555-555555555555', 'El Visitante', 'Una casa aislada recibe la visita de alguien que conoce cada secreto de sus habitantes.', 102, '', '+18', FALSE, CURRENT_DATE - 2, FALSE, NULL, 6000, TRUE),
    ('c6666666-6666-4666-8666-666666666666', 'Galaxia Perdida', 'Una expedicion hacia el borde de la galaxia encuentra una senal que podria cambiar todo lo que sabemos del universo.', 124, '', 'ATP', TRUE, CURRENT_DATE + 12, TRUE, 5500, 7500, TRUE),
    ('c7777777-7777-4777-8777-777777777777', 'El Ultimo Verano', 'Dos amigas se reencuentran despues de veinte anos en el pueblo donde crecieron.', 110, '', '+13', TRUE, CURRENT_DATE + 25, TRUE, 4900, 6800, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO peliculas_generos (pelicula_id, genero_id)
SELECT p.id, g.id FROM peliculas p CROSS JOIN generos g
WHERE (p.titulo = 'Neon Horizon' AND g.id IN (1,3))
   OR (p.titulo = 'La Ultima Estacion' AND g.id IN (4,8))
   OR (p.titulo = 'Reino de Ceniza' AND g.id IN (1,2))
   OR (p.titulo = 'Micro Mundo' AND g.id IN (7,5))
   OR (p.titulo = 'El Visitante' AND g.id IN (6,4))
   OR (p.titulo = 'Galaxia Perdida' AND g.id IN (3,2))
   OR (p.titulo = 'El Ultimo Verano' AND g.id IN (4,8))
ON CONFLICT DO NOTHING;

INSERT INTO salas (id, nombre, capacidad_total) VALUES
    (1, 'Sala 1', 532), (2, 'Sala 2', 532), (3, 'Sala 3', 532)
ON CONFLICT (id) DO NOTHING;

INSERT INTO funciones (id, pelicula_id, sala_id, fecha_hora_inicio, fecha_hora_fin, formato, idioma, estado) VALUES
    ('b1111111-1111-4111-8111-111111111111', 'c1111111-1111-4111-8111-111111111111', 1, CURRENT_DATE + 1 + TIME '14:00', CURRENT_DATE + 1 + TIME '14:00' + INTERVAL '118 minutes', '2D', 'Castellano', 'programada'),
    ('b2222222-2222-4222-8222-222222222222', 'c2222222-2222-4222-8222-222222222222', 2, CURRENT_DATE + 1 + TIME '16:30', CURRENT_DATE + 1 + TIME '16:30' + INTERVAL '105 minutes', '3D', 'Subtitulada', 'programada'),
    ('b3333333-3333-4333-8333-333333333333', 'c3333333-3333-4333-8333-333333333333', 3, CURRENT_DATE + 1 + TIME '19:00', CURRENT_DATE + 1 + TIME '19:00' + INTERVAL '130 minutes', '2D', 'Castellano', 'programada'),
    ('b4444444-4444-4444-8444-444444444444', 'c1111111-1111-4111-8111-111111111111', 1, CURRENT_DATE + 1 + TIME '18:00', CURRENT_DATE + 1 + TIME '18:00' + INTERVAL '118 minutes', '4D', 'Castellano', 'programada'),
    ('b5555555-5555-4555-8555-555555555555', 'c5555555-5555-4555-8555-555555555555', 2, CURRENT_DATE + 1 + TIME '20:00', CURRENT_DATE + 1 + TIME '20:00' + INTERVAL '102 minutes', '2D', 'Subtitulada', 'programada'),
    ('b6666666-6666-4666-8666-666666666666', 'c4444444-4444-4444-8444-444444444444', 1, CURRENT_DATE + 2 + TIME '15:00', CURRENT_DATE + 2 + TIME '15:00' + INTERVAL '96 minutes', '2D', 'Castellano', 'programada'),
    ('b7777777-7777-4777-8777-777777777777', 'c3333333-3333-4333-8333-333333333333', 3, CURRENT_DATE + 2 + TIME '18:00', CURRENT_DATE + 2 + TIME '18:00' + INTERVAL '130 minutes', '5D', 'Castellano', 'programada'),
    ('b8888888-8888-4888-8888-888888888888', 'c2222222-2222-4222-8222-222222222222', 1, CURRENT_DATE + 3 + TIME '20:00', CURRENT_DATE + 3 + TIME '20:00' + INTERVAL '105 minutes', '2D', 'Subtitulada', 'programada')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reservas_butacas (funcion_id, fila, numero, tipo_butaca)
SELECT f.id, CHR(l.codigo), n.numero,
       CASE WHEN CHR(l.codigo) IN ('J','K') THEN 'discapacidad'
            WHEN CHR(l.codigo) IN ('R','S','T') THEN 'vip'
            ELSE 'estandar' END
FROM funciones f
CROSS JOIN generate_series(65, 84) AS l(codigo)
CROSS JOIN generate_series(1, 28) AS n(numero)
WHERE CHR(l.codigo) NOT IN ('J','K') OR n.numero <= 14
ON CONFLICT (funcion_id, fila, numero) DO NOTHING;

INSERT INTO productos_candy (id, nombre, categoria, precio, costo_puntos, activo) VALUES
    ('d1111111-1111-4111-8111-111111111111', 'Pochoclos grandes', 'Pochoclos', 4500, 300, TRUE),
    ('d2222222-2222-4222-8222-222222222222', 'Pochoclos medianos', 'Pochoclos', 3200, 220, TRUE),
    ('d3333333-3333-4333-8333-333333333333', 'Gaseosa 500ml', 'Bebidas', 2500, 180, TRUE),
    ('d4444444-4444-4444-8444-444444444444', 'Agua mineral', 'Bebidas', 1500, 100, TRUE),
    ('d5555555-5555-4555-8555-555555555555', 'Cerveza artesanal', 'Bebidas', 3800, 260, TRUE),
    ('d6666666-6666-4666-8666-666666666666', 'Mani tostado', 'Golosinas', 1900, 130, TRUE),
    ('d7777777-7777-4777-8777-777777777777', 'Chocolate', 'Golosinas', 2200, 150, TRUE),
    ('d8888888-8888-4888-8888-888888888888', 'Alfajores', 'Golosinas', 2800, 190, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO combos (id, nombre, descripcion, precio_fijo, destacado, activo) VALUES
    ('e1111111-1111-4111-8111-111111111111', 'Combo Pareja', 'Entrada + pochoclos grandes + 2 gaseosas', 12900, TRUE, TRUE),
    ('e2222222-2222-4222-8222-222222222222', 'Combo Familia', 'Entradas + pochoclos + gaseosas + golosinas', 24900, TRUE, TRUE),
    ('e3333333-3333-4333-8333-333333333333', 'Combo Solitario', 'Entrada + pochoclos medianos + gaseosa', 8900, TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO configuracion_cine (clave, valor) VALUES
    ('porcentaje_bienvenida', '20'),
    ('puntos_entrada_gratis', '500'),
    ('recargo_vip', '1500'),
    ('minutos_limpieza', '30'),
    ('minutos_bloqueo', '8'),
    ('minutos_turno_espera', '15')
ON CONFLICT (clave) DO NOTHING;

INSERT INTO cupones (id, codigo, porcentaje_descuento, solo_mayores_50, activo) VALUES
    ('f1111111-1111-4111-8111-111111111111', 'BIENVENIDA20', 20, FALSE, TRUE),
    ('f2222222-2222-4222-8222-222222222222', 'MAYORES50', 25, TRUE, TRUE),
    ('f3333333-3333-4333-8333-333333333333', 'CINE10', 10, FALSE, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO compras (id, usuario_id, funcion_id, codigo_qr, subtotal, descuento_aplicado, credito_usado, total_pagado, metodo_pago, puntos_ganados, estado) VALUES
    ('99999999-9999-4999-8999-999999999999', '33333333-3333-4333-8333-333333333333', 'b1111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 13000, 0, 0, 13000, 'Tarjeta de credito', 13, 'completada')
ON CONFLICT (id) DO NOTHING;

UPDATE reservas_butacas
SET estado = 'ocupada', compra_id = '99999999-9999-4999-8999-999999999999', usuario_id = '33333333-3333-4333-8333-333333333333'
WHERE funcion_id = 'b1111111-1111-4111-8111-111111111111'
  AND fila IN ('F','G','R') AND numero IN (5, 6, 7, 12);

INSERT INTO compras_candy (compra_id, producto_id, cantidad, precio_unitario) VALUES
    ('99999999-9999-4999-8999-999999999999', 'd1111111-1111-4111-8111-111111111111', 1, 4500)
ON CONFLICT DO NOTHING;

INSERT INTO resenas (pelicula_id, usuario_id, puntuacion, comentario) VALUES
    ('c1111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 5, 'Increible experiencia visual, la 4D vale cada peso.'),
    ('c2222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333', 4, 'Un final inesperado, muy recomendable.'),
    ('c1111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444444', 4, 'Muy buena, aunque un poco larga.')
ON CONFLICT (pelicula_id, usuario_id) DO NOTHING;

INSERT INTO logs_actividad (usuario_email, accion, detalle) VALUES
    ('admin@cine.com', 'CREACION_FUNCION', 'Funciones iniciales creadas'),
    ('sistema', 'SEED', 'Datos iniciales cargados')
ON CONFLICT DO NOTHING;
