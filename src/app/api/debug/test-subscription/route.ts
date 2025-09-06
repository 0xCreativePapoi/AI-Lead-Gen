import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { planType = "MONTHLY" } = body;

    // Get user
    const user = await prisma.user.findUnique({
      where: { clerkId: userId }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    console.log("🔍 Testing subscription creation for user:", user.id, "plan:", planType);

    // Try to create a test subscription
    try {
      const subscription = await prisma.subscription.create({
        data: {
          userId: user.id,
          stripeCustomerId: user.stripeCustomerId || "test-customer",
          stripeSubscriptionId: "test-subscription-" + Date.now(),
          planType: planType,
          status: "active",
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        }
      });

      console.log("✅ Test subscription created:", subscription);

      return NextResponse.json({
        message: "Test subscription created successfully",
        subscription: subscription
      });

    } catch (dbError) {
      console.error("❌ Database error creating subscription:", dbError);
      return NextResponse.json({
        error: "Database error",
        details: dbError instanceof Error ? dbError.message : String(dbError)
      }, { status: 500 });
    }

  } catch (error) {
    console.error("Error in test subscription endpoint:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
} 