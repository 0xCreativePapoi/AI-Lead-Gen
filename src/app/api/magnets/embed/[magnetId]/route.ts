import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ magnetId: string }> }
) {
  try {
    const { magnetId } = await params;
    console.log("Fetching embed magnet with ID:", magnetId);
    
    // Find the magnet by ID
    const magnet = await prisma.magnet.findFirst({
      where: {
        id: magnetId,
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
    
    if (!magnet) {
      console.log("Magnet not found for ID:", magnetId);
      return NextResponse.json({ error: "Magnet not found" }, { status: 404 });
    }
    
    console.log("Magnet found:", magnet.id);
    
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
        user: (magnet as any).user
      }
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      }
    });
    
  } catch (error) {
    console.error("Error fetching embed magnet:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
} 