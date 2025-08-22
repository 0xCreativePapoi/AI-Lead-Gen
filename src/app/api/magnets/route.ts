import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userPublished = searchParams.get("userPublished") === "true";
    
    if (userPublished) {
      const { userId } = await auth();
      
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      
      const user = await prisma.user.findUnique({ where: { clerkId: userId } });
      
      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      
      // Fetch magnets created by this user
      const magnets = await prisma.magnet.findMany({
        where: {
          userId: user.id
        },
        include: {
          user: {
            select: {
              name: true,
              email: true
            }
          },
          template: {
            select: {
              id: true,
              name: true,
              type: true,
              description: true
            }
          }
        },
        orderBy: { createdAt: "desc" }
      });
      
      return NextResponse.json({ magnets });
    }
    
    // Default: return error for invalid request
    return NextResponse.json({ 
      error: "Invalid request", 
      details: "Must specify 'userPublished=true'" 
    }, { status: 400 });
    
  } catch (err) {
    console.error("❌ Magnets API error:", err);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: err instanceof Error ? err.message : 'Unknown error'
    }, { status: 500 });
  }
} 