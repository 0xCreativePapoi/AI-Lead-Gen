import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    console.log("Publish magnet API called");
    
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
    
    console.log("Request body:", { magnetId, publishingOption, customUrl });
    
    if (!magnetId || !publishingOption) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    // Find the magnet - it could be in either the Magnet table or UserMagnet table
    let magnet = await prisma.magnet.findFirst({
      where: { 
        id: magnetId,
        userId: user.id 
      }
    });
    
    // If not found in Magnet table, check UserMagnet table
    if (!magnet) {
      const userMagnet = await prisma.userMagnet.findFirst({
        where: { 
          id: magnetId,
          userId: user.id 
        }
      });
      
      if (!userMagnet) {
        return NextResponse.json({ error: "Magnet not found" }, { status: 404 });
      }
      
      // Create the magnet in the Magnet table from UserMagnet data
      const template = await prisma.template.findFirst({
        where: { id: userMagnet.originalTemplateId }
      });
      
      if (!template) {
        return NextResponse.json({ error: "Original template not found" }, { status: 404 });
      }
      
      magnet = await prisma.magnet.create({
        data: {
          userId: user.id,
          templateId: template.id,
          name: userMagnet.name,
          description: userMagnet.description,
          config: userMagnet.content as any,
          published: false
        }
      });
      
      console.log("Created magnet from UserMagnet:", magnet.id);
    }
    
    console.log("Magnet found:", magnet.id);
    
    // Get the actual base URL from the request
    const headersList = await headers();
    const host = headersList.get("host");
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `${protocol}://${host}`;
    
    console.log("Base URL:", baseUrl);
    console.log("🔍 Magnet details:", {
      id: magnet.id,
      name: magnet.name,
      description: magnet.description,
      type: (magnet.config as any)?.type,
      hasMultiStepFormConfig: !!(magnet.config as any)?.multiStepFormConfig
    });
    console.log("🔍 Magnet config keys:", Object.keys(magnet.config as any || {}));
    
    // Create a safe slug from the magnet name
    const safeName = magnet.name?.toLowerCase()
      .replace(/\//g, '-') // Replace forward slashes with hyphens FIRST
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters (but keep hyphens)
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
    
    const magnetSlug = customUrl || (safeName ? `${safeName}-${user.id.slice(0, 8)}` : magnetId);
    
    console.log("🔍 Generated slug:", magnetSlug);
    console.log("🔍 Slug details:", {
      customUrl,
      magnetName: magnet.name,
      safeName,
      userIdSlice: user.id.slice(0, 8),
      magnetId,
      finalSlug: magnetSlug
    });
    
    const publishData = {
      magnetId,
      publishingOption,
      standaloneUrl: "",
      embedCode: "",
      isPublished: true
    };
    
    // Generate standalone URL with unique user ID
    if (publishingOption === "standalone" || publishingOption === "both") {
      publishData.standaloneUrl = `${baseUrl}/p/${magnetSlug}`;
      console.log("🔍 Generated standalone URL:", publishData.standaloneUrl);
    }
    
    // Generate embed code with web component instead of iframe
    if (publishingOption === "embed" || publishingOption === "both") {
      publishData.embedCode = `<magnet-widget magnet-id="${magnetId}" user-id="${user.id}" base-url="${baseUrl}"></magnet-widget>
<script src="${baseUrl}/api/magnets/widget.js"></script>`;
    }
    
    console.log("Publish data:", publishData);
    
    // Update magnet as published
    const updatedMagnet = await prisma.magnet.update({
      where: { id: magnetId },
      data: { 
        published: true,
        publishedAt: new Date(),
        publishData: publishData
      }
    });
    
    console.log("Magnet updated successfully:", {
      id: updatedMagnet.id,
      name: updatedMagnet.name,
      published: updatedMagnet.published
    });
    
    return NextResponse.json({
      success: true,
      publishData
    });
    
  } catch (error) {
    console.error("Error publishing magnet:", error);
    
    // More detailed error logging
    if (error instanceof Error) {
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
    }
    
    // Log additional context
    console.error("Request context:", {
      userId: await auth().then(auth => auth.userId).catch(() => 'unknown'),
      body: await request.json().catch(() => 'failed to parse body')
    });
    
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
} 