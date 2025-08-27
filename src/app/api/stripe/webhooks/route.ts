import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { stripe } from "@/lib/stripe";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  if (!stripe) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 500 });
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
        await handleSubscriptionCreated(event.data.object);
        break;
      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event.data.object);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object);
        break;
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object);
        break;
      default:
        // Unhandled event type
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}

export async function handleSubscriptionCreated(subscription: any) {
  const customerId = subscription.customer as string;
  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId } as any
  });

  if (!user) {
    console.error("User not found for customer:", customerId);
    return;
  }

  // Create or update subscription
  const planType = getPlanTypeFromSubscription(subscription);

  try {
    await (prisma as any).subscription.upsert({
      where: { userId: user.id },
      update: {
        stripeSubscriptionId: subscription.id,
        stripeCustomerId: customerId,
        planType: planType,
        status: subscription.status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      },
      create: {
        userId: user.id,
        stripeSubscriptionId: subscription.id,
        stripeCustomerId: customerId,
        planType: planType,
        status: subscription.status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      }
    });
  } catch (error) {
    console.error("Error creating/updating subscription:", error);
  }
}

async function handleSubscriptionUpdated(subscription: any) {
  const customerId = subscription.customer as string;
  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId } as any
  });

  if (!user) {
    console.error("User not found for customer:", customerId);
    return;
  }

  // Update subscription
  await (prisma as any).subscription.update({
    where: { userId: user.id },
    data: {
      status: subscription.status,
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null,
    }
  });
}

async function handleSubscriptionDeleted(subscription: any) {
  const customerId = subscription.customer as string;
  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId } as any
  });

  if (!user) {
    console.error("User not found for customer:", customerId);
    return;
  }

  // Update subscription status
  await (prisma as any).subscription.update({
    where: { userId: user.id },
    data: {
      status: "canceled",
      canceledAt: new Date(),
    }
  });
}

export async function handleCheckoutCompleted(session: any) {
  console.log("🔄 Handling checkout completed:", session.id);
  
  const customerId = session.customer as string;
  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId } as any
  });

  if (!user) {
    console.error("User not found for customer:", customerId);
    return;
  }

  console.log("Found user:", user.id, "for customer:", customerId);
  console.log("Session metadata:", session.metadata);

  // Create initial subscription record
  const planType = session.metadata?.planType || "MONTHLY";
  console.log("Using plan type from metadata:", planType);

  try {
    await (prisma as any).subscription.upsert({
      where: { userId: user.id },
      update: {
        stripeCustomerId: customerId,
        planType: planType,
        status: "active",
      },
      create: {
        userId: user.id,
        stripeCustomerId: customerId,
        planType: planType,
        status: "active",
      }
    });
    console.log("✅ Initial subscription record created/updated for user:", user.id);
  } catch (error) {
    console.error("❌ Error creating/updating initial subscription:", error);
  }
}

function getPlanTypeFromSubscription(subscription: any): string {
  // Extract plan type from subscription metadata or product
  const productId = subscription.items?.data[0]?.price?.product;
  const priceAmount = subscription.items?.data[0]?.price?.unit_amount;
  const priceId = subscription.items?.data[0]?.price?.id;
  
  // First priority: Check subscription metadata
  if (subscription.metadata?.planType) {
    return subscription.metadata.planType.toUpperCase();
  }
  
  // Second priority: Check price amount (most reliable)
  if (priceAmount === 2900) { // $29.00 in cents
    return "MONTHLY";
  }
  
  // Third priority: Check specific price IDs (add your Stripe price IDs here)
  if (priceId) {
    // Add your specific Stripe price IDs here
    // Example: if (priceId === 'price_1234567890') return "MONTHLY";
  }
  
  // Fourth priority: Check product ID (add your Stripe product IDs here)
  if (productId) {
    // Add your specific Stripe product IDs here
    // Example: if (productId === 'prod_1234567890') return "MONTHLY";
  }
  
  // Fallback: Default to MONTHLY for now
  console.warn("Could not determine plan type from Stripe data, defaulting to MONTHLY");
  return "MONTHLY";
} 