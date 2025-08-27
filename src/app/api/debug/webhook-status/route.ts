import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  try {
    const webhookUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3003'}/api/stripe/webhooks`;
    
    return NextResponse.json({
      message: "Webhook status check",
      timestamp: new Date().toISOString(),
      webhookUrl: webhookUrl,
      environment: process.env.NODE_ENV,
      appUrl: process.env.NEXT_PUBLIC_APP_URL,
      instructions: [
        "1. Go to Stripe Dashboard → Webhooks",
        "2. Add endpoint: " + webhookUrl,
        "3. Select events: checkout.session.completed, customer.subscription.created, customer.subscription.updated",
        "4. Copy webhook signing secret to STRIPE_WEBHOOK_SECRET env var"
      ]
    });
    
  } catch (error) {
    console.error("Webhook status error:", error);
    return NextResponse.json({ 
      error: "Webhook status check failed",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
} 