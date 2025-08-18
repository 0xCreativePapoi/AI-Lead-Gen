# User Creation Issue Fix

## Problem
When new users sign up with Clerk, they are not being created in your database, causing 404 errors on API calls that require a database user record.

## Root Cause
The Clerk webhook that should create users in your database is either:
1. Not configured in the Clerk dashboard
2. Not firing properly
3. Failing silently

## Solutions Implemented

### 1. Enhanced Webhook (`/api/webhooks/clerk`)
- Added better error handling and logging
- Added support for `user.updated` events
- Added detailed logging for debugging

### 2. Fallback User Ensure Endpoint (`/api/users/ensure`)
- Created a new API endpoint that ensures users exist in the database
- Called automatically when users first access protected pages
- Fetches user info from Clerk and creates/updates database record

### 3. Frontend Integration
- Added calls to `/api/users/ensure` in all protected pages:
  - Analytics page
  - Leads page
  - My Magnets page
  - Create Magnet page
  - Templates page

## How to Fix

### Step 1: Configure Clerk Webhook
1. Go to your [Clerk Dashboard](https://dashboard.clerk.com/)
2. Navigate to **Webhooks** in the left sidebar
3. Click **Add Endpoint**
4. Set the endpoint URL to: `https://yourdomain.com/api/webhooks/clerk`
5. Select these events:
   - `user.created`
   - `user.updated`
6. Copy the signing secret and add it to your `.env.local`:
   ```
   CLERK_WEBHOOK_SECRET=your_webhook_secret_here
   ```

### Step 2: Test the Webhook
1. Use the test page: `http://localhost:3003/test-webhook.html`
2. Or run the test script:
   ```bash
   # Set your Clerk secret key
   export CLERK_SECRET_KEY=your_clerk_secret_key
   
   # Run the test
   node scripts/test-webhook.js
   ```

### Step 3: Check Server Logs
Look for these log messages in your server console:
- `🔔 Clerk webhook received`
- `✅ Webhook verified, event type: user.created`
- `✅ User created/updated in database: [user_id] [email] [role]`

### Step 4: Verify Database
Check if users are being created in your database:
```sql
SELECT * FROM "User" ORDER BY "createdAt" DESC LIMIT 5;
```

## Environment Variables Required
Make sure these are set in your `.env.local`:
```
CLERK_SECRET_KEY=your_clerk_secret_key
CLERK_WEBHOOK_SECRET=your_webhook_secret_here
DATABASE_URL=your_database_connection_string
```

## Testing
1. **Sign up as a new user** in your app
2. **Check server logs** for webhook activity
3. **Check database** for new user record
4. **Navigate to analytics/leads pages** - should work without 404s

## Fallback Mechanism
Even if the webhook fails, the new ensure endpoint will:
1. Create the user when they first access a protected page
2. Prevent 404 errors from occurring
3. Ensure all API calls work properly

## Troubleshooting

### Webhook Not Firing
- Check Clerk dashboard webhook configuration
- Verify endpoint URL is correct
- Check if webhook secret matches
- Look for webhook delivery failures in Clerk dashboard

### Database Connection Issues
- Verify `DATABASE_URL` is correct
- Check if Prisma can connect to database
- Run `npx prisma db push` to ensure schema is up to date

### Permission Issues
- Ensure Clerk secret key has proper permissions
- Check if database user has write access
- Verify Clerk webhook can reach your endpoint

## Monitoring
The enhanced webhook now logs:
- Webhook receipt and verification
- User creation/update success/failure
- Detailed error information
- Database operation results

Check your server console for these logs to monitor webhook health. 