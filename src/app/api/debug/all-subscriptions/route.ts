import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin
    const currentUser = await prisma.user.findUnique({
      where: { clerkId: userId }
    });

    if (!currentUser || currentUser.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    // Get all users with their subscription data
    const allUsers = await prisma.user.findMany({
      include: {
        subscription: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Process each user's subscription data
    const userSubscriptions = allUsers.map(user => {
      const subscriptions = (user as any).subscription;
      let subscriptionStatus = "No subscription data";
      let planType = "N/A";
      let isActive = false;
      let subscriptionCount = 0;

      if (subscriptions) {
        if (Array.isArray(subscriptions)) {
          subscriptionCount = subscriptions.length;
          const activeSub = subscriptions.find(sub => sub.status === 'active');
          if (activeSub) {
            subscriptionStatus = "Active subscription found";
            planType = activeSub.planType || "Unknown";
            isActive = true;
          } else if (subscriptions.length > 0) {
            subscriptionStatus = `Found ${subscriptions.length} subscriptions, none active`;
            planType = subscriptions[0].planType || "Unknown";
          }
        } else {
          subscriptionCount = 1;
          subscriptionStatus = subscriptions.status || "Unknown status";
          planType = subscriptions.planType || "Unknown";
          isActive = subscriptions.status === 'active';
        }
      }

      return {
        userId: user.id,
        clerkId: user.clerkId,
        email: user.email,
        name: user.name,
        role: user.role,
        stripeCustomerId: user.stripeCustomerId,
        createdAt: user.createdAt,
        subscriptionStatus,
        planType,
        isActive,
        subscriptionCount,
        rawSubscriptionData: subscriptions
      };
    });

    return NextResponse.json({
      message: "All users subscription data retrieved",
      totalUsers: allUsers.length,
      users: userSubscriptions
    });

  } catch (error) {
    console.error("Error fetching all subscriptions:", error);
    return NextResponse.json({ 
      error: "Failed to fetch all subscriptions",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
} 