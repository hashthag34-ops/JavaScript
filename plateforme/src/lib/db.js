// lib/db.js
import pg from 'pg';

let db;

export async function connectDB() {
  if (!db) {
    // Dans PostgreSQL, on utilise pg.Pool
    db = new pg.Pool({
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
  return db;
}