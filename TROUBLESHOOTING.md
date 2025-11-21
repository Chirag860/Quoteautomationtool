# Troubleshooting Registration Error

## Problem: "Registration failed. Please try again."

This error means the frontend cannot connect to the backend API.

## Quick Diagnosis

### 1. Check if Backend is Running

Open a **new PowerShell window** and run:

```powershell
curl http://localhost:5000/health
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2025-11-21T...",
  "environment": "development"
}
```

**If you get an error:** Backend is not running → Follow Step 2

### 2. Start the Backend Server

In a **new PowerShell window**:

```powershell
cd C:\Users\chira\Desktop\ideas\padmavati\Quoteautomationtool\server
npm run dev
```

**Expected Output:**
```
✅ Database connected successfully
🚀 Server running on port 5000
📝 Environment: development
🔗 Frontend URL: http://localhost:5173
```

**If you see errors, check:**

#### Error: "Cannot find module"
```powershell
npm install
```

#### Error: "Database connection failed"
- PostgreSQL is not running
- Password in `.env` is incorrect
- Database `quote_automation` doesn't exist

**Fix:**
1. Start PostgreSQL service
2. Check `server/.env` has correct `DB_PASSWORD`
3. Run `.\setup-database.bat` to create database

#### Error: "Port 5000 already in use"
```powershell
# Find and kill the process using port 5000
netstat -ano | findstr :5000
# Note the PID (last column)
taskkill /PID <PID> /F
```

### 3. Verify Frontend Configuration

Check that `.env` in the root directory has:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Test Registration Again

1. Make sure **both servers are running**:
   - Backend: `http://localhost:5000` (PowerShell window 1)
   - Frontend: `http://localhost:5173` (PowerShell window 2)

2. Open browser to `http://localhost:5173`

3. Click "Sign up"

4. Fill in the form and submit

## Common Issues

### Issue: "CORS Error" in browser console

**Fix:** Check `server/.env` has:
```env
FRONTEND_URL=http://localhost:5173
```

Restart backend server.

### Issue: "Network Error" in browser console

**Cause:** Backend not running or wrong API URL

**Fix:**
1. Verify backend is running: `curl http://localhost:5000/health`
2. Check `.env` has correct `VITE_API_URL`
3. Restart frontend: `npm run dev`

### Issue: "Email already registered"

**Cause:** You already created an account with that email

**Fix:** Use a different email or login with existing credentials

### Issue: "Password must contain..."

**Cause:** Password doesn't meet requirements

**Fix:** Password must have:
- At least 8 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one number (0-9)

Example valid password: `Password123`

## Step-by-Step Startup

### Terminal 1 - Backend
```powershell
cd C:\Users\chira\Desktop\ideas\padmavati\Quoteautomationtool\server
npm run dev
```

Wait for: `✅ Database connected successfully`

### Terminal 2 - Frontend
```powershell
cd C:\Users\chira\Desktop\ideas\padmavati\Quoteautomationtool
npm run dev
```

Wait for: `Local: http://localhost:5173/`

### Browser
Open: `http://localhost:5173`

## Still Having Issues?

### Check Browser Console

1. Open browser DevTools (F12)
2. Go to "Console" tab
3. Look for error messages
4. Common errors:
   - `Failed to fetch` → Backend not running
   - `CORS error` → Check FRONTEND_URL in server/.env
   - `404 Not Found` → Check API_URL in .env

### Check Backend Logs

If backend is running, check the terminal where you ran `npm run dev` for error messages.

### Database Issues

Test database connection:
```powershell
psql -U postgres -d quote_automation -c "SELECT COUNT(*) FROM users;"
```

Should return `0` if no users created yet.

## Quick Test Commands

```powershell
# Test backend health
curl http://localhost:5000/health

# Test database
psql -U postgres -d quote_automation -c "\dt"

# Check if ports are in use
netstat -ano | findstr :5000
netstat -ano | findstr :5173
```

## Need More Help?

1. Check both terminal windows for error messages
2. Look at browser console (F12) for errors
3. Verify PostgreSQL is running
4. Ensure `.env` files are configured correctly
