-- Tabla de pre-registro de la landing de Hype (MySQL 8 / MariaDB de Hostinger)
-- Ejecutar una vez desde phpMyAdmin en la base creada para la landing
CREATE TABLE IF NOT EXISTS registros (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  tipo           ENUM('natural','host') NOT NULL DEFAULT 'natural' COMMENT 'host = organiza eventos o tiene un local',
  nombre         VARCHAR(80)  NOT NULL,
  apellido       VARCHAR(80)  NOT NULL,
  email          VARCHAR(190) NOT NULL,
  whatsapp       VARCHAR(40)  NOT NULL,
  username       VARCHAR(20)  NOT NULL COMMENT '@ apartado en Hype, sin la arroba',
  intereses      VARCHAR(200) NOT NULL COMMENT 'Jaipeados, separados por coma',
  impulso        VARCHAR(40)  NOT NULL COMMENT 'Interés que impulsó',
  fuente         VARCHAR(60)  NOT NULL DEFAULT 'landing' COMMENT 'utm o canal de origen',
  ip             VARCHAR(64)  NULL,
  creado_en      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_email (email),
  UNIQUE KEY uq_username (username),
  KEY idx_impulso (impulso),
  KEY idx_creado (creado_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
