import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { isSubscriptionActive } from "@/lib/subscription";

export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await prisma.user.findUnique({ 
      where: { clerkId: userId },
      include: { subscription: true } as any
    });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    const subscriptions = (user as any).subscription;
    console.log("🔍 Raw subscription data:", subscriptions);
    console.log("🔍 User ID:", user.id, "Clerk ID:", user.clerkId, "Email:", user.email);
    
    // Handle both array and single subscription cases
    let subscription = null;
    if (Array.isArray(subscriptions)) {
      console.log("🔍 Subscription is an array with", subscriptions.length, "items");
      subscription = subscriptions.find(sub => sub.status === 'active') || subscriptions[0];
      console.log("🔍 All subscriptions:", subscriptions.map(sub => ({
        id: sub.id,
        planType: sub.planType,
        status: sub.status,
        stripeSubscriptionId: sub.stripeSubscriptionId
      })));
    } else if (subscriptions) {
      console.log("🔍 Subscription is a single object");
      subscription = subscriptions;
    } else {
      console.log("🔍 No subscription data found");
    }
    
    console.log("🔍 Processed subscription:", subscription);
    
    const isActive = isSubscriptionActive(subscription);
    console.log("🔍 Is subscription active:", isActive);
    
    return NextResponse.json({
      subscription: subscription ? {
        id: subscription.id,
        planType: subscription.planType,
        status: subscription.status,
        currentPeriodStart: subscription.currentPeriodStart,
        currentPeriodEnd: subscription.currentPeriodEnd,
        canceledAt: subscription.canceledAt,
        isActive
      } : null,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Error fetching subscription:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 