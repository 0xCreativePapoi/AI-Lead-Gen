import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-07-30.basil",
});

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { subscription: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (!user.stripeCustomerId) {
      return NextResponse.json({ 
        error: "No Stripe customer ID found",
        user: { id: user.id, email: user.email }
      });
    }

    // Fetch subscription from Stripe
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripeCustomerId,
      status: 'active',
      expand: ['data.items.data.price.product']
    });

    const activeSubscription = subscriptions.data[0];

    if (!activeSubscription) {
      return NextResponse.json({
        message: "No active Stripe subscription found",
        user: { id: user.id, email: user.email, stripeCustomerId: user.stripeCustomerId },
        databaseSubscription: user.subscription
      });
    }

    // Extract detailed subscription information
    const subscriptionData = {
      id: activeSubscription.id,
      status: activeSubscription.status,
      currentPeriodStart: new Date((activeSubscription as any).current_period_start * 1000),
      currentPeriodEnd: new Date((activeSubscription as any).current_period_end * 1000),
      metadata: activeSubscription.metadata,
      items: activeSubscription.items.data.map(item => ({
        priceId: item.price.id,
        priceAmount: item.price.unit_amount,
        priceCurrency: item.price.currency,
        priceRecurring: item.price.recurring,
        productId: item.price.product,
        productName: typeof item.price.product === 'object' ? (item.price.product as any).name : 'N/A',
        productDescription: typeof item.price.product === 'object' ? (item.price.product as any).description : 'N/A'
      })),
      customerId: activeSubscription.customer,
      databaseSubscription: user.subscription
    };

    return NextResponse.json({
      message: "Stripe subscription data retrieved successfully",
      subscription: subscriptionData,
      user: { id: user.id, email: user.email, stripeCustomerId: user.stripeCustomerId }
    });

  } catch (error) {
    console.error("Error fetching Stripe subscription:", error);
    return NextResponse.json({ 
      error: "Failed to fetch Stripe subscription",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
} 