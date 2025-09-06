import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import prisma from "@/lib/prisma";
import { canCreateMagnet, getPlanMagnetLimit } from "@/lib/subscription";

export async function POST(request: Request) {
  try {
    console.log("Publish magnet API called");
    console.log("Environment:", process.env.NODE_ENV);
    console.log("Database URL exists:", !!process.env.DATABASE_URL);
    
    const { userId } = await auth();
    console.log("Auth result:", { userId: !!userId });
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    // Test database connection
    try {
      await prisma.$connect();
      console.log("Database connected successfully");
    } catch (dbError) {
      console.error("Database connection failed:", dbError);
      return NextResponse.json({ error: "Database connection failed" }, { status: 500 });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    console.log("User lookup result:", { found: !!user, userId: user?.id });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    // Check subscription limits before allowing magnet creation
    const userSubscription = await prisma.subscription.findFirst({
      where: { userId: user.id }
    });
    
    // Count current published magnets
    const currentMagnetCount = await prisma.magnet.count({
      where: { 
        userId: user.id,
        published: true
      }
    });
    
    // Convert Prisma subscription to our Subscription type
    const subscription = userSubscription ? {
      id: userSubscription.id,
      userId: userSubscription.userId,
      stripeSubscriptionId: userSubscription.stripeSubscriptionId || undefined,
      stripeCustomerId: userSubscription.stripeCustomerId || undefined,
      planType: userSubscription.planType as any,
      status: userSubscription.status as any,
      currentPeriodStart: userSubscription.currentPeriodStart || undefined,
      currentPeriodEnd: userSubscription.currentPeriodEnd || undefined,
      canceledAt: userSubscription.canceledAt || undefined,
      createdAt: userSubscription.createdAt,
      updatedAt: userSubscription.updatedAt
    } : null;
    
    console.log("Subscription check:", { 
      hasSubscription: !!subscription, 
      planType: subscription?.planType,
      currentMagnetCount,
      canCreate: canCreateMagnet(subscription, currentMagnetCount)
    });
    
    if (!canCreateMagnet(subscription, currentMagnetCount)) {
      const planLimit = getPlanMagnetLimit(subscription?.planType as any || 'FREE');
      return NextResponse.json({ 
        error: "Plan limit reached", 
        message: `You've reached your limit of ${planLimit} magnets on the ${subscription?.planType || 'FREE'} plan. Please upgrade to create more magnets.`,
        currentCount: currentMagnetCount,
        planLimit: planLimit,
        requiresUpgrade: true
      }, { status: 403 });
    }
    
    const body = await request.json();
    const { magnetId, publishingOption, customUrl } = body;
    
    console.log("Request body:", { magnetId, publishingOption, customUrl });
    
    if (!magnetId || !publishingOption) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    // Find the magnet - it could be in either the Magnet table or UserMagnet table
    console.log("Looking for magnet in Magnet table...");
    let magnet = await prisma.magnet.findFirst({
      where: { 
        id: magnetId,
        userId: user.id 
      }
    });
    
    if (magnet) {
      console.log("Magnet found in Magnet table:", magnet.id);
    } else {
      console.log("Magnet not found in Magnet table, checking UserMagnet table...");
      
      // If not found in Magnet table, check UserMagnet table
      const userMagnet = await prisma.userMagnet.findFirst({
        where: { 
          id: magnetId,
          userId: user.id 
        }
      });
      
      if (!userMagnet) {
        console.log("Magnet not found in UserMagnet table either");
        return NextResponse.json({ error: "Magnet not found" }, { status: 404 });
      }
      
      console.log("UserMagnet found:", userMagnet.id);
      
      // Create the magnet in the Magnet table from UserMagnet data
      console.log("Looking for template:", userMagnet.originalTemplateId);
      const template = await prisma.template.findFirst({
        where: { id: userMagnet.originalTemplateId }
      });
      
      if (!template) {
        console.log("Template not found:", userMagnet.originalTemplateId);
        return NextResponse.json({ error: "Original template not found" }, { status: 404 });
      }
      
      console.log("Template found, creating magnet...");
      try {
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
      } catch (createError) {
        console.error("Error creating magnet:", createError);
        return NextResponse.json({ error: "Failed to create magnet" }, { status: 500 });
      }
    }
    
    console.log("Magnet found:", magnet.id);
    
    // Get the actual base URL from the request
    const headersList = await headers();
    const host = headersList.get("host");
    
    // Determine protocol - use HTTP for localhost, HTTPS only for real domains
    let protocol = "http";
    if (process.env.NODE_ENV === "production" && host && !host.includes("localhost")) {
      protocol = "https";
    }
    
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || `${protocol}://${host}`;
    
    console.log("Base URL:", baseUrl);
    console.log("Protocol:", protocol);
    console.log("Host:", host);
    console.log("NODE_ENV:", process.env.NODE_ENV);
    
    // Create a safe slug from the magnet name
    const safeName = magnet.name?.toLowerCase()
      .replace(/\//g, '-') // Replace forward slashes with hyphens FIRST
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters (but keep hyphens)
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
    
    const magnetSlug = customUrl || (safeName ? `${safeName}-${user.id.slice(0, 8)}` : magnetId);
    
    console.log("Generated slug:", magnetSlug);
    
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
      console.log("Generated standalone URL:", publishData.standaloneUrl);
    }
    
    // Generate embed code with web component instead of iframe
    if (publishingOption === "embed" || publishingOption === "both") {
      publishData.embedCode = `<magnet-widget magnet-id="${magnetId}" user-id="${user.id}" base-url="${baseUrl}"></magnet-widget>
<script src="${baseUrl}/api/magnets/widget.js"></script>`;
    }
    
    console.log("Publish data:", publishData);
    
    // Update magnet as published and sync config with latest UserMagnet content
    console.log("Updating magnet as published...");
    try {
      // First, get the latest UserMagnet content to sync with the published magnet
      // UserMagnets are linked to Magnets through templateId and userId
      const latestUserMagnet = await prisma.userMagnet.findFirst({
        where: { 
          originalTemplateId: magnet.templateId,
          userId: user.id 
        },
        orderBy: { updatedAt: 'desc' }
      });
      
      const updateData: any = { 
        published: true,
        publishedAt: new Date(),
        publishData: publishData
      };
      
      // If we found a corresponding UserMagnet, sync the config
      if (latestUserMagnet) {
        console.log("Syncing magnet config with latest UserMagnet content");
        console.log("UserMagnet found:", {
          id: latestUserMagnet.id,
          name: latestUserMagnet.name,
          updatedAt: latestUserMagnet.updatedAt
        });
        updateData.config = latestUserMagnet.content;
        updateData.name = latestUserMagnet.name;
        updateData.description = latestUserMagnet.description;
      } else {
        console.log("No corresponding UserMagnet found, keeping existing config");
      }
      
      const updatedMagnet = await prisma.magnet.update({
        where: { id: magnet.id },
        data: updateData
      });
      
      console.log("Magnet updated successfully:", {
        id: updatedMagnet.id,
        name: updatedMagnet.name,
        published: updatedMagnet.published,
        configSynced: !!latestUserMagnet
      });
    } catch (updateError) {
      console.error("Error updating magnet:", updateError);
      return NextResponse.json({ error: "Failed to update magnet" }, { status: 500 });
    }
    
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
    
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
}