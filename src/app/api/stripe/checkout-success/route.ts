import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    console.log("🔄 Checkout success endpoint called");
    
    const { userId } = await auth();
    
    if (!userId) {
      console.log("❌ No userId found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    console.log("🔍 User ID:", userId);
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      console.log("❌ User not found in database");
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    console.log("✅ User found:", user.id);
    
    if (!user.stripeCustomerId) {
      console.log("❌ User has no Stripe customer ID");
      return NextResponse.json({ error: "No Stripe customer found" }, { status: 400 });
    }
    
    // Get the latest subscription from Stripe
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripeCustomerId,
      status: 'active',
      limit: 1
    });
    
    if (subscriptions.data.length === 0) {
      console.log("❌ No active subscriptions found in Stripe");
      return NextResponse.json({ error: "No subscription found" }, { status: 404 });
    }
    
    const stripeSubscription = subscriptions.data[0];
    console.log("✅ Found Stripe subscription:", stripeSubscription.id);
    
    // Check if subscription already exists in database
    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        stripeSubscriptionId: stripeSubscription.id
      }
    });
    
    if (existingSubscription) {
      console.log("✅ Subscription already exists in database");
      return NextResponse.json({ 
        message: "Subscription already processed",
        subscription: existingSubscription
      });
    }

    // Check if there's a pending subscription to update
    const pendingSubscription = await prisma.subscription.findFirst({
      where: {
        userId: user.id,
        status: "pending",
        planType: "MONTHLY"
      }
    });

    if (pendingSubscription) {
      console.log("✅ Found pending subscription, updating it...");
      const updatedSubscription = await prisma.subscription.update({
        where: { id: pendingSubscription.id },
        data: {
          stripeSubscriptionId: stripeSubscription.id,
          status: stripeSubscription.status,
          currentPeriodStart: new Date((stripeSubscription as any).current_period_start * 1000),
          currentPeriodEnd: new Date((stripeSubscription as any).current_period_end * 1000),
        }
      });
      console.log("✅ Pending subscription updated:", updatedSubscription);
      return NextResponse.json({ 
        message: "Pending subscription updated",
        subscription: updatedSubscription
      });
    }
    
    // Create new subscription in database
    const planType = stripeSubscription.metadata?.planType || "MONTHLY";
    console.log("🔍 Creating new subscription with plan type:", planType);
    
    const newSubscription = await prisma.subscription.create({
      data: {
        userId: user.id,
        stripeSubscriptionId: stripeSubscription.id,
        stripeCustomerId: user.stripeCustomerId,
        planType: planType,
        status: stripeSubscription.status,
        currentPeriodStart: new Date((stripeSubscription as any).current_period_start * 1000),
        currentPeriodEnd: new Date((stripeSubscription as any).current_period_end * 1000),
      }
    });
    
    console.log("✅ Subscription created in database:", newSubscription);
    
    return NextResponse.json({ 
      message: "Subscription created successfully",
      subscription: newSubscription
    });
    
  } catch (error) {
    console.error("❌ Error in checkout success:", error);
    return NextResponse.json({ 
      error: "Failed to process checkout success",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
} 