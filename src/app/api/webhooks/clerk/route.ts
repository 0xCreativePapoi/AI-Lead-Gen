import { verifyWebhook } from '@clerk/nextjs/webhooks';
import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateUser } from '@/lib/getOrCreateUser';

const adminEmail = 'terterthedev@gmail.com';

export async function POST(req: NextRequest) {
  try {
    console.log("🔔 Clerk webhook received");
    
    // Get the webhook signature from headers
    const svix_id = req.headers.get("svix-id");
    const svix_timestamp = req.headers.get("svix-timestamp");
    const svix_signature = req.headers.get("svix-signature");
    
    console.log("Webhook headers:", { svix_id, svix_timestamp, svix_signature: svix_signature ? "present" : "missing" });
    
    const evt = await verifyWebhook(req);
    console.log("✅ Webhook verified, event type:", evt.type);
    
    if (evt.type === 'user.created') {
      const { id, email_addresses } = evt.data;
      const email = email_addresses[0]?.email_address;
      
      console.log("👤 User created event:", { id, email });
      
      if (!email) {
        console.error("❌ No email found in user.created event");
        return NextResponse.json({ error: 'No email found' }, { status: 400 });
      }
      
      try {
        const user = await getOrCreateUser({
          clerkId: id,
          email,
          role: email === adminEmail ? 'admin' : 'user',
        });
        console.log("✅ User created/updated in database:", user.id, user.email, user.role);
      } catch (userError) {
        console.error("❌ Error creating user in database:", userError);
        return NextResponse.json({ error: 'Failed to create user in database' }, { status: 500 });
      }
    } else if (evt.type === 'user.updated') {
      const { id, email_addresses } = evt.data;
      const email = email_addresses[0]?.email_address;
      
      console.log("👤 User updated event:", { id, email });
      
      if (email) {
        try {
          const user = await getOrCreateUser({
            clerkId: id,
            email,
            role: email === adminEmail ? 'admin' : 'user',
          });
          console.log("✅ User updated in database:", user.id, user.email, user.role);
        } catch (userError) {
          console.error("❌ Error updating user in database:", userError);
        }
      }
    } else {
      console.log("ℹ️ Unhandled webhook event type:", evt.type);
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("❌ Webhook verification failed:", error);
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }
} 