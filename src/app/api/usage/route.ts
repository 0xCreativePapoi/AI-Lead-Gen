import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getPlanMagnetLimit, getPlanLeadLimit } from "@/lib/subscription";

export async function GET(request: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      include: {
        subscription: true
      }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get current month's start date
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Count published magnets
    const magnetCount = await prisma.magnet.count({
      where: {
        userId: user.id,
        published: true
      }
    });

    // Count leads for current month
    const leadCount = await prisma.lead.count({
      where: {
        userId: user.id,
        createdAt: {
          gte: monthStart
        }
      }
    });

    // Get plan limits - properly handle subscription array
    let planType: 'FREE' | 'MONTHLY' = 'FREE';
    let isSubscriptionActive = false;
    
    console.log("🔍 Usage API - User:", { id: user.id, email: user.email });
    console.log("🔍 Usage API - Raw subscription data:", user.subscription);
    
    if (user.subscription && Array.isArray(user.subscription)) {
      console.log("🔍 Usage API - Subscription is an array with", user.subscription.length, "items");
      // Find active subscription
      const activeSubscription = user.subscription.find(sub => sub.status === 'active');
      console.log("🔍 Usage API - Active subscription found:", activeSubscription);
      if (activeSubscription) {
        planType = (activeSubscription.planType as 'FREE' | 'MONTHLY') || 'FREE';
        isSubscriptionActive = true;
      }
    } else if (user.subscription && !Array.isArray(user.subscription)) {
      console.log("🔍 Usage API - Subscription is a single object");
      // Single subscription object
      const singleSub = user.subscription as any;
      console.log("🔍 Usage API - Single subscription:", singleSub);
      if (singleSub.status === 'active') {
        planType = (singleSub.planType as 'FREE' | 'MONTHLY') || 'FREE';
        isSubscriptionActive = true;
      }
    } else {
      console.log("🔍 Usage API - No subscription data found");
    }
    
    console.log("🔍 Usage API - Final plan type:", planType, "Active:", isSubscriptionActive);
    
    const magnetLimit = getPlanMagnetLimit(planType);
    const leadLimit = getPlanLeadLimit(planType);
    
    console.log("🔍 Usage API - Plan limits calculated:", {
      planType,
      magnetLimit,
      leadLimit,
      isSubscriptionActive
    });
    
    console.log("🔍 Usage API - PLANS object:", {
      FREE: { magnets: 1, leadsPerMonth: 20 },
      MONTHLY: { magnets: 20, leadsPerMonth: 100 }
    });

    // Calculate remaining
    const remainingMagnets = Math.max(0, magnetLimit - magnetCount);
    const remainingLeads = Math.max(0, leadLimit - leadCount);

    return NextResponse.json({
      usage: {
        magnetCount: magnetCount,
        leadCount: leadCount,
        magnetLimit: magnetLimit,
        leadLimit: leadLimit,
        remainingMagnets: remainingMagnets,
        remainingLeads: remainingLeads
      },
      plan: {
        type: planType,
        isActive: user.subscription?.[0]?.status === 'active'
      }
    });

  } catch (error) {
    console.error("Usage API error:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 