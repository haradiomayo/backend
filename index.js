const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 3000;

// Enable CORS
app.use(cors());

// Database configuration
const pool = new Pool({
  host: process.env.PGHOST || 'postgresql',
  port: process.env.PGPORT || 5432,
  database: process.env.PGDATABASE || 'song_recommendations',
  user: process.env.PGUSER || 'root',
  password: process.env.PGPASSWORD || 'root',
});

// Initialize database table
const initializeDatabase = async () => {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS songs (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      artist TEXT NOT NULL,
      recommendation TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `;
  try {
    await pool.query(createTableQuery);
    console.log('Database table initialized successfully');
  } catch (err) {
    console.error('Failed to initialize database table:', err);
  }
};

// Initialize database on startup
initializeDatabase();

// Middleware
app.use(express.json());

// Basic route
app.get('/', (req, res) => {
  res.send('Song Recommendation Service');
});

// Routes for song recommendations
// GET /songs - get all recommendations
app.get('/songs', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM songs ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});

// POST /songs - create a new recommendation
app.post('/songs', async (req, res) => {
  const { title, artist, recommendation } = req.body;
  if (!title || !artist || !recommendation) {
    return res.status(400).send('Missing required fields: title, artist, recommendation');
  }

  try {
    const result = await pool.query(
      'INSERT INTO songs (title, artist, recommendation) VALUES ($1, $2, $3) RETURNING *',
      [title, artist, recommendation]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});

// GET /songs/:id - get a specific song
app.get('/songs/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query('SELECT * FROM songs WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).send('Song not found');
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});

// PUT /songs/:id - update a song (if allowed)
app.put('/songs/:id', async (req, res) => {
  const { id } = req.params;
  const { title, artist, recommendation } = req.body;

  try {
    const result = await pool.query(
      'UPDATE songs SET title = $1, artist = $2, recommendation = $3 WHERE id = $4 RETURNING *',
      [title, artist, recommendation, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).send('Song not found');
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});

// DELETE /songs/:id - delete a song
app.delete('/songs/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query('DELETE FROM songs WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).send('Song not found');
    }
    res.send('Song deleted');
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
