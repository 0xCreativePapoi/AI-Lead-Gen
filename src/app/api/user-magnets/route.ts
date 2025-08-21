import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    console.log("🔍 User-magnets POST API called");
    
    // Check environment variables first
    console.log("🔍 Environment check:");
    console.log("- DATABASE_URL:", process.env.DATABASE_URL ? "Set" : "NOT SET");
    console.log("- NODE_ENV:", process.env.NODE_ENV);
    console.log("- CLERK_SECRET_KEY:", process.env.CLERK_SECRET_KEY ? "Set" : "NOT SET");
    
    if (!process.env.DATABASE_URL) {
      console.error("❌ DATABASE_URL environment variable is not set");
      return NextResponse.json({ 
        error: "Database configuration missing",
        details: "DATABASE_URL environment variable is not set",
        suggestion: "Please check your environment configuration"
      }, { status: 500 });
    }
    
    // Test database connection first
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log("✅ Database connection successful");
    } catch (dbError) {
      console.error("❌ Database connection failed:", dbError);
      return NextResponse.json({ 
        error: "Database connection failed. Please check your database configuration.",
        details: dbError instanceof Error ? dbError.message : String(dbError),
        // env: {
        //   DATABASE_URL: process.env.DATABASE_URL ? "Set" : "NOT SET",
        //   NODE_ENV: process.env.NODE_ENV
        // }
      }, { status: 500 });
    }
    
    const { userId } = await auth();
    
    if (!userId) {
      console.log("❌ No user ID from auth");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    console.log("🔍 User ID from auth:", userId);
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      console.log("❌ User not found in database");
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    console.log("✅ User found:", { id: user.id, email: user.email });
    
    const body = await request.json();
    const { name, description, type, content, originalTemplateId } = body;
    
    console.log("🔍 Request body:", { name, description, type, originalTemplateId });
    console.log("🔍 Content type:", typeof content);
    console.log("🔍 Content keys:", content ? Object.keys(content) : "null");
    
    if (!name || !description || !type || !content || !originalTemplateId) {
      console.log("❌ Missing required fields:", { name: !!name, description: !!description, type: !!type, content: !!content, originalTemplateId: !!originalTemplateId });
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    // First, find the actual template to get its UUID
    // Try to find by UUID first, then by name, then by content JSON id
    let template = await prisma.template.findFirst({
      where: { 
        OR: [
          { id: originalTemplateId },
          { name: originalTemplateId }
        ]
      }
    });
    
    // If not found, try to find by content JSON id
    if (!template) {
      console.log("Template not found by UUID or name, trying JSON content lookup...");
      template = await prisma.template.findFirst({
        where: {
          content: {
            path: ['id'],
            equals: originalTemplateId
          }
        }
      });
    }
    
    if (!template) {
      console.error("❌ Template not found for ID:", originalTemplateId);
      
      try {
        // Let's see what templates exist in the database
        const allTemplates = await prisma.template.findMany({
          select: { id: true, name: true, content: true }
        });
        console.log("🔍 Available templates:", allTemplates.map(t => ({
          id: t.id,
          name: t.name,
          contentId: (t.content as any)?.id
        })));
        
        // Check if the template table exists at all
        const tableExists = await prisma.$queryRaw`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'Template'
          );
        `;
        console.log("🔍 Template table exists:", tableExists);
        
      } catch (debugError) {
        console.error("❌ Error checking templates:", debugError);
      }
      
      return NextResponse.json({ 
        error: "Template not found", 
        details: `No template found with ID: ${originalTemplateId}`,
        suggestion: "Please ensure the template exists and you have access to it."
      }, { status: 404 });
    }
    
    console.log("✅ Found template:", template.id, "for originalTemplateId:", originalTemplateId);
    
    // Check if user already has a customized version of this template
    const existingUserMagnet = await prisma.userMagnet.findFirst({
      where: {
        userId: user.id,
        originalTemplateId: originalTemplateId
      }
    });
    
    let userMagnet;
    let magnet; // Declare magnet here
    
    if (existingUserMagnet) {
      console.log("🔄 Updating existing UserMagnet:", existingUserMagnet.id);
      // Update existing customized magnet
      try {
        userMagnet = await prisma.userMagnet.update({
          where: { id: existingUserMagnet.id },
          data: {
            name,
            description,
            type,
            content: content as any,
          }
        });
        console.log("✅ Updated existing UserMagnet:", userMagnet.id);
      } catch (userMagnetError) {
        console.error("❌ Error updating UserMagnet:", userMagnetError);
        console.error("❌ Error details:", {
          code: (userMagnetError as any)?.code,
          meta: (userMagnetError as any)?.meta,
          message: userMagnetError instanceof Error ? userMagnetError.message : String(userMagnetError)
        });
        return NextResponse.json({ 
          error: "Failed to update UserMagnet",
          details: userMagnetError instanceof Error ? userMagnetError.message : String(userMagnetError),
          code: (userMagnetError as any)?.code || 'UNKNOWN'
        }, { status: 500 });
      }
      
      // Also update/create corresponding Magnet record for leads
      const existingMagnet = await prisma.magnet.findFirst({
        where: { 
          userId: user.id, 
          templateId: template.id // Use the actual template UUID
        }
      });
      
      console.log("🔍 Saving magnet with content:", content);
      console.log("🔍 Gating strategy in content:", (content as any).gatingStrategy);
      
      if (existingMagnet) {
        try {
          magnet = await prisma.magnet.update({
            where: { id: existingMagnet.id },
            data: { 
              name, 
              description, 
              config: content as any 
            }
          });
          console.log("✅ Updated existing magnet:", magnet.id);
        } catch (magnetError) {
          console.error("❌ Error updating magnet:", magnetError);
          console.error("❌ Magnet error details:", {
            code: (magnetError as any)?.code,
            meta: (magnetError as any)?.meta,
            message: magnetError instanceof Error ? magnetError.message : String(magnetError)
          });
          return NextResponse.json({ 
            error: "Failed to update magnet",
            details: magnetError instanceof Error ? magnetError.message : String(magnetError),
            code: (magnetError as any)?.code || 'UNKNOWN'
          }, { status: 500 });
        }
      } else {
        try {
          magnet = await prisma.magnet.create({
            data: { 
              userId: user.id, 
              templateId: template.id, // Use the actual template UUID
              name, 
              description, 
              config: content as any 
            }
          });
          console.log("✅ Created new magnet:", magnet.id);
        } catch (magnetError) {
          console.error("❌ Error creating magnet:", magnetError);
          console.error("❌ Magnet creation error details:", {
            code: (magnetError as any)?.code,
            meta: (magnetError as any)?.meta,
            message: magnetError instanceof Error ? magnetError.message : String(magnetError)
          });
          return NextResponse.json({ 
            error: "Failed to create magnet",
            details: magnetError instanceof Error ? magnetError.message : String(magnetError),
            code: (magnetError as any)?.code || 'UNKNOWN'
          }, { status: 500 });
        }
      }
    } else {
      console.log("🆕 Creating new UserMagnet");
      // Create new customized magnet
      try {
        userMagnet = await prisma.userMagnet.create({
          data: {
            name,
            description,
            type,
            content: content as any,
            originalTemplateId,
            userId: user.id
          }
        });
        console.log("✅ Created new UserMagnet:", userMagnet.id);
      } catch (userMagnetError) {
        console.error("❌ Error creating UserMagnet:", userMagnetError);
        console.error("❌ UserMagnet creation error details:", {
          code: (userMagnetError as any)?.code,
          meta: (userMagnetError as any)?.meta,
          message: userMagnetError instanceof Error ? userMagnetError.message : String(userMagnetError)
        });
        return NextResponse.json({ 
          error: "Failed to create UserMagnet",
          details: userMagnetError instanceof Error ? userMagnetError.message : String(userMagnetError),
          code: (userMagnetError as any)?.code || 'UNKNOWN'
        }, { status: 500 });
      }
      
      // Also create corresponding Magnet record for leads
      console.log("🔍 Creating new magnet with content:", content);
      console.log("🔍 Gating strategy in new magnet:", (content as any).gatingStrategy);
      
      try {
        magnet = await prisma.magnet.create({
          data: { 
            userId: user.id, 
            templateId: template.id, // Use the actual template UUID
            name, 
            description, 
            config: content as any 
          }
        });
        console.log("✅ Created new magnet in else block:", magnet.id);
      } catch (magnetError) {
        console.error("❌ Error creating magnet:", magnetError);
        console.error("❌ Magnet creation error details:", {
          code: (magnetError as any)?.code,
          meta: (magnetError as any)?.meta,
          message: magnetError instanceof Error ? magnetError.message : String(magnetError)
        });
        return NextResponse.json({ 
          error: "Failed to create magnet",
          details: magnetError instanceof Error ? magnetError.message : String(magnetError),
          code: (magnetError as any)?.code || 'UNKNOWN'
        }, { status: 500 });
      }
    }
    
    console.log("✅ Successfully completed all database operations");
    
    return NextResponse.json({ 
      message: "User magnet saved successfully",
      userMagnet,
      magnetId: magnet.id // Return the magnet ID for lead saving
    });
  } catch (err) {
    console.error("❌ API error:", err);
    console.error("❌ Error stack:", err instanceof Error ? err.stack : "No stack trace");
    console.error("❌ Error name:", err instanceof Error ? err.name : "Unknown error type");
    console.error("❌ Error code:", (err as any)?.code || "No code");
    console.error("❌ Error meta:", (err as any)?.meta || "No meta");
    
    return NextResponse.json({ 
      error: "Internal server error",
      details: err instanceof Error ? err.message : String(err),
      code: (err as any)?.code || 'UNKNOWN',
      timestamp: new Date().toISOString()
    }, { status: 500 });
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
    const templateId = searchParams.get("templateId");
    
    if (templateId) {
      // Get specific user magnet for a template
      const userMagnet = await prisma.userMagnet.findFirst({
        where: {
          userId: user.id,
          originalTemplateId: templateId
        }
      });
      
      // Also find the corresponding Magnet record
      let magnetId = null;
      if (userMagnet) {
        // Find the template to get its UUID
        const template = await prisma.template.findFirst({
          where: { 
            OR: [
              { id: templateId },
              { name: templateId }
            ]
          }
        });
        
        if (template) {
          // Find the Magnet record
          const magnet = await prisma.magnet.findFirst({
            where: { 
              userId: user.id, 
              templateId: template.id 
            }
          });
          
          if (magnet) {
            magnetId = magnet.id;
          }
        }
      }
      
      return NextResponse.json({ userMagnet, magnetId });
    } else {
      // Get all user magnets with their corresponding Magnet records for publish info
      const userMagnets = await prisma.userMagnet.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" }
      });
      
      // For each user magnet, find the corresponding Magnet record to get publish info
      const userMagnetsWithPublishInfo = await Promise.all(
        userMagnets.map(async (userMagnet) => {
          // Find the template to get its UUID
          const template = await prisma.template.findFirst({
            where: { 
              OR: [
                { id: userMagnet.originalTemplateId },
                { name: userMagnet.originalTemplateId }
              ]
            }
          });
          
          let magnetInfo = null;
          if (template) {
            // Find the Magnet record
            const magnet = await prisma.magnet.findFirst({
              where: { 
                userId: user.id, 
                templateId: template.id 
              }
            });
            
            if (magnet) {
              magnetInfo = {
                id: magnet.id,
                published: magnet.published,
                publishedAt: magnet.publishedAt,
                publishData: magnet.publishData
              };
            }
          }
          
          return {
            ...userMagnet,
            magnetInfo
          };
        })
      );
      
      console.log("Returning user magnets with publish info:", userMagnetsWithPublishInfo);
      return NextResponse.json({ userMagnets: userMagnetsWithPublishInfo });
    }
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 