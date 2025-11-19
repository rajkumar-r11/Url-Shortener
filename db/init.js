const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false }
});

async function initDatabase() {
  try {
    const schema = `
      -- Create links table
      CREATE TABLE IF NOT EXISTS links (
          id SERIAL PRIMARY KEY,
          short_code VARCHAR(10) UNIQUE NOT NULL,
          original_url TEXT NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          click_count INTEGER DEFAULT 0
      );

      -- Create clicks table for detailed statistics
      CREATE TABLE IF NOT EXISTS clicks (
          id SERIAL PRIMARY KEY,
          link_id INTEGER REFERENCES links(id) ON DELETE CASCADE,
          clicked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          ip_address VARCHAR(45),
          user_agent TEXT
      );

      -- Create indexes
      CREATE INDEX IF NOT EXISTS idx_short_code ON links(short_code);
      CREATE INDEX IF NOT EXISTS idx_link_id ON clicks(link_id);
    `;

    await pool.query(schema);
    console.log('Database initialized successfully!');
    await pool.end();
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

initDatabase();

