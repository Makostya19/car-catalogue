import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { pool } from '../db.js';

if (config.env === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to seed in production without --force (this wipes all data).');
  process.exit(1);
}

const COLORS = { white: '#f4f5f7', black: '#1c1f24', silver: '#aab2bd', gray: '#6b7480', blue: '#2f5d9e', red: '#b3262f', green: '#2f6b4f', beige: '#c8b79a', brown: '#6b4a34' };

const carSvg = (hex) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eef3"/><stop offset="1" stop-color="#c5d0db"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><ellipse cx="330" cy="302" rx="240" ry="14" fill="#0c1b2e" opacity=".18"/><path d="M95 272 L112 220 Q122 198 150 192 L232 178 Q262 124 332 120 L404 120 Q452 126 478 172 L528 186 Q556 194 560 228 L564 272 Q564 288 548 288 L112 288 Q95 288 95 272Z" fill="${hex}"/><path d="M258 180 Q280 142 334 140 L398 140 Q430 143 448 180Z" fill="#0c1b2e" opacity=".78"/><circle cx="190" cy="288" r="40" fill="#14171c"/><circle cx="190" cy="288" r="19" fill="#cfd6dd"/><circle cx="478" cy="288" r="40" fill="#14171c"/><circle cx="478" cy="288" r="19" fill="#cfd6dd"/></svg>`;

// brand, model, generation, year, priceUsd, km, fuel, transmission, body, engine, drive, color, city, status
const CARS = [
  ['Hyundai', 'Sonata', 'DN8', 2021, 17900, 42000, 'lpg', 'automatic', 'sedan', 2.0, 'fwd', 'white', 'Incheon', 'available'],
  ['Kia', 'K5', 'DL3', 2022, 19800, 31000, 'petrol', 'automatic', 'sedan', 2.0, 'fwd', 'black', 'Incheon', 'available'],
  ['Genesis', 'G80', 'RG3', 2021, 38500, 47000, 'petrol', 'automatic', 'sedan', 2.5, 'awd', 'black', 'Seoul', 'available'],
  ['Hyundai', 'Palisade', 'LX2', 2020, 29800, 68000, 'diesel', 'automatic', 'suv', 2.2, 'awd', 'beige', 'Busan', 'available'],
  ['Kia', 'Sorento', 'MQ4', 2021, 26900, 52000, 'diesel', 'automatic', 'suv', 2.2, 'awd', 'gray', 'Incheon', 'reserved'],
  ['Kia', 'Carnival', 'KA4', 2022, 33500, 28000, 'diesel', 'automatic', 'minivan', 2.2, 'fwd', 'white', 'Pyeongtaek', 'available'],
  ['Hyundai', 'Staria', 'US4', 2022, 31200, 35000, 'diesel', 'automatic', 'van', 2.2, 'fwd', 'silver', 'Incheon', 'available'],
  ['Genesis', 'GV70', 'JK1', 2022, 41900, 22000, 'petrol', 'automatic', 'suv', 2.5, 'awd', 'blue', 'Seoul', 'available'],
  ['Renault Samsung', 'SM6', 'LFD', 2019, 11200, 84000, 'lpg', 'automatic', 'sedan', 2.0, 'fwd', 'silver', 'Busan', 'available'],
  ['KG Mobility', 'Tivoli', 'X100', 2021, 12800, 39000, 'petrol', 'automatic', 'suv', 1.5, 'fwd', 'red', 'Pyeongtaek', 'available'],
  ['Chevrolet', 'Trax', 'U200', 2020, 10400, 61000, 'petrol', 'automatic', 'suv', 1.4, 'fwd', 'white', 'Incheon', 'sold'],
  ['Hyundai', 'Ioniq 5', 'NE', 2022, 29900, 24000, 'electric', 'automatic', 'suv', null, 'awd', 'gray', 'Seoul', 'available'],
  ['Kia', 'EV6', 'CV', 2022, 31900, 26000, 'electric', 'automatic', 'suv', null, 'awd', 'white', 'Seoul', 'reserved'],
  ['Hyundai', 'Grandeur', 'IG', 2019, 16900, 73000, 'hybrid', 'automatic', 'sedan', 2.4, 'fwd', 'black', 'Busan', 'available'],
  ['Kia', 'Sportage', 'NQ5', 2022, 24500, 29000, 'diesel', 'automatic', 'suv', 1.6, 'awd', 'green', 'Incheon', 'available'],
  ['Hyundai', 'Santa Fe', 'TM', 2019, 17800, 91000, 'diesel', 'automatic', 'suv', 2.2, 'awd', 'brown', 'Pyeongtaek', 'available'],
  ['Kia', 'Morning', 'JA', 2021, 6900, 33000, 'petrol', 'automatic', 'hatchback', 1.0, 'fwd', 'red', 'Incheon', 'available'],
  ['Hyundai', 'Avante', 'CN7', 2021, 13900, 45000, 'petrol', 'manual', 'sedan', 1.6, 'fwd', 'silver', 'Busan', 'available'],
  ['Kia', 'K8', 'GL3', 2022, 27400, 21000, 'hybrid', 'automatic', 'sedan', 1.6, 'fwd', 'blue', 'Seoul', 'draft'],
  ['Genesis', 'G70', 'IK', 2020, 25900, 58000, 'petrol', 'automatic', 'sedan', 2.0, 'rwd', 'gray', 'Incheon', 'available'],
  ['Hyundai', 'Tucson', 'NX4', 2022, 25600, 27000, 'hybrid', 'automatic', 'suv', 1.6, 'awd', 'white', 'Incheon', 'available'],
  ['Kia', 'Seltos', 'SP2', 2021, 15700, 40000, 'petrol', 'automatic', 'suv', 1.6, 'fwd', 'black', 'Pyeongtaek', 'available'],
  ['KG Mobility', 'Rexton', 'Y400', 2021, 28900, 49000, 'diesel', 'automatic', 'suv', 2.2, '4wd', 'black', 'Busan', 'archived'],
  ['Hyundai', 'Porter II', 'HR', 2020, 12300, 98000, 'diesel', 'manual', 'pickup', 2.5, 'rwd', 'white', 'Incheon', 'available'],
];

const admin = await bcrypt.hash('Admin12345', 10);
const user = await bcrypt.hash('User12345', 10);
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('TRUNCATE favorites, car_status_history, car_images, cars, users RESTART IDENTITY CASCADE');
  const { rows: [adminRow] } = await client.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@carexport.test', $1, 'admin') RETURNING id`, [admin]);
  const { rows: [userRow] } = await client.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ('Demo User', 'user@carexport.test', $1, 'user') RETURNING id`, [user]);

  for (const [i, c] of CARS.entries()) {
    const [brand, model, gen, year, price, km, fuel, trans, body, engine, drive, color, city, status] = c;
    const vin = `KMDEMO${String(i + 1).padStart(11, '0')}`;
    const desc = `${year} ${brand} ${model} with ${km.toLocaleString('en-US')} km. Single owner in Korea, full service history and a clean inspection report.`;
    const notes = 'Deregistration and export documents ready. Shipping from Incheon by RoRo or container.';
    const { rows: [car] } = await client.query(
      `INSERT INTO cars (brand, model, generation, year, vin, price_usd, mileage_km, fuel_type, transmission, body_type,
         engine_volume, drive_type, color, location_city, description, export_notes, status, created_by_user_id, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18, NOW() - ($19 || ' hours')::interval) RETURNING id`,
      [brand, model, gen, year, vin, price, km, fuel, trans, body, engine, drive, color[0].toUpperCase() + color.slice(1), city, desc, notes, status, adminRow.id, String(i * 9)]);
    const file = `seed-${car.id}.svg`;
    fs.writeFileSync(path.join(config.uploadDir, file), carSvg(COLORS[color]));
    await client.query('INSERT INTO car_images (car_id, image_url, is_main, sort_order) VALUES ($1, $2, TRUE, 0)', [car.id, `/uploads/${file}`]);
    await client.query(
      'INSERT INTO car_status_history (car_id, old_status, new_status, changed_by_user_id, comment) VALUES ($1, NULL, $2, $3, $4)',
      [car.id, status, adminRow.id, 'Listing created']);
  }
  for (const carId of [1, 3, 4, 8, 12]) {
    await client.query('INSERT INTO favorites (user_id, car_id) VALUES ($1, $2)', [userRow.id, carId]);
  }
  await client.query('COMMIT');
  console.log(`Seeded ${CARS.length} cars. Admin: admin@carexport.test / Admin12345. User: user@carexport.test / User12345`);
} catch (e) {
  await client.query('ROLLBACK');
  throw e;
} finally {
  client.release();
  await pool.end();
}
