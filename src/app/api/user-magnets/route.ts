import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    console.log("🔍 User-magnets POST API called");
    
    // Test database connection first
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log("✅ Database connection successful");
    } catch (dbError) {
      console.error("❌ Database connection failed:", dbError);
      return NextResponse.json({ 
        error: "Database connection failed. Please check your database configuration.",
        details: dbError instanceof Error ? dbError.message : String(dbError)
      }, { status: 500 });
    }
    
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    console.log("🔍 User ID from auth:", userId);
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    const body = await request.json();
    const { name, description, type, content, originalTemplateId } = body;
    
    console.log("User-magnets API called with originalTemplateId:", originalTemplateId);
    
    if (!name || !description || !type || !content || !originalTemplateId) {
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
    
    console.log("Found template:", template.id, "for originalTemplateId:", originalTemplateId);
    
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
        throw new Error(`Failed to update UserMagnet: ${userMagnetError instanceof Error ? userMagnetError.message : String(userMagnetError)}`);
      }
      
      // Also update/create corresponding Magnet record for leads
      const existingMagnet = await prisma.magnet.findFirst({
        where: { 
          userId: user.id, 
          templateId: template.id // Use the actual template UUID
        }
      });
      
      console.log("Saving magnet with content:", content);
      console.log("Gating strategy in content:", (content as any).gatingStrategy);
      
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
          throw new Error(`Failed to update magnet: ${magnetError instanceof Error ? magnetError.message : String(magnetError)}`);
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
          throw new Error(`Failed to create magnet: ${magnetError instanceof Error ? magnetError.message : String(magnetError)}`);
        }
      }
    } else {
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
        throw new Error(`Failed to create UserMagnet: ${userMagnetError instanceof Error ? userMagnetError.message : String(userMagnetError)}`);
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
        throw new Error(`Failed to create magnet: ${magnetError instanceof Error ? magnetError.message : String(magnetError)}`);
      }
    }
    
    return NextResponse.json({ 
      message: "User magnet saved successfully",
      userMagnet,
      magnetId: magnet.id // Return the magnet ID for lead saving
    });
  } catch (err) {
    console.error("API error:", err);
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