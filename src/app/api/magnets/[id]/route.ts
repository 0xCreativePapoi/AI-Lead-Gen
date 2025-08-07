import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const magnet = await prisma.magnet.findFirst({
      where: { 
        id: id,
        isPublic: true
      } as any,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      } as any
    });
    
    if (!magnet) {
      return NextResponse.json({ error: "Magnet not found" }, { status: 404 });
    }
    
    return NextResponse.json({
      magnet: {
        id: magnet.id,
        name: magnet.name,
        description: magnet.description,
        type: (magnet as any).type,
        content: (magnet as any).content,
        isPublic: (magnet as any).isPublic,
        publishedAt: (magnet as any).publishedAt,
        publishData: (magnet as any).publishData,
        user: (magnet as any).user
      }
    });
    
  } catch (error) {
    console.error("Error fetching magnet:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 