import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await prisma.user.findUnique({ 
      where: { clerkId: userId },
      include: { 
        subscription: true,
        magnets: {
          where: { published: true },
          select: { id: true, name: true, published: true, publishedAt: true }
        }
      } as any
    });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    const subscriptions = (user as any).subscription;
    const subscription = Array.isArray(subscriptions) ? subscriptions[0] : subscriptions;
    
    return NextResponse.json({
      debug: {
        userId: user.id,
        clerkId: user.clerkId,
        email: user.email,
        stripeCustomerId: user.stripeCustomerId,
        subscriptionCount: Array.isArray(subscriptions) ? subscriptions.length : (subscriptions ? 1 : 0),
        subscription: subscription ? {
          id: subscription.id,
          planType: subscription.planType,
          status: subscription.status,
          stripeSubscriptionId: subscription.stripeSubscriptionId,
          stripeCustomerId: subscription.stripeCustomerId,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
          canceledAt: subscription.canceledAt,
          createdAt: subscription.createdAt,
          updatedAt: subscription.updatedAt
        } : null,
        publishedMagnets: (user as any).magnets,
        magnetCount: (user as any).magnets?.length || 0
      }
    });
  } catch (error) {
    console.error("Error in debug subscription:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 