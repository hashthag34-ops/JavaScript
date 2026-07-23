// src/lib/db.js
import { Pool } from 'pg';

let pool;

if (!global._pgPool) {
  global._pgPool = new Pool({
    host: 'localhost',
      user: 'postgres',          // L'utilisateur par défaut de Postgres est souvent 'postgres'
      password: 'Aime34', // Ajoute ton vrai mot de passe ici
      database: 'plateforme',
      port: 5432,                // Port par défaut de PostgreSQL
      max: 10,                   // Équivalent de connectionLimit
      idleTimeoutMillis: 30000,  // Temps avant de fermer une connexion inactive
      connectionTimeoutMillis: 2000, // Temps max pour établir la connexion
  });
}

pool = global._pgPool;

export default pool;