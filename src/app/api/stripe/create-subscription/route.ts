import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    console.log("🔄 Direct subscription creation endpoint called");
    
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
    
    const body = await request.json();
    const { planType = "MONTHLY" } = body;
    
    console.log("🔍 Creating subscription with plan type:", planType);
    
    // Check if user already has an active subscription
    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        userId: user.id,
        status: "active"
      }
    });
    
    if (existingSubscription) {
      console.log("✅ User already has active subscription:", existingSubscription.id);
      return NextResponse.json({ 
        message: "User already has active subscription",
        subscription: existingSubscription
      });
    }
    
    // Create subscription directly
    const newSubscription = await prisma.subscription.create({
      data: {
        userId: user.id,
        stripeCustomerId: user.stripeCustomerId || "direct_creation",
        planType: planType,
        status: "active",
        stripeSubscriptionId: "direct_creation_" + Date.now(),
      }
    });
    
    console.log("✅ Direct subscription created:", newSubscription);
    
    return NextResponse.json({ 
      message: "Subscription created successfully",
      subscription: newSubscription
    });
    
  } catch (error) {
    console.error("❌ Error in direct subscription creation:", error);
    return NextResponse.json({ 
      error: "Failed to create subscription",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
} 