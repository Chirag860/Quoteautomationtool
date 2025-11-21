# Environment Configuration Guide

## Quick Setup

Follow these steps to configure your `.env` file:

### Step 1: Create .env File

In the `server` folder, create a new file named `.env` (copy from `.env.example`):

```bash
cd server
copy .env.example .env
```

Or manually create a file named `.env` in the `server` folder.

### Step 2: Required Configuration

Open `.env` and update these **REQUIRED** values:

#### 1. Database Password
Replace `YOUR_PASSWORD_HERE` with your PostgreSQL password:

```env
DATABASE_URL=postgresql://postgres:YOUR_ACTUAL_PASSWORD@localhost:5432/quote_automation
DB_PASSWORD=YOUR_ACTUAL_PASSWORD
```

**Example:**
If your postgres password is `mySecretPass123`, it should look like:
```env
DATABASE_URL=postgresql://postgres:mySecretPass123@localhost:5432/quote_automation
DB_PASSWORD=mySecretPass123
```

#### 2. SendGrid API Key (for email functionality)

**To get a SendGrid API key:**

1. Go to https://signup.sendgrid.com/ and create a free account
2. Verify your email address
3. Go to Settings → API Keys
4. Click "Create API Key"
5. Name: "Quote Automation Tool"
6. Permissions: "Full Access"
7. Copy the API key (you'll only see it once!)

Then update in `.env`:
```env
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
FROM_EMAIL=your-verified-email@yourdomain.com
```

**Note:** For testing, you can leave `SENDGRID_API_KEY` empty, but email features won't work.

### Step 3: Security Keys (Production Only)

For development, the default values are fine. For production, generate secure random keys:

**Generate secure keys in PowerShell:**
```powershell
# JWT Secret (run this command)
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 64 | ForEach-Object {[char]$_})

# Refresh Secret (run again for different key)
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 64 | ForEach-Object {[char]$_})

# Encryption Key (must be exactly 32 characters)
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | ForEach-Object {[char]$_})
```

Update in `.env`:
```env
JWT_SECRET=your-generated-64-character-secret
JWT_REFRESH_SECRET=your-generated-64-character-refresh-secret
ENCRYPTION_KEY=your-generated-32-character-key
```

### Step 4: Verify Configuration

Your final `.env` should look like this:

```env
# Server Configuration
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173

# Database Configuration
DATABASE_URL=postgresql://postgres:myActualPassword@localhost:5432/quote_automation
DB_HOST=localhost
DB_PORT=5432
DB_NAME=quote_automation
DB_USER=postgres
DB_PASSWORD=myActualPassword

# JWT Configuration
JWT_SECRET=quote-automation-jwt-secret-key-2025-change-in-production
JWT_REFRESH_SECRET=quote-automation-refresh-secret-key-2025-change-in-production
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Email Configuration (SendGrid)
SENDGRID_API_KEY=SG.your-actual-sendgrid-api-key-here
FROM_EMAIL=noreply@yourcompany.com
FROM_NAME=Quote Automation System

# Encryption
ENCRYPTION_KEY=quote-automation-encryption-32
ENCRYPTION_ALGORITHM=aes-256-cbc

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
BCRYPT_ROUNDS=10

# File Upload
MAX_FILE_SIZE=104857600
UPLOAD_DIR=./uploads

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/app.log
```

## Configuration Checklist

- [ ] Created `.env` file in `server` folder
- [ ] Updated `DB_PASSWORD` with your PostgreSQL password
- [ ] Updated `DATABASE_URL` with your PostgreSQL password
- [ ] (Optional) Set up SendGrid and added `SENDGRID_API_KEY`
- [ ] (Optional) Updated `FROM_EMAIL` with your verified sender email
- [ ] Kept other default values for development

## Test Your Configuration

After configuring `.env`, test the database connection:

```bash
cd server
npm install
npm run dev
```

You should see:
```
✅ Database connected successfully
🚀 Server running on port 5000
```

## Troubleshooting

### Error: "password authentication failed"
- Double-check your PostgreSQL password in `.env`
- Ensure no extra spaces in the password

### Error: "database does not exist"
- Run the database setup script first
- Verify database name is `quote_automation`

### Error: "ECONNREFUSED"
- PostgreSQL service is not running
- Start it from Services (Win + R → `services.msc` → PostgreSQL)

### Email not sending
- SendGrid API key not configured (optional for development)
- Sender email not verified in SendGrid

## Next Steps

Once `.env` is configured:

1. Install dependencies: `npm install`
2. Start server: `npm run dev`
3. Test API: `http://localhost:5000/health`
4. Register first user: `POST http://localhost:5000/api/auth/register`
