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
    const { name, description, type, content, isPublic } = body;
    
    if (!name || !description || !type || !content) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    // Only admins can create public templates
    if (isPublic && user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required to create public templates" }, { status: 403 });
    }
    
    const template = await prisma.template.create({
      data: {
        name,
        description,
        type,
        content: content as any, // Store the magnet configuration as JSON
        isPublic: isPublic || false,
        userId: user.id
      }
    });
    
    return NextResponse.json({ 
      message: "Template created successfully",
      template 
    });
  } catch (err) {
    console.error("❌ Templates API error:", err);
    console.error("❌ Error details:", {
      message: err instanceof Error ? err.message : 'Unknown error',
      stack: err instanceof Error ? err.stack : undefined,
      type: typeof err
    });
    return NextResponse.json({ 
      error: "Internal server error", 
      details: err instanceof Error ? err.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    console.log("🔍 Templates API GET called");
    
    // Test database connection
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log("✅ Database connection successful");
    } catch (dbError) {
      console.error("❌ Database connection failed:", dbError);
      throw new Error(`Database connection failed: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`);
    }
    
    const { searchParams } = new URL(request.url);
    const isPublic = searchParams.get("public") === "true";
    const userPrivate = searchParams.get("userPrivate") === "true";
    const limit = searchParams.get("limit");
    
    console.log("🔍 Request params:", { isPublic, userPrivate, limit });
    
    // If requesting user's private templates, require authentication
    if (userPrivate) {
      const { userId } = await auth();
      
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      
      const user = await prisma.user.findUnique({ where: { clerkId: userId } });
      
      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
      
      console.log("🔍 Fetching user's private templates for user:", user.id);
      
      try {
        const templates = await prisma.template.findMany({
          where: {
            userId: user.id,
            isPublic: false
          },
          orderBy: { createdAt: "desc" },
          ...(limit && { take: parseInt(limit) })
        });
        
        console.log("🔍 Found user's private templates:", templates.length);
        
        return NextResponse.json({ templates });
      } catch (dbError: any) {
        console.error("❌ Database error fetching user templates:", dbError);
        return NextResponse.json({ 
          error: "Database error", 
          details: dbError.message 
        }, { status: 500 });
      }
    }
    
    // If requesting public templates, allow unauthenticated access
    if (isPublic) {
      console.log("🔍 Fetching public templates...");
      
      try {
        const templates = await prisma.template.findMany({
          where: {
            isPublic: true
          },
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          },
          orderBy: { createdAt: "desc" },
          ...(limit && { take: parseInt(limit) })
        });
        
        console.log("🔍 Found templates:", templates.length);
        
        return NextResponse.json({ templates });
      } catch (dbError: any) {
        console.error("❌ Database error fetching templates:", dbError);
        
        return NextResponse.json({ 
          error: "Database error", 
          details: dbError.message 
        }, { status: 500 });
      }
    }
    
    // If no specific request, check if user is admin and return all templates
    const { userId } = await auth();
    
    if (userId) {
      const user = await prisma.user.findUnique({ where: { clerkId: userId } });
      
      if (user && user.role === "admin") {
        console.log("🔍 Admin user, fetching admin-created templates...");
        
        try {
          const templates = await prisma.template.findMany({
            where: {
              user: {
                role: "admin"
              }
            },
            include: {
              user: {
                select: {
                  name: true,
                  email: true
                }
              }
            },
            orderBy: { createdAt: "desc" },
            ...(limit && { take: parseInt(limit) })
          });
          
          console.log("🔍 Found admin-created templates:", templates.length);
          
          return NextResponse.json({ templates });
        } catch (dbError: any) {
          console.error("❌ Database error fetching admin templates:", dbError);
          return NextResponse.json({ 
            error: "Database error", 
            details: dbError.message 
          }, { status: 500 });
        }
      }
    }
    
    // Default: return error for invalid request
    return NextResponse.json({ 
      error: "Invalid request", 
      details: "Must specify either 'public=true' or 'userPrivate=true', or be an admin user" 
    }, { status: 400 });
    
  } catch (err) {
    console.error("❌ Templates API error:", err);
    return NextResponse.json({ 
      error: "Internal server error", 
      details: err instanceof Error ? err.message : 'Unknown error'
    }, { status: 500 });
  }
} 