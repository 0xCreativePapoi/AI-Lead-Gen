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
    
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    
    const body = await request.json();
    const { name, description, type, content, isPublic } = body;
    
    if (!name || !description || !type || !content) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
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
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const isPublic = searchParams.get("public") === "true";
    const limit = searchParams.get("limit");
    
    // If requesting public templates, allow unauthenticated access
    if (isPublic) {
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
      
      return NextResponse.json({ templates });
    }
    
    // For authenticated requests, require user authentication
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    const templates = await prisma.template.findMany({
      where: {
        OR: [
          { isPublic: true },
          { userId: user.id }
        ]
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
    
    return NextResponse.json({ templates });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 