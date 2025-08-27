import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    const body = await request.json();
    const { planType = "MONTHLY", status = "active" } = body;
    
    // Check if subscription already exists
    const existingSubscription = await prisma.subscription.findFirst({
      where: { userId: user.id }
    });
    
    if (existingSubscription) {
      // Update existing subscription
      const updatedSubscription = await prisma.subscription.update({
        where: { id: existingSubscription.id },
        data: {
          planType,
          status,
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        }
      });
      
      return NextResponse.json({
        message: "Subscription updated",
        subscription: updatedSubscription
      });
    } else {
      // Create new subscription
      const newSubscription = await prisma.subscription.create({
        data: {
          userId: user.id,
          planType,
          status,
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        }
      });
      
      return NextResponse.json({
        message: "Subscription created",
        subscription: newSubscription
      });
    }
  } catch (error) {
    console.error("Error creating/updating subscription:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 