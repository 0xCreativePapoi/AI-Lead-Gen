import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    const magnetId = params.id;
    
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
    
    // Unpublish the magnet
    await prisma.magnet.update({
      where: { id: magnetId },
      data: {
        published: false,
        publishedAt: null,
        publishData: {}
      }
    });
    
    return NextResponse.json({ 
      message: "Magnet unpublished successfully" 
    });
  } catch (error) {
    console.error("Error unpublishing magnet:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 