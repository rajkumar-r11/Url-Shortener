const express = require('express');
const cors = require('cors');
const pool = require('../db/pool');
const { nanoid } = require('nanoid');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Get base URL helper
function getBaseUrl(req) {
  if (req.headers['x-forwarded-proto']) {
    return `${req.headers['x-forwarded-proto']}://${req.headers.host}`;
  }
  return `${req.protocol}://${req.get('host')}`;
}

// Helper function to validate URL
function isValidUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function normalizeUrlValue(input) {
  const trimmed = input.trim();
  const url = new URL(trimmed);
  url.protocol = url.protocol.toLowerCase();
  url.hostname = url.hostname.toLowerCase();

  if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) {
    url.port = '';
  }

  url.hash = '';

  // Collapse duplicate slashes in pathname
  url.pathname = url.pathname.replace(/\/{2,}/g, '/');

  if (!url.pathname) {
    url.pathname = '/';
  }

  return url.toString();
}

// Shorten URL
app.post('/shorten', async (req, res) => {
  try {
    const rawUrl = req.body.url || '';
    const rawCustomCode = req.body.customCode || '';
    const trimmedUrl = rawUrl.trim();
    const normalizedCustomCode = rawCustomCode.trim();

    if (!trimmedUrl) {
      return res.status(400).json({ error: 'URL is required' });
    }

    if (!isValidUrl(trimmedUrl)) {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    const normalizedUrl = normalizeUrlValue(trimmedUrl);
    const normalizedUrlForComparison = normalizedUrl.trim().toLowerCase();

    // Prevent duplicate short links for the same original URL (case-insensitive, trimmed match)
    const existingLink = await pool.query(
      `
        SELECT short_code 
        FROM links 
        WHERE LOWER(TRIM(original_url)) = $1
      `,
      [normalizedUrlForComparison]
    );

    if (existingLink.rows.length > 0) {
      return res.status(400).json({ error: 'already created' });
    }

    const customCode = normalizedCustomCode || null;
    let shortCode = customCode || nanoid(8);

    // Check if custom code already exists
    if (customCode) {
      const existing = await pool.query(
        'SELECT id FROM links WHERE short_code = $1',
        [shortCode]
      );
      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'Custom code already exists' });
      }
    }

    // Ensure short code is unique
    let attempts = 0;
    while (attempts < 10) {
      const check = await pool.query(
        'SELECT id FROM links WHERE short_code = $1',
        [shortCode]
      );
      if (check.rows.length === 0) break;
      shortCode = nanoid(8);
      attempts++;
    }

    const result = await pool.query(
      'INSERT INTO links (short_code, original_url) VALUES ($1, $2) RETURNING *',
      [shortCode, normalizedUrl]
    );

    const baseUrl = getBaseUrl(req);
    res.json({
      shortCode: result.rows[0].short_code,
      originalUrl: result.rows[0].original_url,
      createdAt: result.rows[0].created_at,
      shortUrl: `${baseUrl}/${shortCode}`
    });
  } catch (error) {
    console.error('Error shortening URL:', error);
    // Check if it's a database connection error
    if (error.code === 'ECONNREFUSED' || error.message?.includes('connect') || error.code === '42P01') {
      return res.status(500).json({ error: 'Database connection failed. Please check your DATABASE_URL in .env file and run: npm run init-db' });
    }
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Redirect handler (used by server.js for local dev)
// For Vercel, this is handled in the root route

// Get all links
app.get('/links', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM links ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching links:', error);
    // Check if it's a database connection error
    if (error.code === 'ECONNREFUSED' || error.message?.includes('connect')) {
      return res.status(500).json({ error: 'Database connection failed. Please check your DATABASE_URL in .env file.' });
    }
    // Check if tables don't exist
    if (error.code === '42P01') {
      return res.status(500).json({ error: 'Database tables not found. Please run: npm run init-db' });
    }
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Get link statistics
app.get('/links/:shortCode/stats', async (req, res) => {
  try {
    const { shortCode } = req.params;

    const linkResult = await pool.query(
      'SELECT * FROM links WHERE short_code = $1',
      [shortCode]
    );

    if (linkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }

    const clicksResult = await pool.query(
      'SELECT * FROM clicks WHERE link_id = $1 ORDER BY clicked_at DESC',
      [linkResult.rows[0].id]
    );

    res.json({
      link: linkResult.rows[0],
      clicks: clicksResult.rows,
      totalClicks: clicksResult.rows.length
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    if (error.code === 'ECONNREFUSED' || error.message?.includes('connect') || error.code === '42P01') {
      return res.status(500).json({ error: 'Database connection failed. Please check your DATABASE_URL in .env file.' });
    }
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Delete link
app.delete('/links/:shortCode', async (req, res) => {
  try {
    const { shortCode } = req.params;

    const result = await pool.query(
      'DELETE FROM links WHERE short_code = $1 RETURNING *',
      [shortCode]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }

    res.json({ message: 'Link deleted successfully' });
  } catch (error) {
    console.error('Error deleting link:', error);
    if (error.code === 'ECONNREFUSED' || error.message?.includes('connect') || error.code === '42P01') {
      return res.status(500).json({ error: 'Database connection failed. Please check your DATABASE_URL in .env file.' });
    }
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handling middleware for API routes - ensure JSON responses (must be last)
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  console.error('API Error:', err);
  res.status(err.status || 500).json({ 
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Export for Vercel serverless
module.exports = app;

// For local development
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

