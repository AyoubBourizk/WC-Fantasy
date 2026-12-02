#!/usr/bin/env node
/**
 * Creates the admin account from the ADMIN_* values in .env.
 *   npm run create-admin
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_USERNAME } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_USERNAME) {
  console.error('Set ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_USERNAME in .env first.');
  process.exit(1);
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);

pool.query(
  'INSERT INTO users (id, username, email, password_hash, role, created_at) VALUES (gen_random_uuid(), $1, $2, $3, $4, now())',
  [ADMIN_USERNAME, ADMIN_EMAIL, hash, 'admin']
).then(() => {
  console.log(`\n✓ Compte admin créé avec succès : ${ADMIN_EMAIL}\n`);
})
.catch(e => {
  if (e.code === '23505') {
    console.log('⚠️ Ce compte existe déjà.');
  } else {
    console.error('Erreur:', e.message);
    process.exitCode = 1;
  }
})
.finally(() => pool.end());
