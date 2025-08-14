import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    console.log("Fetching standalone magnet with slug:", slug);
    
    // First, try to find by exact slug match (for backward compatibility)
    let magnet = await prisma.magnet.findFirst({
      where: {
        name: { equals: slug, mode: 'insensitive' },
        published: true
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    // If not found, try parsing the slug for user ID
    if (!magnet) {
      const slugParts = slug.split('-');
      if (slugParts.length > 1) {
        const userIDPart = slugParts[slugParts.length - 1];
        const baseName = slugParts.slice(0, -1).join('-');
        
        console.log("Trying parsed slug - Base name:", baseName, "User ID part:", userIDPart);
        
        magnet = await prisma.magnet.findFirst({
          where: {
            AND: [
              {
                OR: [
                  { name: { equals: baseName, mode: 'insensitive' } },
                  { name: { contains: baseName.replace(/-/g, ' '), mode: 'insensitive' } }
                ]
              },
              {
                user: {
                  id: { startsWith: userIDPart }
                }
              },
              { published: true }
            ]
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        });
      }
    }
    
    console.log("Database query result:", magnet ? "Found" : "Not found");
    
    if (!magnet) {
      console.log("Magnet not found for slug:", slug);
      console.log("Available magnets in database:");
      const allMagnets = await prisma.magnet.findMany({
        include: {
          user: {
            select: { id: true }
          }
        }
      });
      console.log("All magnets:", allMagnets.map(m => ({
        id: m.id,
        name: m.name,
        published: m.published,
        userId: m.userId,
        userID: (m as any).user?.id
      })));
      return NextResponse.json({ error: "Magnet not found" }, { status: 404 });
    }
    
    console.log("Magnet found:", magnet.id, "Name:", magnet.name, "Published:", magnet.published);
    console.log("Magnet config:", magnet.config);
    
    // Extract gating strategy and lead forms from config
    const config = magnet.config as any;
    const gatingStrategy = config.gatingStrategy || null;
    const leadForms = config.leadForms || [];
    
    console.log("Extracted gating strategy:", gatingStrategy);
    console.log("Extracted lead forms:", leadForms);
    
    return NextResponse.json({
      success: true,
      magnet: {
        id: magnet.id,
        name: magnet.name,
        description: magnet.description,
        content: {
          ...config,
          gatingStrategy: gatingStrategy,
          leadForms: leadForms
        },
        published: magnet.published,
        createdAt: magnet.createdAt,
        userId: magnet.userId, // Include the userId
        user: (magnet as any).user
      }
    });
    
  } catch (error) {
    console.error("Error fetching standalone magnet:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
} 