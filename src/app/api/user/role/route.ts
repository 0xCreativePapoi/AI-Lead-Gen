import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    console.log("API route called");
    const { userId } = await auth();
    console.log("userId from auth():", userId);
    
    if (!userId) {
      console.log("No userId found, returning 401");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    try {
      const user = await prisma.user.findUnique({ where: { clerkId: userId } });
      console.log("User from database:", user);
      
      if (!user) {
        console.log("User not found in database");
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      
      console.log("Returning role:", user.role);
      return NextResponse.json({ role: user.role });
    } catch (dbError: any) {
      console.error("❌ Database error fetching user:", dbError);
      
      // If it's a table missing error, return a default role instead of crashing
      if (dbError?.message && typeof dbError.message === 'string' && 
          dbError.message.includes('relation') && dbError.message.includes('does not exist')) {
        console.log("⚠️ Database tables missing, returning default role");
        return NextResponse.json({ role: "user" });
      }
      
      throw dbError;
    }
  } catch (err: any) {
    console.error("❌ API error:", err);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: err?.message || 'Unknown error'
    }, { status: 500 });
  }
}