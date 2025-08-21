import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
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
    const headersList = await headers();
    const host = headersList.get("host");
    
    // Determine protocol - use HTTP for localhost, HTTPS only for real domains
    let protocol = "http";
    if (process.env.NODE_ENV === "production" && host && !host.includes("localhost")) {
      protocol = "https";
    }
    
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `${protocol}://${host}`;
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
      publishData.embedCode = `<magnet-widget magnet-id="${magnetId}" user-id="${user.id}" base-url="${baseUrl}"></magnet-widget>
<script src="${baseUrl}/api/magnets/widget.js"></script>`;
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