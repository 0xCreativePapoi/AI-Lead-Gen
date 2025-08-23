import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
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

    // Get plan limits
    const planType = (user.subscription?.[0]?.planType as 'FREE' | 'MONTHLY') || 'FREE';
    const magnetLimit = getPlanMagnetLimit(planType);
    const leadLimit = getPlanLeadLimit(planType);

    // Calculate remaining
    const remainingMagnets = Math.max(0, magnetLimit - magnetCount);
    const remainingLeads = Math.max(0, leadLimit - leadCount);

    return NextResponse.json({
      usage: {
        magnets: {
          current: magnetCount,
          limit: magnetLimit,
          remaining: remainingMagnets
        },
        leads: {
          current: leadCount,
          limit: leadLimit,
          remaining: remainingLeads
        }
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