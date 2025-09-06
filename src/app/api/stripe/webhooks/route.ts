import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  console.log("🔄 Webhook received");
  
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");

  console.log("🔍 Webhook signature:", signature ? "Present" : "Missing");
  console.log("🔍 Stripe configured:", stripe ? "Yes" : "No");

  if (!signature) {
    console.error("❌ No webhook signature");
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  if (!stripe) {
    console.error("❌ Stripe not configured");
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
    console.log("🔍 Processing webhook event:", event.type);
    console.log("🔍 Event data:", JSON.stringify(event.data.object, null, 2));
    
    switch (event.type) {
      case "customer.subscription.created":
        console.log("🔄 Handling subscription created");
        await handleSubscriptionCreated(event.data.object);
        break;
      case "customer.subscription.updated":
        console.log("🔄 Handling subscription updated");
        await handleSubscriptionUpdated(event.data.object);
        break;
      case "customer.subscription.deleted":
        console.log("🔄 Handling subscription deleted");
        await handleSubscriptionDeleted(event.data.object);
        break;
      case "checkout.session.completed":
        console.log("🔄 Handling checkout completed");
        console.log("🔍 Checkout session data:", JSON.stringify(event.data.object, null, 2));
        await handleCheckoutCompleted(event.data.object);
        break;
      default:
        console.log("⚠️ Unhandled event type:", event.type);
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
    // Create new subscription record (don't upsert since we support multiple subscriptions)
    await (prisma as any).subscription.create({
      data: {
        userId: user.id,
        stripeSubscriptionId: subscription.id,
        stripeCustomerId: customerId,
        planType: planType,
        status: subscription.status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      }
    });
    console.log("✅ New subscription record created for user:", user.id, "plan:", planType);
  } catch (error) {
    console.error("Error creating subscription:", error);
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

  // Find and update the specific subscription by stripeSubscriptionId
  await (prisma as any).subscription.updateMany({
    where: { 
      userId: user.id,
      stripeSubscriptionId: subscription.id
    },
    data: {
      status: subscription.status,
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null,
    }
  });
  console.log("✅ Subscription updated for user:", user.id, "status:", subscription.status);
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

  // Find and update the specific subscription by stripeSubscriptionId
  await (prisma as any).subscription.updateMany({
    where: { 
      userId: user.id,
      stripeSubscriptionId: subscription.id
    },
    data: {
      status: "canceled",
      canceledAt: new Date(),
    }
  });
  console.log("✅ Subscription canceled for user:", user.id);
}

export async function handleCheckoutCompleted(session: any) {
  console.log("🔄 Handling checkout completed:", session.id);
  console.log("🔍 Full session object:", JSON.stringify(session, null, 2));
  
  const customerId = session.customer as string;
  console.log("🔍 Customer ID:", customerId);
  
  // First try to find user by stripeCustomerId
  let user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId } as any
  });

  if (!user) {
    console.log("🔍 User not found by stripeCustomerId, trying to find by session metadata...");
    
    // If not found by stripeCustomerId, try to find by session metadata
    if (session.metadata?.userId) {
      user = await prisma.user.findUnique({
        where: { id: session.metadata.userId }
      });
      
      if (user) {
        console.log("✅ Found user by metadata userId:", user.id);
        // Update user with stripeCustomerId
        await prisma.user.update({
          where: { id: user.id },
          data: { stripeCustomerId: customerId }
        });
        console.log("✅ Updated user with stripeCustomerId:", customerId);
      }
    }
    
    if (!user) {
      console.error("❌ User not found for customer:", customerId);
      console.log("🔍 Available users with stripeCustomerId:", await prisma.user.findMany({
        select: { id: true, email: true, stripeCustomerId: true }
      }));
      return;
    }
  }

  console.log("✅ Found user:", user.id, "for customer:", customerId);
  console.log("🔍 Session metadata:", session.metadata);

  // Create initial subscription record
  const planType = session.metadata?.planType || "MONTHLY";
  console.log("🔍 Using plan type:", planType);

  try {
    // Create new subscription record (don't upsert since we support multiple subscriptions)
    const newSubscription = await (prisma as any).subscription.create({
      data: {
        userId: user.id,
        stripeCustomerId: customerId,
        planType: planType,
        status: "active",
      }
    });
    console.log("✅ Initial subscription record created:", newSubscription);
  } catch (error) {
    console.error("❌ Error creating initial subscription:", error);
    console.error("❌ Error details:", {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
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