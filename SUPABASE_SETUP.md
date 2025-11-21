# Complete Supabase Database Setup

## 🎯 What is Supabase?

Supabase is a **cloud-hosted PostgreSQL database** - no local installation needed! Your backend code already works with it because it uses the same PostgreSQL protocol.

## 📋 Step-by-Step Setup

### Step 1: Create Supabase Account

1. Go to **https://supabase.com**
2. Click **"Start your project"**
3. Sign up with:
   - GitHub (recommended)
   - Google
   - Email
4. Verify your email if required

---

### Step 2: Create New Project

1. Click **"New Project"** (green button)
2. Select your organization (or create one)
3. Fill in project details:
   - **Name:** `quote-automation-tool`
   - **Database Password:** Create a strong password
     - Example: `QuoteApp2025!`
     - ⚠️ **SAVE THIS PASSWORD** - you'll need it!
   - **Region:** Choose closest to you
     - India: `Southeast Asia (Singapore)`
     - US: `East US (North Virginia)`
     - Europe: `West EU (Ireland)`
   - **Pricing Plan:** Free (includes 500MB database)
4. Click **"Create new project"**
5. Wait 2-3 minutes while Supabase sets up your database

---

### Step 3: Run Database Schema

Once your project is ready:

1. In Supabase dashboard, click **"SQL Editor"** (in left sidebar)
2. Click **"New query"** button
3. Open your local file:
   ```
   C:\Users\chira\Desktop\ideas\padmavati\Quoteautomationtool\server\src\database\schema.sql
   ```
4. Copy **ALL** the content (Ctrl+A, Ctrl+C)
5. Paste into Supabase SQL Editor (Ctrl+V)
6. Click **"Run"** button (or press Ctrl+Enter)
7. Wait for completion - you should see:
   ```
   Success. No rows returned
   ```

This creates all 8 tables:
- ✅ organizations
- ✅ users
- ✅ clients
- ✅ quotes
- ✅ parts
- ✅ audit_logs
- ✅ email_logs
- ✅ sessions

---

### Step 4: Get Connection Details

1. Click **"Project Settings"** (gear icon in left sidebar)
2. Go to **"Database"** tab
3. Scroll down to **"Connection string"** section
4. Click **"URI"** tab
5. You'll see something like:
   ```
   postgresql://postgres.[project-ref]:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres
   ```
6. Copy this string
7. **Replace `[YOUR-PASSWORD]`** with the password you created in Step 2

**Example:**
```
Before: postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres
After:  postgresql://postgres.abcdefgh:QuoteApp2025!@aws-0-us-east-1.pooler.supabase.com:6543/postgres
```

---

### Step 5: Update Backend Configuration

Open `server\.env` and update these values:

```env
# Database Configuration - SUPABASE
DATABASE_URL=postgresql://postgres.abcdefgh:YOUR_PASSWORD@aws-0-us-east-1.pooler.supabase.com:6543/postgres
DB_HOST=aws-0-us-east-1.pooler.supabase.com
DB_PORT=6543
DB_NAME=postgres
DB_USER=postgres.abcdefgh
DB_PASSWORD=YOUR_PASSWORD

# Keep other settings the same
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000

JWT_SECRET=quote-automation-jwt-secret-key-2025-change-in-production
JWT_REFRESH_SECRET=quote-automation-refresh-secret-key-2025-change-in-production
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

SENDGRID_API_KEY=
FROM_EMAIL=noreply@yourcompany.com
FROM_NAME=Quote Automation System

ENCRYPTION_KEY=quote-automation-encryption-32
ENCRYPTION_ALGORITHM=aes-256-cbc

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
BCRYPT_ROUNDS=10

MAX_FILE_SIZE=104857600
UPLOAD_DIR=./uploads

LOG_LEVEL=info
LOG_FILE=./logs/app.log
```

**Replace:**
- `DATABASE_URL` - Your full Supabase connection string
- `DB_HOST` - Your Supabase host (from connection string)
- `DB_USER` - Usually `postgres.your-project-ref`
- `DB_PASSWORD` - Your Supabase database password

---

### Step 6: Test Backend Connection

1. Open PowerShell
2. Navigate to server folder:
   ```powershell
   cd C:\Users\chira\Desktop\ideas\padmavati\Quoteautomationtool\server
   ```
3. Start the backend:
   ```powershell
   npm run dev
   ```
4. **You should see:**
   ```
   ✅ Database connected successfully
   🚀 Server running on port 5000
   🔗 Frontend URL: http://localhost:3000
   ```

**If you see "Database connected successfully" - you're all set!** ✅

---

### Step 7: Test Registration

1. Make sure backend is running (Step 6)
2. Start frontend in another PowerShell window:
   ```powershell
   cd C:\Users\chira\Desktop\ideas\padmavati\Quoteautomationtool
   npm run dev
   ```
3. Open browser to `http://localhost:3000`
4. Click **"Sign up"**
5. Fill in the form:
   - First Name: John
   - Last Name: Doe
   - Email: john@example.com
   - Organization: My Company
   - Password: Password123
6. Click **"Create Account"**

**Success!** You should be logged in automatically.

---

## 🎉 Benefits of Supabase

✅ **No local PostgreSQL installation needed**  
✅ **Free tier** - 500MB database, 2GB bandwidth  
✅ **Automatic backups** - Daily backups included  
✅ **Web dashboard** - View and edit data easily  
✅ **Production ready** - Can scale as you grow  
✅ **Global CDN** - Fast from anywhere  
✅ **Built-in auth** - Can use Supabase Auth later  

---

## 📊 View Your Data

After creating users and quotes:

1. Go to Supabase Dashboard
2. Click **"Table Editor"** in sidebar
3. You'll see all your tables
4. Click **"users"** to see registered users
5. Click **"quotes"** to see created quotes

---

## 🔧 Troubleshooting

### Error: "Database connection failed"

**Check:**
1. Password in `.env` matches Supabase password
2. Connection string is complete (no `[YOUR-PASSWORD]` placeholder)
3. No extra spaces in `.env` file
4. Supabase project is active (not paused)

### Error: "relation does not exist"

**Fix:** You didn't run the schema. Go back to Step 3.

### Error: "password authentication failed"

**Fix:** Wrong password in `.env`. Get the correct password from Supabase settings.

### Supabase Project Paused

Free tier projects pause after 1 week of inactivity.

**Fix:**
1. Go to Supabase dashboard
2. Click "Restore project"
3. Wait 2-3 minutes
4. Restart your backend

---

## 🚀 Production Deployment

When you're ready to deploy:

1. **Backend:** Deploy to Heroku, Railway, or Render
2. **Frontend:** Deploy to Vercel or Netlify
3. **Database:** Already on Supabase (production-ready!)
4. **Update .env:**
   - Use production URLs
   - Generate secure JWT secrets
   - Add real SendGrid API key

---

## 💡 Next Steps

Once everything is working:

1. ✅ Create your first quote
2. ✅ Test email sending (add SendGrid API key)
3. ✅ Invite team members
4. ✅ Deploy to production

---

## 📞 Need Help?

If you encounter issues:

1. Check Supabase project status (not paused)
2. Verify `.env` has correct connection string
3. Check backend terminal for error messages
4. View Supabase logs in dashboard

---

**You're all set!** Your Quote Automation Tool now uses Supabase as the database. No local PostgreSQL needed! 🎉
