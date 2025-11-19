// Local development server
const express = require('express');
const path = require('path');
const api = require('./api/index');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api', api);

// Handle short URL redirects (root level)
app.get('/:shortCode', async (req, res, next) => {
  // Skip if it's a file request (like CSS, JS, etc.)
  if (req.path.includes('.')) {
    return next();
  }
  
  // Import and use the redirect handler
  const pool = require('./db/pool');
  const { shortCode } = req.params;

  try {
    const result = await pool.query(
      'SELECT id, original_url FROM links WHERE short_code = $1',
      [shortCode]
    );

    if (result.rows.length === 0) {
      return res.status(404).send('Short URL not found');
    }

    const link = result.rows[0];

    // Increment click count
    await pool.query(
      'UPDATE links SET click_count = click_count + 1 WHERE id = $1',
      [link.id]
    );

    // Record click details
    await pool.query(
      'INSERT INTO clicks (link_id, ip_address, user_agent) VALUES ($1, $2, $3)',
      [link.id, req.ip || req.connection.remoteAddress, req.get('user-agent')]
    );

    res.redirect(link.original_url);
  } catch (error) {
    console.error('Error redirecting:', error);
    if (error.code === '42P01') {
      return res.status(500).send('Database tables not found. Please run: npm run init-db');
    }
    res.status(500).send('Internal server error');
  }
});

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

