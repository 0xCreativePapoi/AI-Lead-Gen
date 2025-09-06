import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { canCreateMagnet, getPlanMagnetLimit } from "@/lib/subscription";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    console.log("🔍 User-magnets GET API called");
    
    // Check environment variables first
    console.log("🔍 Environment check:");
    console.log("- DATABASE_URL:", process.env.DATABASE_URL ? "Set" : "NOT SET");
    console.log("- NODE_ENV:", process.env.NODE_ENV);
    console.log("- CLERK_SECRET_KEY:", process.env.CLERK_SECRET_KEY ? "Set" : "NOT SET");
    
    if (!process.env.DATABASE_URL) {
      console.error("❌ DATABASE_URL environment variable is not set");
      return NextResponse.json({ 
        error: "Database configuration missing",
        details: "DATABASE_URL environment variable is not set",
        suggestion: "Please check your environment configuration"
      }, { status: 500 });
    }
    
    // Test database connection first
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log("✅ Database connection successful");
    } catch (dbError) {
      console.error("❌ Database connection failed:", dbError);
      return NextResponse.json({ 
        error: "Database connection failed. Please check your database configuration.",
        details: dbError instanceof Error ? dbError.message : String(dbError)
      }, { status: 500 });
    }
    
    const { userId } = await auth();
    
    if (!userId) {
      console.log("❌ No user ID from auth");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    console.log("🔍 User ID from auth:", userId);
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      console.log("❌ User not found in database");
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    console.log("✅ User found:", { id: user.id, email: user.email });
    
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
      
      // Also find the corresponding Magnet record
      let magnetId = null;
      if (userMagnet) {
        // Find the template to get its UUID
        const template = await prisma.template.findFirst({
          where: { 
            OR: [
              { id: templateId },
              { name: templateId }
            ]
          }
        });
        
        if (template) {
          // Find the Magnet record
          const magnet = await prisma.magnet.findFirst({
            where: { 
              userId: user.id, 
              templateId: template.id 
            }
          });
          
          if (magnet) {
            magnetId = magnet.id;
          }
        }
      }
      
      return NextResponse.json({ userMagnet, magnetId });
    } else {
            // Get all user magnets with their corresponding Magnet records for publish info
      const userMagnets = await prisma.userMagnet.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" }
      });
      
      console.log("Found user magnets:", userMagnets);
      
      // If no user magnets found, return empty array
      if (userMagnets.length === 0) {
        console.log("No user magnets found, returning empty array");
        return NextResponse.json({ userMagnets: [] });
      }
      
      // For each user magnet, find the corresponding Magnet record to get publish info
      const userMagnetsWithPublishInfo = await Promise.all(
        userMagnets.map(async (userMagnet) => {
          // Find the template to get its UUID
          const template = await prisma.template.findFirst({
            where: { 
              OR: [
                { id: userMagnet.originalTemplateId },
                { name: userMagnet.originalTemplateId }
              ]
            }
          });
          
          let magnetInfo = null;
          if (template) {
            // Find the Magnet record
            const magnet = await prisma.magnet.findFirst({
              where: { 
                userId: user.id, 
                templateId: template.id 
              }
            });
            
            if (magnet) {
              magnetInfo = {
                id: magnet.id,
                published: magnet.published,
                publishedAt: magnet.publishedAt,
                publishData: magnet.publishData
              };
            }
          }
          
          return {
            ...userMagnet,
            magnetInfo
          };
        })
      );
      
      console.log("Returning user magnets with publish info:", userMagnetsWithPublishInfo);
      return NextResponse.json({ userMagnets: userMagnetsWithPublishInfo });
    }
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    console.log("🔍 User-magnets POST API called");
    
    // Check environment variables first
    console.log("🔍 Environment check:");
    console.log("- DATABASE_URL:", process.env.DATABASE_URL ? "Set" : "NOT SET");
    console.log("- NODE_ENV:", process.env.NODE_ENV);
    console.log("- CLERK_SECRET_KEY:", process.env.CLERK_SECRET_KEY ? "Set" : "NOT SET");
    
    if (!process.env.DATABASE_URL) {
      console.error("❌ DATABASE_URL environment variable is not set");
      return NextResponse.json({ 
        error: "Database configuration missing",
        details: "DATABASE_URL environment variable is not set",
        suggestion: "Please check your environment configuration"
      }, { status: 500 });
    }
    
    // Test database connection first
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log("✅ Database connection successful");
    } catch (dbError) {
      console.error("❌ Database connection failed:", dbError);
      return NextResponse.json({ 
        error: "Database connection failed. Please check your database configuration.",
        details: dbError instanceof Error ? dbError.message : String(dbError)
      }, { status: 500 });
    }
    
    const { userId } = await auth();
    
    if (!userId) {
      console.log("❌ No user ID from auth");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    console.log("🔍 User ID from auth:", userId);
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      console.log("❌ User not found in database");
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    console.log("✅ User found:", { id: user.id, email: user.email });
    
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
    
    // Subscription check completed
    
    if (!canCreateMagnet(subscription, currentMagnetCount)) {
      const planLimit = getPlanMagnetLimit(subscription?.planType as any || 'FREE');
      const errorResponse = { 
        error: "Plan limit reached", 
        message: `You've reached your limit of ${planLimit} magnets on the ${subscription?.planType || 'FREE'} plan. Please upgrade to create more magnets.`,
        currentCount: currentMagnetCount,
        planLimit: planLimit,
        requiresUpgrade: true
      };
      
      return NextResponse.json(errorResponse, { status: 403 });
    }
    
    const body = await request.json();
    const { name, description, type, content, originalTemplateId } = body;
    
    // Processing request data
    
    if (!name || !description || !type || !content) {
      console.log("❌ Missing required fields:", { name: !!name, description: !!description, type: !!type, content: !!content });
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    let template;
    
          // Handle user-created magnets from scratch
      if (!originalTemplateId || originalTemplateId === "user-created") {
        try {
          // Create a new template for this user-created magnet
          template = await prisma.template.create({
            data: {
              userId: user.id,
              name: name,
              type: type,
              description: description,
              content: content,
              isPublic: false // Keep it private to the user
            }
          });
        } catch (templateCreateError) {
          console.error("Error creating template:", templateCreateError);
          return NextResponse.json({ 
            error: "Failed to create template for user magnet",
            details: templateCreateError instanceof Error ? templateCreateError.message : String(templateCreateError)
          }, { status: 500 });
        }
      } else {
      // Handle existing template customization
      template = await prisma.template.findFirst({
        where: { 
          OR: [
            { id: originalTemplateId },
            { name: originalTemplateId }
          ]
        }
      });
      
      if (!template) {
        return NextResponse.json({ 
          error: "Template not found", 
          details: `No template found with ID: ${originalTemplateId}`
        }, { status: 404 });
      }
    }
    
    // Check if UserMagnet already exists for this template
    let userMagnet;
    try {
      const existingUserMagnet = await prisma.userMagnet.findFirst({
        where: {
          originalTemplateId: template.id,
          userId: user.id
        }
      });
      
      if (existingUserMagnet) {
        console.log("✅ Found existing UserMagnet, updating:", existingUserMagnet.id);
        userMagnet = await prisma.userMagnet.update({
          where: { id: existingUserMagnet.id },
          data: {
            name,
            description,
            type,
            content: content as any,
            updatedAt: new Date()
          }
        });
      } else {
        console.log("✅ Creating new UserMagnet");
        userMagnet = await prisma.userMagnet.create({
          data: {
            name,
            description,
            type,
            content: content as any,
            originalTemplateId: template.id,
            userId: user.id
          }
        });
      }
      console.log("✅ UserMagnet saved:", userMagnet.id);
    } catch (userMagnetError) {
      console.error("❌ Error saving UserMagnet:", userMagnetError);
      return NextResponse.json({ 
        error: "Failed to save UserMagnet",
        details: userMagnetError instanceof Error ? userMagnetError.message : String(userMagnetError)
      }, { status: 500 });
    }
    
    // Create or update corresponding Magnet record for leads
    let magnet;
    try {
      const existingMagnet = await prisma.magnet.findFirst({
        where: {
          templateId: template.id,
          userId: user.id
        }
      });
      
      if (existingMagnet) {
        console.log("✅ Found existing Magnet, updating:", existingMagnet.id);
        magnet = await prisma.magnet.update({
          where: { id: existingMagnet.id },
          data: {
            name,
            description,
            config: content as any
          }
        });
      } else {
        console.log("✅ Creating new Magnet");
        magnet = await prisma.magnet.create({
          data: { 
            userId: user.id, 
            templateId: template.id,
            name, 
            description, 
            config: content as any 
          }
        });
      }
      console.log("✅ Magnet saved:", magnet.id);
    } catch (magnetError) {
      console.error("❌ Error saving magnet:", magnetError);
      // Don't fail the entire request if magnet save fails
      console.warn("⚠️ Magnet save failed, but UserMagnet was saved successfully");
    }
    
    return NextResponse.json({ 
      message: "User magnet created successfully",
      userMagnet: {
        id: userMagnet.id,
        name: userMagnet.name,
        description: userMagnet.description,
        type: userMagnet.type,
        content: userMagnet.content,
        createdAt: userMagnet.createdAt
      },
      magnetId: magnet?.id || null
    });
    
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ 
      error: "Internal server error",
      details: err instanceof Error ? err.message : String(err)
    }, { status: 500 });
  }
}



 