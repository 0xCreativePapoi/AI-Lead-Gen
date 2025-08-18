const https = require('https');
const http = require('http');

// Configuration
const WEBHOOK_URL = process.env.WEBHOOK_URL || 'http://localhost:3003/api/webhooks/clerk';
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;

if (!CLERK_SECRET_KEY) {
  console.error('❌ CLERK_SECRET_KEY environment variable is required');
  process.exit(1);
}

// Sample webhook payload for user.created event
const webhookPayload = {
  type: 'user.created',
  data: {
    id: 'test_user_' + Date.now(),
    email_addresses: [
      {
        email_address: 'test@example.com',
        id: 'email_' + Date.now(),
        verification: {
          status: 'verified',
          strategy: 'email_code'
        }
      }
    ],
    first_name: 'Test',
    last_name: 'User',
    created_at: Math.floor(Date.now() / 1000),
    updated_at: Math.floor(Date.now() / 1000)
  },
  object: 'event'
};

// Create webhook signature (this is a simplified version)
const timestamp = Math.floor(Date.now() / 1000);
const payload = JSON.stringify(webhookPayload);
const signature = `v1,${timestamp},${Buffer.from(payload).toString('base64')}`;

const headers = {
  'Content-Type': 'application/json',
  'svix-id': 'test_' + Date.now(),
  'svix-timestamp': timestamp.toString(),
  'svix-signature': signature
};

console.log('🔔 Testing webhook at:', WEBHOOK_URL);
console.log('📝 Payload:', JSON.stringify(webhookPayload, null, 2));
console.log('🔑 Headers:', JSON.stringify(headers, null, 2));

// Determine if we should use HTTP or HTTPS
const isHttps = WEBHOOK_URL.startsWith('https://');
const client = isHttps ? https : http;

const url = new URL(WEBHOOK_URL);
const options = {
  hostname: url.hostname,
  port: url.port || (isHttps ? 443 : 3003),
  path: url.pathname,
  method: 'POST',
  headers: headers
};

const req = client.request(options, (res) => {
  console.log(`📡 Response Status: ${res.statusCode}`);
  console.log(`📡 Response Headers:`, res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log(`📡 Response Body: ${data}`);
    
    if (res.statusCode === 200) {
      console.log('✅ Webhook test successful!');
    } else {
      console.log('❌ Webhook test failed!');
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Request error:', error.message);
});

req.write(payload);
req.end();

console.log('🚀 Webhook test request sent...'); 