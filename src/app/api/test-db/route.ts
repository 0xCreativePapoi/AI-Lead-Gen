import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    console.log("🔍 Testing database connection...");
    
    // Check environment
    console.log("- DATABASE_URL:", process.env.DATABASE_URL ? "Set" : "NOT SET");
    console.log("- NODE_ENV:", process.env.NODE_ENV);
    
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ 
        error: "DATABASE_URL not set",
        env: { NODE_ENV: process.env.NODE_ENV }
      }, { status: 500 });
    }
    
    // Test basic connection
    try {
      const result = await prisma.$queryRaw`SELECT 1 as test`;
      console.log("✅ Database connection successful:", result);
      
      return NextResponse.json({ 
        success: true,
        message: "Database connection successful",
        result: result,
        env: { NODE_ENV: process.env.NODE_ENV }
      });
      
    } catch (dbError) {
      console.error("❌ Database connection failed:", dbError);
      
      return NextResponse.json({ 
        error: "Database connection failed",
        details: dbError instanceof Error ? dbError.message : String(dbError),
        code: (dbError as any)?.code || 'UNKNOWN',
        env: { NODE_ENV: process.env.NODE_ENV }
      }, { status: 500 });
    }
    
  } catch (error) {
    console.error("❌ Test failed:", error);
    return NextResponse.json({ 
      error: "Test failed",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
} 