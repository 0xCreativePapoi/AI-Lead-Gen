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
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Error processing webhook:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}

async function handleSubscriptionCreated(subscription: any) {
  const customerId = subscription.customer as string;
  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId } as any
  });

  if (!user) {
    console.error("User not found for customer:", customerId);
    return;
  }

  // Create or update subscription
  await (prisma as any).subscription.upsert({
    where: { userId: user.id },
    update: {
      stripeSubscriptionId: subscription.id,
      planType: getPlanTypeFromSubscription(subscription),
      status: subscription.status,
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    },
    create: {
      userId: user.id,
      stripeSubscriptionId: subscription.id,
      stripeCustomerId: customerId,
      planType: getPlanTypeFromSubscription(subscription),
      status: subscription.status,
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    }
  });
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

async function handleCheckoutCompleted(session: any) {
  const customerId = session.customer as string;
  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId } as any
  });

  if (!user) {
    console.error("User not found for customer:", customerId);
    return;
  }

  // Create initial subscription record
  await (prisma as any).subscription.upsert({
    where: { userId: user.id },
    update: {
      stripeCustomerId: customerId,
      planType: session.metadata?.planType || "monthly",
      status: "active",
    },
    create: {
      userId: user.id,
      stripeCustomerId: customerId,
      planType: session.metadata?.planType || "monthly",
      status: "active",
    }
  });
}

function getPlanTypeFromSubscription(subscription: any): string {
  // Extract plan type from subscription metadata or product
  const productId = subscription.items?.data[0]?.price?.product;
  
  // You can map Stripe product IDs to plan types
  // For now, default to monthly
  return "monthly";
} 