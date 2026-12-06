-- Tabla del preregistro de la landing de Hype (MySQL 8 / MariaDB de Hostinger)
-- No hace falta correrla a mano: la web la crea sola en el primer registro.
-- Queda aquí como referencia o por si prefieres crearla desde phpMyAdmin.
CREATE TABLE IF NOT EXISTS preregistro (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  rol         ENUM('explorador','host') NOT NULL,
  nombre      VARCHAR(120) NOT NULL,
  canal       ENUM('whatsapp','correo') NOT NULL,
  contacto    VARCHAR(190) NOT NULL,
  usuario     VARCHAR(30)  NULL COMMENT 'Explorador: @ deseado (no garantizado). Host: Instagram del negocio',
  pais        VARCHAR(60)  NULL,
  ciudad      VARCHAR(80)  NULL,
  negocio     VARCHAR(160) NULL,
  tipo_host   ENUM('negocio','productora','ticketera') NULL,
  lat         DECIMAL(9,6) NULL,
  lng         DECIMAL(9,6) NULL,
  respuestas  TEXT         NOT NULL COMMENT 'JSON con el resto de respuestas del form',
  fuente      VARCHAR(60)  NOT NULL DEFAULT 'landing',
  ip          VARCHAR(64)  NULL,
  consentimiento_en TIMESTAMP NULL COMMENT 'Cuándo aceptó la Política de privacidad',
  politica_version  VARCHAR(20) NULL COMMENT 'Versión de la política que aceptó',
  creado_en   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_rol (rol),
  KEY idx_contacto (contacto),
  KEY idx_creado (creado_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Si la tabla ya existía antes del 6 dic 2026, la web agrega sola estas dos columnas.
-- A mano sería:
-- ALTER TABLE preregistro ADD COLUMN consentimiento_en TIMESTAMP NULL, ADD COLUMN politica_version VARCHAR(20) NULL;
