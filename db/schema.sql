-- Tabla de pre-registro de la landing de Hype (MySQL 8 / MariaDB de Hostinger)
-- Ejecutar una vez desde phpMyAdmin en la base creada para la landing
-- Cada envío es una fila; el @ es solo un deseo y no se reserva
CREATE TABLE IF NOT EXISTS registros (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  perfil           ENUM('explorador','organizador') NOT NULL COMMENT 'Encontrar planes u Organizar eventos',
  estado_revision  ENUM('pendiente','aprobado','rechazado') NOT NULL DEFAULT 'pendiente',

  -- Contacto (ambos perfiles)
  nombre           VARCHAR(80)  NOT NULL,
  apellido         VARCHAR(80)  NOT NULL,
  email            VARCHAR(190) NOT NULL,
  whatsapp         VARCHAR(40)  NOT NULL,

  -- Encontrar planes
  username_deseado VARCHAR(20)  NULL COMMENT '@ que le gustaría, sin arroba, no garantizado',
  intereses        VARCHAR(200) NULL COMMENT 'Jaipeados o tipos de evento, separados por coma',
  impulso          VARCHAR(40)  NULL COMMENT 'Interés que impulsó',

  -- Organizar eventos
  rol              VARCHAR(20)  NULL COMMENT 'dueno | empleado | productor | ticketera',
  cargo            VARCHAR(80)  NULL,
  nombre_comercial VARCHAR(160) NULL,
  razon_social     VARCHAR(160) NULL,
  rif              VARCHAR(14)  NULL,
  tipo_local       VARCHAR(60)  NULL,
  aforo            INT UNSIGNED NULL,
  instagram        VARCHAR(60)  NULL,
  estado           VARCHAR(60)  NULL,
  municipio        VARCHAR(80)  NULL,
  sector           VARCHAR(120) NULL,
  direccion        VARCHAR(200) NULL,
  edificio         VARCHAR(120) NULL,
  referencia       VARCHAR(200) NULL,
  lat              DECIMAL(9,6) NULL,
  lng              DECIMAL(9,6) NULL,

  fuente           VARCHAR(60)  NOT NULL DEFAULT 'landing' COMMENT 'utm o canal de origen',
  ip               VARCHAR(64)  NULL,
  creado_en        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  KEY idx_perfil (perfil),
  KEY idx_email (email),
  KEY idx_username (username_deseado),
  KEY idx_rif (rif),
  KEY idx_creado (creado_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
