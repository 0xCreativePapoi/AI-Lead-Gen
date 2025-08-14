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
    const { magnetId, publishingOption, customUrl } = body;
    
    if (!magnetId || !publishingOption) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    // Find the magnet
    const magnet = await prisma.magnet.findFirst({
      where: { 
        id: magnetId,
        userId: user.id 
      }
    });
    
    if (!magnet) {
      return NextResponse.json({ error: "Magnet not found" }, { status: 404 });
    }
    
    // Generate URLs and embed codes
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://yourdomain.com";
    const magnetSlug = customUrl || magnet.name?.toLowerCase().replace(/\s+/g, '-') || magnetId;
    
    const publishData = {
      magnetId,
      publishingOption,
      standaloneUrl: "",
      embedCode: "",
      isPublished: true
    };
    
    // Generate standalone URL
    if (publishingOption === "standalone" || publishingOption === "both") {
      publishData.standaloneUrl = `${baseUrl}/magnet/${magnetSlug}`;
    }
    
    // Generate embed code
    if (publishingOption === "embed" || publishingOption === "both") {
      publishData.embedCode = `<iframe src="${baseUrl}/embed/${magnetId}" width="100%" height="600" frameborder="0" style="border: none; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);"></iframe>`;
    }
    
    // Update magnet as published
    await prisma.magnet.update({
      where: { id: magnetId },
      data: { 
        isPublic: true,
        publishedAt: new Date(),
        publishData: publishData as any
      } as any
    });
    
    return NextResponse.json({
      success: true,
      publishData
    });
    
  } catch (error) {
    console.error("Error publishing magnet:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 