import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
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

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    const magnetId = id;
    
    // Find the magnet and verify ownership
    const magnet = await prisma.magnet.findUnique({
      where: { id: magnetId },
      include: { user: true }
    });
    
    if (!magnet) {
      return NextResponse.json({ error: "Magnet not found" }, { status: 404 });
    }
    
    // Check if user owns this magnet or is admin
    if (magnet.userId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    
    // Delete associated leads first
    await prisma.lead.deleteMany({
      where: { magnetId: magnetId }
    });
    
    // Delete the magnet
    await prisma.magnet.delete({
      where: { id: magnetId }
    });
    
    // Also delete the user magnet record if it exists
    await prisma.userMagnet.deleteMany({
      where: {
        userId: user.id,
        originalTemplateId: magnet.templateId
      }
    });
    
    return NextResponse.json({ 
      message: "Magnet deleted successfully" 
    });
  } catch (error) {
    console.error("Error deleting magnet:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 