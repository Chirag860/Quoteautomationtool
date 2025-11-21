# Complete Setup Instructions

## 🎯 What You Have Now

Your Quote Automation Tool is now enterprise-ready with:
- ✅ Backend API with PostgreSQL database
- ✅ JWT authentication system
- ✅ Frontend connected to backend
- ✅ Login/Signup pages
- ✅ Email integration (SendGrid)
- ✅ Security features (rate limiting, encryption, audit logging)

## 📋 Setup Checklist

### 1. Backend Setup

#### Install Dependencies
```powershell
cd server
npm install
```

#### Set Up Database
```powershell
# Option A: Use the automated script
.\setup-database.bat

# Option B: Manual setup
psql -U postgres
CREATE DATABASE quote_automation;
\c quote_automation
\i src/database/schema.sql
\q
```

#### Configure Environment
1. Copy `.env.example` to `.env`
2. Update these values:
   - `DB_PASSWORD` - Your PostgreSQL password
   - `DATABASE_URL` - Update with your password
   - `SENDGRID_API_KEY` - (Optional) Get from https://sendgrid.com

#### Start Backend Server
```powershell
npm run dev
```

Server will run at: `http://localhost:5000`

### 2. Frontend Setup

#### Install Dependencies
```powershell
cd ..  # Back to root directory
npm install
```

#### Start Frontend
```powershell
npm run dev
```

Frontend will run at: `http://localhost:5173`

## 🚀 Testing the Application

### 1. Create Your First Account

1. Open `http://localhost:5173` in your browser
2. You'll be redirected to `/login`
3. Click "Sign up"
4. Fill in the registration form:
   - First Name: Your name
   - Last Name: Your last name
   - Email: your@email.com
   - Organization: Your Company (optional)
   - Password: Must be 8+ chars with uppercase, lowercase, and number
5. Click "Create Account"

### 2. Create Your First Quote

1. After signup, you'll be logged in automatically
2. Click "New Quote" tab
3. Fill in client information
4. Add parts (manually or upload CAD file)
5. Review pricing
6. Click "Save Quote"

### 3. Manage Quotes

1. Click "All Quotes" tab
2. View all your saved quotes
3. Update quote status (draft → sent → accepted/rejected)
4. Delete quotes if needed

## 🔧 Troubleshooting

### Backend Issues

**"Database connection failed"**
- Check PostgreSQL is running
- Verify password in `.env`
- Ensure database `quote_automation` exists

**"Port 5000 already in use"**
- Change `PORT=5001` in `server/.env`
- Update `VITE_API_URL` in root `.env`

### Frontend Issues

**"Cannot connect to API"**
- Ensure backend is running on port 5000
- Check `.env` has `VITE_API_URL=http://localhost:5000/api`

**"Module not found" errors**
- Run `npm install` again
- Delete `node_modules` and run `npm install`

### Email Not Working

- Email features are optional for development
- To enable: Get SendGrid API key and add to `server/.env`
- Verify sender email in SendGrid dashboard

## 📊 What's Working

### ✅ Completed Features

1. **Authentication**
   - User registration with organization creation
   - Login with JWT tokens
   - Protected routes
   - Logout functionality

2. **Quote Management**
   - Create quotes with multiple parts
   - List all quotes
   - Update quote status
   - Delete quotes
   - CAD file upload for dimensions

3. **Backend API**
   - RESTful endpoints
   - Database persistence
   - Security middleware
   - Audit logging

4. **Security**
   - Password hashing (bcrypt)
   - JWT token authentication
   - Rate limiting
   - Input validation
   - SQL injection prevention
   - XSS protection

### 🔄 Remaining Features (Optional)

1. **PDF Generation** - Generate PDF quotes
2. **Email Sending** - Send quotes via email (requires SendGrid)
3. **Password Reset** - Forgot password functionality
4. **User Management** - Admin dashboard for managing users
5. **Advanced Reporting** - Analytics and dashboards

## 🎓 Next Steps

### For Development

1. Test the complete flow:
   - Register → Login → Create Quote → View Quotes
2. Try CAD file upload feature
3. Test different user roles (admin, manager, sales_rep)

### For Production

1. **Security**:
   - Generate secure JWT secrets
   - Set up SSL/TLS certificates
   - Configure firewall rules

2. **Deployment**:
   - Deploy backend to cloud (AWS, Azure, Heroku)
   - Deploy frontend to Vercel/Netlify
   - Set up production database

3. **Monitoring**:
   - Set up error tracking (Sentry)
   - Configure logging
   - Set up database backups

## 📞 Support

If you encounter any issues:

1. Check the console for error messages
2. Review the backend logs in `server/logs/`
3. Verify all environment variables are set correctly
4. Ensure both servers are running

## 🎉 You're All Set!

Your Quote Automation Tool is ready to use. Start by creating your first account and quote!
