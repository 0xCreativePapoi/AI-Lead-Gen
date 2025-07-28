import { verifyWebhook } from '@clerk/nextjs/webhooks';
import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateUser } from '@/lib/getOrCreateUser';

const adminEmail = 'terterthedev@gmail.com';

export async function POST(req: NextRequest) {
  try {
    console.log("Webhook received");
    const evt = await verifyWebhook(req);
    if (evt.type === 'user.created') {
      const { id, email_addresses } = evt.data;
      const email = email_addresses[0]?.email_address;
      if (!email) return NextResponse.json({ error: 'No email found' }, { status: 400 });
      await getOrCreateUser({
        clerkId: id,
        email,
        role: email === adminEmail ? 'admin' : 'user',
      });
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }
} 