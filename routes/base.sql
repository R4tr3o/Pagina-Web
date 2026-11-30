-- 1. Habilitar el soporte de claves foráneas en SQLite
PRAGMA foreign_keys = ON;

-- Las tablas se crean solo si faltan para poder importar este archivo más de una vez.
-- 2. Tabla de Grupos: cada grupo tiene un identificador y un nombre único.
CREATE TABLE IF NOT EXISTS grupo (
    id_grupo INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE
);

-- 3. Tabla de Usuarios: admin distingue roles; id_grupo puede quedar vacío.
CREATE TABLE IF NOT EXISTS usuarios (
    usuario TEXT PRIMARY KEY,          -- Nombre de usuario único (ej: "jdoe")
    nombre TEXT NOT NULL,               -- Nombre completo de la persona
    password_hash TEXT,                 -- Contraseña cifrada para iniciar sesión
    id_grupo INTEGER,                   -- ID del grupo (relación 1 a muchos)
    admin INTEGER DEFAULT 0,            -- 0 = Usuario normal, 1 = Administrador
    foto TEXT,                          -- Ruta o nombre del archivo de la foto
    FOREIGN KEY (id_grupo) REFERENCES grupo(id_grupo) ON DELETE SET NULL
);

-- 4. Tabla de Mensajes: cada mensaje pertenece a un grupo y a una cuenta.
-- Al borrar un grupo o usuario se eliminan sus mensajes relacionados.
CREATE TABLE IF NOT EXISTS mensajes (
    id_mensajes INTEGER PRIMARY KEY AUTOINCREMENT,
    fecha_hora DATETIME DEFAULT CURRENT_TIMESTAMP, -- Se genera automáticamente
    id_grupo INTEGER NOT NULL,
    usuario TEXT NOT NULL,
    texto TEXT NOT NULL,
    FOREIGN KEY (id_grupo) REFERENCES grupo(id_grupo) ON DELETE CASCADE,
    FOREIGN KEY (usuario) REFERENCES usuarios(usuario) ON DELETE CASCADE
);

-- DATOS DE PRUEBA: INSERT OR IGNORE permite volver a importar sin duplicar grupos/cuentas.
INSERT OR IGNORE INTO grupo (nombre) VALUES ('Desarrollo');
INSERT OR IGNORE INTO grupo (nombre) VALUES ('Diseño');

INSERT OR IGNORE INTO usuarios (usuario, nombre, id_grupo, admin, foto)
VALUES (
    'ivan', 'Iván Guerrero',
    (SELECT id_grupo FROM grupo WHERE nombre = 'Desarrollo'),
    1, '611a97b810bb618d742a2b69473d6303.jpg'
);

INSERT OR IGNORE INTO usuarios (usuario, nombre, id_grupo, admin, foto)
VALUES (
    'Marcos', 'Marcos García',
    (SELECT id_grupo FROM grupo WHERE nombre = 'Desarrollo'),
    0, '82ca7b4371a7fa599b7e32ac5ee7414c.jpg'
);

INSERT OR IGNORE INTO usuarios (usuario, nombre, id_grupo, admin, foto)
VALUES (
    'Jose', 'José Gonzalez',
    (SELECT id_grupo FROM grupo WHERE nombre = 'Diseño'),
    0, '1ab721620990f850c494734d55e654cc.jpg'
);

INSERT OR IGNORE INTO usuarios (usuario, nombre, id_grupo, admin, foto)
VALUES (
    'Pepe', 'Pepe Ramos',
    (SELECT id_grupo FROM grupo WHERE nombre = 'Diseño'),
    0, 'dc32961fef1f7702e304f30deafce041.jpg'
);

-- Actualiza referencias de fotos de versiones anteriores del proyecto.
UPDATE usuarios
SET foto = '611a97b810bb618d742a2b69473d6303.jpg'
WHERE usuario = 'ivan' AND foto = 'foto_ivan.jpg';

UPDATE usuarios
SET foto = '82ca7b4371a7fa599b7e32ac5ee7414c.jpg'
WHERE usuario = 'Marcos' AND foto = 'foto_marcos.jpg';

UPDATE usuarios
SET foto = '1ab721620990f850c494734d55e654cc.jpg'
WHERE usuario = 'Jose' AND foto = 'foto_jose.jpg';

UPDATE usuarios
SET foto = 'dc32961fef1f7702e304f30deafce041.jpg'
WHERE usuario = 'Pepe'
  AND (foto IS NULL OR foto = '' OR foto = 'foto_pepe.jpg');

-- Añade el saludo inicial solo si aún no existe en el historial.
INSERT INTO mensajes (id_grupo, usuario, texto)
SELECT grupo.id_grupo, 'ivan', '¡Hola! Bienvenidos al chat del grupo de Desarrollo.'
FROM grupo
WHERE grupo.nombre = 'Desarrollo'
  AND NOT EXISTS (
      SELECT 1 FROM mensajes
      WHERE usuario = 'ivan'
        AND texto = '¡Hola! Bienvenidos al chat del grupo de Desarrollo.'
  );
