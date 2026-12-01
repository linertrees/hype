-- Tabla de pre-registro de la landing de Hype (MySQL 8 / MariaDB de Hostinger)
-- Ejecutar una vez desde phpMyAdmin en la base creada para la landing
-- Cada envío es una fila; el @ es solo un deseo y no se reserva
CREATE TABLE IF NOT EXISTS registros (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  perfil           ENUM('explorador','organizador') NOT NULL COMMENT 'Encontrar planes u Organizar eventos',
  estado_revision  ENUM('pendiente','aprobado','rechazado') NOT NULL DEFAULT 'pendiente',

  -- Ambos perfiles
  nombre_completo  VARCHAR(160) NOT NULL,
  contacto_canal   ENUM('whatsapp','correo','instagram','tiktok') NOT NULL,
  contacto_valor   VARCHAR(190) NOT NULL,

  -- Encontrar planes
  username_deseado VARCHAR(20)  NULL COMMENT '@ que le gustaría, sin arroba, no garantizado',
  intereses        VARCHAR(200) NULL COMMENT 'Jaipeados, separados por coma',
  impulso          VARCHAR(40)  NULL COMMENT 'Interés que impulsó',
  invitado_nombre  VARCHAR(120) NULL COMMENT 'Con quién saldría',
  invitado_canal   ENUM('whatsapp','correo','instagram','tiktok') NULL,
  invitado_valor   VARCHAR(190) NULL,

  -- Organizar eventos
  nombre_local     VARCHAR(160) NULL,
  referencia       VARCHAR(200) NULL,
  lat              DECIMAL(9,6) NULL,
  lng              DECIMAL(9,6) NULL,

  fuente           VARCHAR(60)  NOT NULL DEFAULT 'landing' COMMENT 'utm o canal de origen',
  ip               VARCHAR(64)  NULL,
  creado_en        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  KEY idx_perfil (perfil),
  KEY idx_contacto (contacto_valor),
  KEY idx_username (username_deseado),
  KEY idx_creado (creado_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
