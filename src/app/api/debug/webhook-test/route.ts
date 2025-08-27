import { NextRequest, NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    console.log("🔍 Webhook test endpoint called");
    
    const body = await request.text();
    console.log("🔍 Request body:", body);
    
    const headersList = request.headers;
    console.log("🔍 Headers:", Object.fromEntries(headersList.entries()));
    
    // Simulate a checkout session completed event
    console.log("🔍 Simulating checkout session completed event...");
    
    // This simulates what Stripe would send
    const mockEvent = {
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_" + Date.now(),
          customer: "cus_test_customer",
          metadata: {
            userId: "test-user-id",
            planType: "MONTHLY"
          }
        }
      }
    };
    
    console.log("🔍 Mock event created:", mockEvent);
    
    return NextResponse.json({
      message: "Webhook test successful",
      timestamp: new Date().toISOString(),
      bodyLength: body.length,
      headers: Object.fromEntries(headersList.entries()),
      mockEvent: mockEvent
    });
    
  } catch (error) {
    console.error("Webhook test error:", error);
    return NextResponse.json({ 
      error: "Webhook test failed",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: "Webhook test endpoint - use POST to test",
    timestamp: new Date().toISOString()
  });
} 