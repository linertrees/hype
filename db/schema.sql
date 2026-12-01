-- Tabla de pre-registro de la landing de Hype (MySQL 8 / MariaDB de Hostinger).
-- Ejecutar una vez desde phpMyAdmin en la base creada para la landing.
CREATE TABLE IF NOT EXISTS registros (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  tipo           ENUM('natural','host') NOT NULL DEFAULT 'natural',
  nombre         VARCHAR(120) NOT NULL,
  email          VARCHAR(190) NOT NULL,
  whatsapp       VARCHAR(40)  NULL,
  zona           VARCHAR(80)  NOT NULL,
  empresa        VARCHAR(160) NULL COMMENT 'Razón social o nombre del local (solo Host)',
  rif            VARCHAR(20)  NULL,
  moods          VARCHAR(200) NULL COMMENT 'Lista separada por comas',
  fuente         VARCHAR(60)  NOT NULL DEFAULT 'landing' COMMENT 'utm o canal de origen',
  ip             VARCHAR(64)  NULL,
  creado_en      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_email_tipo (email, tipo),
  KEY idx_zona (zona),
  KEY idx_creado (creado_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
