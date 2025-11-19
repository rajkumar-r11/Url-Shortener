# URL Shortener - Bit.ly Clone

A full-featured URL shortener web application built with Node.js, Express.js, and PostgreSQL. Similar to bit.ly, it allows users to shorten URLs, view click statistics, and manage their links.

## Features

- 🔗 **URL Shortening**: Convert long URLs into short, shareable links
- 📊 **Click Statistics**: Track clicks with detailed analytics including IP addresses and user agents
- 🎨 **Custom Codes**: Option to create custom short codes for your links
- 🗑️ **Link Management**: View, copy, and delete your shortened links
- 📱 **Responsive Design**: Beautiful, modern UI that works on all devices
- 🚀 **Serverless Ready**: Deploy easily to Vercel with Neon Postgres

## Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL (Neon)
- **Frontend**: HTML, CSS, JavaScript (Vanilla)
- **Deployment**: Vercel (Serverless Functions)
- **Database Hosting**: Neon (Free PostgreSQL)

## Prerequisites

- Node.js (v14 or higher)
- A Neon PostgreSQL database (free tier available)
- Vercel account (for deployment)

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd url-shortener
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Neon Database

1. Go to [Neon](https://neon.tech) and create a free account
2. Create a new project
3. Copy your connection string (it will look like: `postgresql://user:password@host.neon.tech/dbname?sslmode=require`)

### 4. Initialize Database

Run the database initialization script:

```bash
node db/init.js
```

This will create the necessary tables (`links` and `clicks`) in your database.

### 5. Configure Environment Variables

Create a `.env` file in the root directory:

```env
DATABASE_URL=postgresql://username:password@host.neon.tech/dbname?sslmode=require
PORT=3000
```

Replace the `DATABASE_URL` with your actual Neon connection string.

### 6. Run Locally

```bash
npm start
```

Or for development with Vercel CLI:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Deployment to Vercel

### 1. Install Vercel CLI (if not already installed)

```bash
npm install -g vercel
```

### 2. Deploy to Vercel

```bash
vercel
```

Follow the prompts to link your project.

### 3. Set Environment Variables in Vercel

1. Go to your project dashboard on [Vercel](https://vercel.com)
2. Navigate to Settings → Environment Variables
3. Add the following variable:
   - `DATABASE_URL`: Your Neon PostgreSQL connection string

### 4. Redeploy

After adding environment variables, redeploy your application:

```bash
vercel --prod
```

## Project Structure

```
url-shortener/
├── api/
│   ├── index.js          # Express API routes
│   ├── redirect.js       # Redirect handler for Vercel
│   └── [...path].js      # Catch-all route handler
├── db/
│   ├── pool.js           # Database connection pool
│   ├── init.js           # Database initialization script
│   └── schema.sql        # SQL schema
├── public/
│   ├── index.html        # Main HTML page
│   ├── styles.css        # CSS styles
│   └── app.js            # Frontend JavaScript
├── server.js             # Local development server
├── package.json          # Dependencies
├── vercel.json           # Vercel configuration
└── README.md             # This file
```

## API Endpoints

### POST `/api/shorten`
Create a new short URL.

**Request Body:**
```json
{
  "url": "https://example.com/very/long/url",
  "customCode": "optional-custom-code"
}
```

**Response:**
```json
{
  "shortCode": "abc12345",
  "originalUrl": "https://example.com/very/long/url",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "shortUrl": "https://yourdomain.com/abc12345"
}
```

### GET `/api/links`
Get all shortened links.

**Response:**
```json
[
  {
    "id": 1,
    "short_code": "abc12345",
    "original_url": "https://example.com",
    "created_at": "2024-01-01T00:00:00.000Z",
    "click_count": 10
  }
]
```

### GET `/api/links/:shortCode/stats`
Get statistics for a specific link.

**Response:**
```json
{
  "link": {
    "id": 1,
    "short_code": "abc12345",
    "original_url": "https://example.com",
    "created_at": "2024-01-01T00:00:00.000Z",
    "click_count": 10
  },
  "clicks": [
    {
      "id": 1,
      "link_id": 1,
      "clicked_at": "2024-01-01T00:00:00.000Z",
      "ip_address": "192.168.1.1",
      "user_agent": "Mozilla/5.0..."
    }
  ],
  "totalClicks": 10
}
```

### DELETE `/api/links/:shortCode`
Delete a shortened link.

**Response:**
```json
{
  "message": "Link deleted successfully"
}
```

### GET `/:shortCode`
Redirect to the original URL (increments click count).

## Database Schema

### Links Table
- `id`: Primary key
- `short_code`: Unique short code (max 10 characters)
- `original_url`: The original long URL
- `created_at`: Timestamp of creation
- `click_count`: Total number of clicks

### Clicks Table
- `id`: Primary key
- `link_id`: Foreign key to links table
- `clicked_at`: Timestamp of click
- `ip_address`: IP address of the clicker
- `user_agent`: User agent string

## Features in Detail

### URL Shortening
- Automatically generates unique 8-character codes using nanoid
- Supports custom codes (optional)
- Validates URL format before shortening
- Prevents duplicate custom codes

### Click Tracking
- Automatically increments click count on each redirect
- Records detailed click information (IP, user agent, timestamp)
- View complete click history for each link

### Link Management
- View all your shortened links in one place
- Copy short URLs with one click
- View detailed statistics for each link
- Delete links you no longer need

## Troubleshooting

### Database Connection Issues
- Ensure your `DATABASE_URL` is correctly set in `.env` and Vercel
- Check that your Neon database is active and accessible
- Verify SSL mode is set to `require` in the connection string

### Redirect Not Working
- Ensure the short code exists in the database
- Check Vercel routing configuration
- Verify the redirect handler is properly deployed

### CORS Issues
- The API includes CORS middleware for cross-origin requests
- If issues persist, check your Vercel configuration

## License

MIT License - feel free to use this project for your own purposes!

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

