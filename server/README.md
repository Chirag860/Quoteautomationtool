# Backend Setup Guide

## Prerequisites

Before running the backend server, ensure you have:

1. **Node.js** (v18 or higher)
2. **PostgreSQL** (v14 or higher)
3. **npm** or **yarn**

## Installation Steps

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Set Up PostgreSQL Database

Create a new PostgreSQL database:

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE quote_automation;

# Exit psql
\q
```

### 3. Run Database Schema

```bash
# Connect to your database
psql -U postgres -d quote_automation

# Run the schema file
\i src/database/schema.sql

# Exit
\q
```

### 4. Configure Environment Variables

Copy the example environment file and update it:

```bash
cp .env.example .env
```

Edit `.env` and update the following critical values:

```env
# Database
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/quote_automation
DB_PASSWORD=YOUR_PASSWORD

# JWT Secrets (generate secure random strings)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production

# SendGrid (get API key from https://sendgrid.com)
SENDGRID_API_KEY=your-sendgrid-api-key-here
FROM_EMAIL=your-verified-sender@yourdomain.com

# Encryption (32 characters)
ENCRYPTION_KEY=your-32-character-encryption-key
```

### 5. Start Development Server

```bash
npm run dev
```

The server will start on `http://localhost:5000`

## Testing the API

### Health Check

```bash
curl http://localhost:5000/health
```

### Register a User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePass123",
    "firstName": "John",
    "lastName": "Doe",
    "organizationName": "My Company"
  }'
```

### Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePass123"
  }'
```

Save the `accessToken` from the response for authenticated requests.

### Create a Quote

```bash
curl -X POST http://localhost:5000/api/quotes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "quoteNumber": "Q-2025-001",
    "clientName": "Acme Corp",
    "clientEmail": "contact@acme.com",
    "clientCompany": "Acme Corporation",
    "clientPhone": "+1-555-0100",
    "parts": [
      {
        "partName": "Custom Bracket",
        "material": "Aluminum",
        "quantity": 10,
        "dimensions": {
          "length": 100,
          "width": 50,
          "height": 20,
          "unit": "mm"
        },
        "finish": "Anodized",
        "tolerance": "±0.1mm",
        "unitPrice": 25.00,
        "totalPrice": 250.00
      }
    ],
    "subtotal": 250.00,
    "taxRate": 10,
    "taxAmount": 25.00,
    "shippingCost": 15.00,
    "totalAmount": 290.00,
    "validUntil": "2025-12-31",
    "notes": "Rush order - 2 week delivery"
  }'
```

## Production Deployment

### Build for Production

```bash
npm run build
```

PORT=5001
```

### SendGrid Email Not Sending

- Verify API key is valid
- Ensure sender email is verified in SendGrid
- Check SendGrid dashboard for delivery status

## Security Checklist

- [ ] Change all default secrets in `.env`
- [ ] Use strong passwords for database
- [ ] Enable SSL/TLS in production
- [ ] Set up firewall rules
- [ ] Regular database backups
- [ ] Monitor audit logs
- [ ] Keep dependencies updated

## Next Steps

1. Set up SSL/TLS certificates
2. Configure production database
3. Set up monitoring and logging
4. Implement database backups
5. Configure CDN for static assets
