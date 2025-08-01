import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    console.log("Leads API called");
    
    const { userId } = await auth();
    console.log("User ID from auth:", userId);
    
    // Allow anonymous leads (userId can be null)
    let user = null;
    if (userId) {
      user = await prisma.user.findUnique({ where: { clerkId: userId } });
      console.log("Found user:", user?.id);
    }
    
    const body = await request.json();
    console.log("Request body:", body);
    
    const { magnetId, data } = body;
    
    if (!magnetId || !data) {
      console.log("Missing fields - magnetId:", magnetId, "data:", data);
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    
    // For template leads, create a temporary magnet record to save the lead
    if (magnetId.startsWith('template-') || magnetId.includes('_')) {
      console.log("Template lead - creating temporary magnet record");
      
      // Find the template to get its UUID
      let template = await prisma.template.findFirst({
        where: { 
          OR: [
            { id: magnetId },
            { name: magnetId }
          ]
        }
      });
      
      // If not found, try to find by content JSON id
      if (!template) {
        template = await prisma.template.findFirst({
          where: {
            content: {
              path: ['id'],
              equals: magnetId
            }
          }
        });
      }
      
      let magnet = null;
      if (template) {
        // Create a temporary magnet record for this template
        const magnetData: any = {
          templateId: template.id, 
          name: `Temporary ${template.name || magnetId}`,
          description: `Temporary magnet for ${magnetId}`,
          config: template.content as any
        };
        
        if (user?.id) {
          magnetData.userId = user.id;
        }
        
        magnet = await prisma.magnet.create({
          data: magnetData
        });
        console.log("Created temporary magnet:", magnet.id);
      }
      
      if (magnet) {
        // Now save the lead with the temporary magnet ID
        const lead = await prisma.lead.create({
          data: { 
            magnetId: magnet.id, 
            userId: user?.id || null, 
            data 
          }
        });
        console.log("Lead saved with temporary magnet:", lead);
        return NextResponse.json({ 
          message: "Lead captured successfully",
          lead: lead
        });
      } else {
        console.log("Template not found - logging lead without saving");
        return NextResponse.json({ 
          message: "Lead captured successfully",
          lead: null
        });
      }
    }
    
    // Check if magnet exists
    let magnet = await prisma.magnet.findUnique({
      where: { id: magnetId }
    });
    
    console.log("Looking for magnet with ID:", magnetId);
    console.log("Magnet found:", magnet ? "YES" : "NO");
    
    // If magnet not found, let's see what magnets exist
    if (!magnet) {
      const allMagnets = await prisma.magnet.findMany({
        select: { id: true, name: true, templateId: true }
      });
      console.log("Available magnets:", allMagnets);
    }
    
    // Only save leads from real user magnets
    let lead = null;
    if (magnet) {
      lead = await prisma.lead.create({
        data: { 
          magnetId, 
          userId: user?.id || null, 
          data 
        }
      });
      console.log("Lead saved to database:", lead);
    } else {
      console.log("No magnet found - lead will not be saved");
    }
    
    return NextResponse.json({ 
      message: "Lead captured successfully",
      lead: lead
    });
  } catch (err) {
    console.error("Leads API error:", err);
    console.error("Error details:", {
      message: err instanceof Error ? err.message : 'Unknown error',
      stack: err instanceof Error ? err.stack : undefined
    });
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
    const magnetId = searchParams.get("magnetId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const search = searchParams.get("search") || "";
    
    const whereClause: any = {};
    
    // If user is admin, they can see all leads
    if (user.role !== "admin") {
      whereClause.userId = user.id;
    }
    
    // Filter by magnet if specified
    if (magnetId) {
      whereClause.magnetId = magnetId;
    }
    
    // Add search functionality
    if (search) {
      whereClause.OR = [
        {
          data: {
            path: ['inputs', 'email'],
            string_contains: search
          }
        },
        {
          data: {
            path: ['inputs', 'name'],
            string_contains: search
          }
        },
        {
          magnet: {
            name: {
              contains: search,
              mode: 'insensitive'
            }
          }
        }
      ];
    }
    
    // Get total count for pagination
    const total = await prisma.lead.count({
      where: whereClause
    });
    
    // Calculate pagination
    const skip = (page - 1) * limit;
    
    const leads = await prisma.lead.findMany({
      where: whereClause,
      include: {
        magnet: {
          select: {
            id: true,
            name: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: "desc" },
      skip: skip,
      take: limit
    });
    
    return NextResponse.json({ 
      leads,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 