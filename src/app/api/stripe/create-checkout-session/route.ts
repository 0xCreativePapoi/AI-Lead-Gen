import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { getPlanName } from "@/lib/subscription";

export async function POST(request: Request) {
  try {
    console.log("Creating checkout session...");
    
    const { userId } = await auth();
    
    if (!userId) {
      console.log("No userId found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    console.log("UserId:", userId);
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      console.log("User not found in database");
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    console.log("User found:", user.id);
    
    const body = await request.json();
    const { planType, successUrl, cancelUrl } = body;
    
    console.log("Request body:", { planType, successUrl, cancelUrl });
    
    if (!planType || !successUrl || !cancelUrl) {
      console.log("Missing required fields");
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    if (!stripe) {
      console.log("Stripe not initialized");
      return NextResponse.json({ error: "Stripe not configured" }, { status: 500 });
    }

    // Get or create Stripe customer
    let customerId = (user as any).stripeCustomerId;
    
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name || undefined,
        metadata: {
          userId: user.id,
          clerkId: userId
        }
      });
      
      customerId = customer.id;
      
      // Update user with Stripe customer ID
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId } as any
      });
    }
    
    console.log("Creating Stripe checkout session...");
    
    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${getPlanName(planType)} Plan`,
              description: `Lead Magnet Platform - ${getPlanName(planType)} subscription`
            },
            unit_amount: getPlanPrice(planType) * 100, // Convert to cents
            recurring: {
              interval: getPlanInterval(planType)
            }
          },
          quantity: 1
        }
      ],
      mode: "subscription",
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId: user.id,
        planType: planType
      }
    });
    
    console.log("✅ Checkout session created:", session.id);
    console.log("🔍 Session details:", {
      id: session.id,
      customer: session.customer,
      metadata: session.metadata,
      success_url: session.success_url,
      cancel_url: session.cancel_url
    });

    // Create a pending subscription record as backup
    try {
      console.log("🔍 Creating pending subscription as backup...");
      const pendingSubscription = await prisma.subscription.create({
        data: {
          userId: user.id,
          stripeCustomerId: customerId,
          planType: planType,
          status: "pending",
          stripeSubscriptionId: null, // Will be updated when webhook is received
        }
      });
      console.log("✅ Pending subscription created:", pendingSubscription.id);
    } catch (error) {
      console.error("❌ Error creating pending subscription:", error);
      // Don't fail the checkout if this backup creation fails
    }

    return NextResponse.json({ sessionId: session.id });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    
    // More detailed error logging
    if (error instanceof Error) {
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
    }
    
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
}

function getPlanPrice(planType: string): number {
  const prices = {
    MONTHLY: 29,
    monthly: 29,
    quarterly: 79,
    semi_annual: 149
  };
  return prices[planType as keyof typeof prices] || 0;
}

function getPlanInterval(planType: string): "month" | "year" {
  if (planType === "quarterly") return "month";
  if (planType === "semi_annual") return "month";
  return "month";
} 