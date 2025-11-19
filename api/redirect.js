// Vercel serverless function for redirects
const pool = require('../db/pool');

module.exports = async (req, res) => {
  // Extract shortCode from URL path or query
  const shortCode = req.query.shortCode || req.url.split('/').filter(p => p)[0];

  if (!shortCode) {
    return res.status(400).json({ error: 'Short code is required' });
  }

  try {
    const result = await pool.query(
      'SELECT id, original_url FROM links WHERE short_code = $1',
      [shortCode]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Short URL not found' });
    }

    const link = result.rows[0];

    // Increment click count
    await pool.query(
      'UPDATE links SET click_count = click_count + 1 WHERE id = $1',
      [link.id]
    );

    // Record click details
    const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress || 'unknown';
    await pool.query(
      'INSERT INTO clicks (link_id, ip_address, user_agent) VALUES ($1, $2, $3)',
      [link.id, ip, req.headers['user-agent'] || 'unknown']
    );

    res.redirect(link.original_url);
  } catch (error) {
    console.error('Error redirecting:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

