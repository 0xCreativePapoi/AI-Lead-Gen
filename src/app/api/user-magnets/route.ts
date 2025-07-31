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
    
    if (!name || !description || !type || !content || !originalTemplateId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    // Check if user already has a customized version of this template
    const existingUserMagnet = await prisma.userMagnet.findFirst({
      where: {
        userId: user.id,
        originalTemplateId: originalTemplateId
      }
    });
    
    let userMagnet;
    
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
    }
    
    return NextResponse.json({ 
      message: "User magnet saved successfully",
      userMagnet 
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
      
      return NextResponse.json({ userMagnet });
    } else {
      // Get all user magnets
      const userMagnets = await prisma.userMagnet.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" }
      });
      
      return NextResponse.json({ userMagnets });
    }
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 