import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pool } from '../db.js';

const sql = fs.readFileSync(fileURLToPath(new URL('../../schema.sql', import.meta.url)), 'utf8');
await pool.query(sql);
console.log('Schema applied.');
await pool.end();
