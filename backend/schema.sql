-- Car catalogue schema (idempotent)
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(80)  NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS cars (
  id                 SERIAL PRIMARY KEY,
  brand              VARCHAR(60)   NOT NULL,
  model              VARCHAR(60)   NOT NULL,
  generation         VARCHAR(60),
  year               INTEGER       NOT NULL CHECK (year >= 1980),
  vin                VARCHAR(17)   UNIQUE,
  price_usd          NUMERIC(12,2) NOT NULL CHECK (price_usd > 0),
  mileage_km         INTEGER       NOT NULL CHECK (mileage_km >= 0),
  fuel_type          VARCHAR(20)   NOT NULL CHECK (fuel_type IN ('petrol','diesel','hybrid','electric','lpg')),
  transmission       VARCHAR(20)   NOT NULL CHECK (transmission IN ('automatic','manual')),
  body_type          VARCHAR(20),
  engine_volume      NUMERIC(3,1)  CHECK (engine_volume IS NULL OR engine_volume > 0),
  drive_type         VARCHAR(10),
  color              VARCHAR(30),
  location_country   VARCHAR(60)   NOT NULL DEFAULT 'South Korea',
  location_city      VARCHAR(60),
  description        TEXT,
  export_notes       TEXT,
  status             VARCHAR(10)   NOT NULL DEFAULT 'draft'
                     CHECK (status IN ('draft','available','reserved','sold','archived')),
  created_by_user_id INTEGER       REFERENCES users(id) ON DELETE SET NULL,
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS cars_status_idx ON cars (status);
CREATE INDEX IF NOT EXISTS cars_brand_model_idx ON cars (LOWER(brand), LOWER(model));
CREATE INDEX IF NOT EXISTS cars_price_idx ON cars (price_usd);

CREATE TABLE IF NOT EXISTS car_images (
  id         SERIAL PRIMARY KEY,
  car_id     INTEGER      NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  image_url  VARCHAR(500) NOT NULL,
  is_main    BOOLEAN      NOT NULL DEFAULT FALSE,
  sort_order INTEGER      NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS car_images_car_idx ON car_images (car_id);
CREATE UNIQUE INDEX IF NOT EXISTS car_images_one_main ON car_images (car_id) WHERE is_main;

CREATE TABLE IF NOT EXISTS favorites (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  car_id     INTEGER     NOT NULL REFERENCES cars(id)  ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT favorites_user_car_unique UNIQUE (user_id, car_id)
);
CREATE INDEX IF NOT EXISTS favorites_car_idx ON favorites (car_id);

CREATE TABLE IF NOT EXISTS car_status_history (
  id                 SERIAL PRIMARY KEY,
  car_id             INTEGER     NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  old_status         VARCHAR(10),
  new_status         VARCHAR(10) NOT NULL,
  changed_by_user_id INTEGER     NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  comment            VARCHAR(300),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS car_status_history_car_idx ON car_status_history (car_id, created_at DESC);
