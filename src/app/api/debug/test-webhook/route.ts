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
    const { eventType = "customer.subscription.created" } = body;
    
    // Simulate a Stripe webhook event
    let mockEvent;
    
    switch (eventType) {
      case "customer.subscription.created":
        mockEvent = {
          type: "customer.subscription.created",
          data: {
            object: {
              id: `sub_test_${Date.now()}`,
              customer: user.stripeCustomerId || `cus_test_${Date.now()}`,
              status: "active",
              current_period_start: Math.floor(Date.now() / 1000),
              current_period_end: Math.floor((Date.now() + 30 * 24 * 60 * 60 * 1000) / 1000),
              items: {
                data: [{
                  price: {
                    unit_amount: 2900, // $29.00
                    product: "prod_test_monthly"
                  }
                }]
              },
              metadata: {
                planType: "MONTHLY"
              }
            }
          }
        };
        break;
        
      case "checkout.session.completed":
        mockEvent = {
          type: "checkout.session.completed",
          data: {
            object: {
              id: `cs_test_${Date.now()}`,
              customer: user.stripeCustomerId || `cus_test_${Date.now()}`,
              metadata: {
                planType: "MONTHLY"
              }
            }
          }
        };
        break;
        
      default:
        return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
    }
    
    // Process the mock event
    console.log("🧪 Processing mock webhook event:", mockEvent.type);
    
    // Import the webhook handlers
    const { handleSubscriptionCreated, handleCheckoutCompleted } = await import('../../stripe/webhooks/route');
    
    try {
      if (eventType === "customer.subscription.created") {
        await handleSubscriptionCreated(mockEvent.data.object);
      } else if (eventType === "checkout.session.completed") {
        await handleCheckoutCompleted(mockEvent.data.object);
      }
      
      return NextResponse.json({
        message: "Mock webhook processed successfully",
        eventType,
        mockEvent
      });
    } catch (webhookError) {
      console.error("Error processing mock webhook:", webhookError);
      return NextResponse.json({
        error: "Webhook processing failed",
        details: webhookError instanceof Error ? webhookError.message : String(webhookError)
      }, { status: 500 });
    }
    
  } catch (error) {
    console.error("Error in test webhook:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 