import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    console.log("Leads API called");
    
    const { userId } = await auth();
    console.log("User ID from auth:", userId);
    
    // Allow anonymous leads (userId can be null)
    let user = null;
    if (userId) {
      user = await prisma.user.findUnique({ where: { clerkId: userId } });
      console.log("Found user:", user?.id);
    }
    
    const body = await request.json();
    console.log("Request body:", body);
    
    const { magnetId, data } = body;
    
    if (!magnetId || !data) {
      console.log("Missing fields - magnetId:", magnetId, "data:", data);
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    // For template leads, just log and return success (NO DATABASE SAVE)
    if (magnetId.startsWith('template-')) {
      console.log("Template lead captured (not saved):", {
        magnetId: magnetId,
        data: data,
        timestamp: new Date().toISOString()
      });
      
      return NextResponse.json({ 
        message: "Lead captured successfully",
        lead: null // No database save
      });
    }
    
    // Check if magnet exists
    let magnet = await prisma.magnet.findUnique({
      where: { id: magnetId }
    });
    
    // Only save leads from real user magnets
    let lead = null;
    if (magnet) {
      lead = await prisma.lead.create({
        data: { 
          magnetId, 
          userId: user?.id || null, 
          data 
        }
      });
      console.log("Lead saved to database:", lead);
    }
    
    return NextResponse.json({ 
      message: "Lead captured successfully",
      lead: lead
    });
  } catch (err) {
    console.error("Leads API error:", err);
    console.error("Error details:", {
      message: err instanceof Error ? err.message : 'Unknown error',
      stack: err instanceof Error ? err.stack : undefined
    });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    const { searchParams } = new URL(request.url);
    const magnetId = searchParams.get("magnetId");
    
    const whereClause: any = {};
    
    // If user is admin, they can see all leads
    if (user.role !== "admin") {
      whereClause.userId = user.id;
    }
    
    // Filter by magnet if specified
    if (magnetId) {
      whereClause.magnetId = magnetId;
    }
    
    const leads = await prisma.lead.findMany({
      where: whereClause,
      include: {
        magnet: {
          select: {
            id: true,
            name: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });
    
    return NextResponse.json({ leads });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 