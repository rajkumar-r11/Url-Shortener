# Database Setup Guide

## Step 1: Create a Neon PostgreSQL Database

1. Go to [https://neon.tech](https://neon.tech)
2. Click **"Sign Up"** or **"Get Started"**
3. Sign up with GitHub, Google, or email
4. After signing in, click **"Create a project"**
5. Fill in:
   - **Project name**: `url-shortener` (or any name you like)
   - **Region**: Choose the closest region to you
   - **PostgreSQL version**: Use the default (latest)
6. Click **"Create project"**

## Step 2: Get Your Connection String

1. Once your project is created, you'll see a dashboard
2. Look for the **"Connection string"** section
3. You'll see something like:
   ```
   postgresql://username:password@ep-xxx-xxx.region.aws.neon.tech/dbname?sslmode=require
   ```
4. Click the **"Copy"** button to copy the connection string

## Step 3: Create .env File

1. In your project root folder (`E:\Aganitha-assessment`), create a file named `.env`
2. Open the `.env` file in a text editor
3. Paste your connection string:
   ```
   DATABASE_URL=postgresql://username:password@ep-xxx-xxx.region.aws.neon.tech/dbname?sslmode=require
   ```
   (Replace with your actual connection string from Neon)

## Step 4: Initialize the Database

Open your terminal/command prompt in the project folder and run:

```cmd
npm run init-db
```

This will create the necessary tables in your database.

## Step 5: Verify Everything Works

1. Make sure your server is running:
   ```cmd
   npm start
   ```
2. Open your browser and go to: `http://localhost:3000`
3. Try shortening a URL - it should work now!

## Troubleshooting

- **Connection error?** Make sure your `.env` file is in the root folder and the connection string is correct
- **Tables not created?** Run `npm run init-db` again
- **Still getting errors?** Check the server console for detailed error messages

