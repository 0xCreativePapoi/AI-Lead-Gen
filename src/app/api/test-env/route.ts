import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    console.log("🔍 Testing database environment...");
    
    // Check environment variables first
    console.log("🔍 Environment check:");
    console.log("- DATABASE_URL:", process.env.DATABASE_URL ? "Set" : "NOT SET");
    console.log("- NODE_ENV:", process.env.NODE_ENV);
    console.log("- CLERK_SECRET_KEY:", process.env.CLERK_SECRET_KEY ? "Set" : "NOT SET");
    console.log("- OPENAI_API_KEY:", process.env.OPENAI_API_KEY ? "Set" : "NOT SET");
    
    // Check if DATABASE_URL is actually accessible
    if (process.env.DATABASE_URL) {
      console.log("✅ DATABASE_URL is set");
      // Check if it's a valid PostgreSQL URL
      if (process.env.DATABASE_URL.includes('postgresql://')) {
        console.log("✅ DATABASE_URL format looks correct");
      } else {
        console.log("⚠️ DATABASE_URL format might be incorrect");
      }
    } else {
      console.log("❌ DATABASE_URL is NOT set");
      return NextResponse.json({ 
        error: "DATABASE_URL environment variable is not set",
        details: "This is required for database connection",
        suggestion: "Check your .env file and restart the application"
      }, { status: 500 });
    }
    
    // Test basic connection
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log("✅ Basic database connection successful");
    } catch (error) {
      console.error("❌ Basic database connection failed:", error);
      return NextResponse.json({ 
        error: "Database connection failed",
        details: error instanceof Error ? error.message : String(error),
        env: {
          DATABASE_URL: process.env.DATABASE_URL ? "Set" : "NOT SET",
          NODE_ENV: process.env.NODE_ENV
        }
      }, { status: 500 });
    }
    
    // Check if tables exist
    try {
      const tables = await prisma.$queryRaw`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('User', 'Template', 'Magnet', 'UserMagnet')
        ORDER BY table_name
      `;
      console.log("✅ Tables check successful:", tables);
    } catch (error) {
      console.error("❌ Tables check failed:", error);
      return NextResponse.json({ 
        error: "Tables check failed",
        details: error instanceof Error ? error.message : String(error)
      }, { status: 500 });
    }
    
    // Check UserMagnet table structure
    try {
      const userMagnetColumns = await prisma.$queryRaw`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'UserMagnet'
        ORDER BY ordinal_position
      `;
      console.log("✅ UserMagnet table structure:", userMagnetColumns);
    } catch (error) {
      console.error("❌ UserMagnet structure check failed:", error);
      return NextResponse.json({ 
        error: "UserMagnet structure check failed",
        details: error instanceof Error ? error.message : String(error)
      }, { status: 500 });
    }
    
    // Test a simple UserMagnet query
    try {
      const count = await prisma.userMagnet.count();
      console.log("✅ UserMagnet count query successful:", count);
    } catch (error) {
      console.error("❌ UserMagnet count query failed:", error);
      return NextResponse.json({ 
        error: "UserMagnet count query failed",
        details: error instanceof Error ? error.message : String(error),
        code: (error as any)?.code || 'UNKNOWN'
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      message: "Database environment test successful",
      env: {
        DATABASE_URL: process.env.DATABASE_URL ? "Set" : "NOT SET",
        NODE_ENV: process.env.NODE_ENV,
        hasDatabaseUrl: !!process.env.DATABASE_URL,
        databaseUrlLength: process.env.DATABASE_URL ? process.env.DATABASE_URL.length : 0
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error("❌ Environment test failed:", error);
    return NextResponse.json({ 
      error: "Environment test failed",
      details: error instanceof Error ? error.message : String(error),
      env: {
        DATABASE_URL: process.env.DATABASE_URL ? "Set" : "NOT SET",
        NODE_ENV: process.env.NODE_ENV
      }
    }, { status: 500 });
  }
} 