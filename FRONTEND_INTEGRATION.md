# Frontend Integration Guide

## Overview

This guide explains how to integrate the existing React frontend with the new backend API.

## Installation

### 1. Install Additional Dependencies

```bash
npm install axios
```

### 2. Update Environment Variables

Create or update `.env` in the root directory:

```env
VITE_API_URL=http://localhost:5000/api
```

## API Client Setup

The API client (`src/services/apiClient.ts`) will be created to handle all backend communication with:
- Automatic JWT token injection
- Error handling
- Request/response interceptors

## Authentication Flow

### Login Process

1. User enters credentials
2. Frontend sends POST to `/api/auth/login`
3. Backend returns `accessToken` and `refreshToken`
4. Frontend stores tokens in `localStorage`
5. All subsequent requests include `Authorization: Bearer {accessToken}` header

### Token Storage

```typescript
// Store tokens after login
localStorage.setItem('accessToken', data.accessToken);
localStorage.setItem('refreshToken', data.refreshToken);

// Retrieve token for requests
const token = localStorage.getItem('accessToken');
```

### Protected Routes

Wrap components that require authentication:

```typescript
import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('accessToken');
  return token ? children : <Navigate to="/login" />;
};
```

## Migration from LocalStorage to Backend

### Current State
- Quotes stored in browser `localStorage`
- No user accounts
- Data is browser-specific

### Migration Steps

1. **Export existing data** (optional):
```typescript
const quotes = localStorage.getItem('quotes');
if (quotes) {
  // Save to file or prepare for import
  console.log(JSON.parse(quotes));
}
```

2. **Create account** on new system

3. **Import quotes** via API:
```typescript
const quotes = JSON.parse(localStorage.getItem('quotes') || '[]');

for (const quote of quotes) {
  await axios.post('/api/quotes', quote, {
    headers: { Authorization: `Bearer ${token}` }
  });
}
```

4. **Clear old localStorage**:
```typescript
localStorage.removeItem('quotes');
```

## API Endpoints Reference

### Authentication

```typescript
// Register
POST /api/auth/register
Body: { email, password, firstName, lastName, organizationName }

// Login
POST /api/auth/login
Body: { email, password }
Response: { accessToken, refreshToken, user }

// Get current user
GET /api/auth/me
Headers: { Authorization: Bearer {token} }

// Logout
POST /api/auth/logout
Headers: { Authorization: Bearer {token} }
```

### Quotes

```typescript
// Get all quotes
GET /api/quotes?status=draft&limit=50&offset=0
Headers: { Authorization: Bearer {token} }

// Get single quote
GET /api/quotes/:id
Headers: { Authorization: Bearer {token} }

// Create quote
POST /api/quotes
Headers: { Authorization: Bearer {token} }
Body: { quoteNumber, clientName, clientEmail, parts, ... }

// Update quote
PUT /api/quotes/:id
Headers: { Authorization: Bearer {token} }
Body: { status, notes, validUntil }

// Delete quote
DELETE /api/quotes/:id
Headers: { Authorization: Bearer {token} }
```

## Error Handling

```typescript
try {
  const response = await axios.post('/api/quotes', quoteData);
  // Handle success
} catch (error) {
  if (error.response?.status === 401) {
    // Token expired - redirect to login
    localStorage.clear();
    window.location.href = '/login';
  } else if (error.response?.status === 400) {
    // Validation error
    console.error(error.response.data.errors);
  } else {
    // Server error
    console.error('Server error:', error.message);
  }
}
```

## Next Steps

The following components need to be created/modified:

### New Components Needed
1. `src/components/auth/Login.tsx` - Login page
2. `src/components/auth/Signup.tsx` - Registration page
3. `src/services/apiClient.ts` - Axios instance with interceptors
4. `src/contexts/AuthContext.tsx` - Authentication state management
5. `src/components/ProtectedRoute.tsx` - Route guard

### Components to Modify
1. `src/App.tsx` - Add routing and auth context
2. `src/components/QuoteBuilder.tsx` - Use API instead of localStorage
3. `src/components/QuoteList.tsx` - Fetch from API
4. `src/components/QuotePreview.tsx` - Add email/PDF buttons

## Development Workflow

### Running Both Servers

Terminal 1 - Backend:
```bash
cd server
npm run dev
```

Terminal 2 - Frontend:
```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

## Testing the Integration

1. Start both servers
2. Register a new account
3. Login with credentials
4. Create a quote through the UI
5. Verify quote appears in database
6. Test update and delete operations

## Security Considerations

- Never store sensitive data in localStorage (only tokens)
- Always use HTTPS in production
- Implement token refresh before expiration
- Clear tokens on logout
- Validate all user input on frontend AND backend

## Troubleshooting

### CORS Errors
- Ensure `FRONTEND_URL` in backend `.env` matches your frontend URL
- Check browser console for specific CORS error

### 401 Unauthorized
- Token may be expired - try logging in again
- Check token is being sent in Authorization header

### Network Errors
- Verify backend server is running
- Check `VITE_API_URL` in frontend `.env`
- Ensure no firewall blocking localhost:5000
