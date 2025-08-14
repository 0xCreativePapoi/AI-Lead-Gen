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
      console.error("Template not found for ID:", originalTemplateId);
      
      // Let's see what templates exist in the database
      const allTemplates = await prisma.template.findMany({
        select: { id: true, name: true, content: true }
      });
      console.log("Available templates:", allTemplates.map(t => ({
        id: t.id,
        name: t.name,
        contentId: (t.content as any)?.id
      })));
      
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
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
      userMagnet = await prisma.userMagnet.update({
        where: { id: existingUserMagnet.id },
        data: {
          name,
          description,
          type,
          content: content as any,
        }
      });
      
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
        magnet = await prisma.magnet.update({
          where: { id: existingMagnet.id },
          data: { 
            name, 
            description, 
            config: content as any 
          }
        });
        console.log("Updated existing magnet:", magnet.id);
      } else {
        magnet = await prisma.magnet.create({
          data: { 
            userId: user.id, 
            templateId: template.id, // Use the actual template UUID
            name, 
            description, 
            config: content as any 
          }
        });
        console.log("Created new magnet:", magnet.id);
      }
    } else {
      // Create new customized magnet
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
      
      // Also create corresponding Magnet record for leads
      console.log("Creating new magnet with content:", content);
      console.log("Gating strategy in new magnet:", (content as any).gatingStrategy);
      
      magnet = await prisma.magnet.create({
        data: { 
          userId: user.id, 
          templateId: template.id, // Use the actual template UUID
          name, 
          description, 
          config: content as any 
        }
      });
      console.log("Created new magnet in else block:", magnet.id);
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