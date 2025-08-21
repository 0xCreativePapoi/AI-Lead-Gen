import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    console.log("Leads API called");
    
    const { userId: clerkUserId } = await auth();
    console.log("User ID from auth:", clerkUserId);
    
    const body = await request.json();
    console.log("Request body:", body);
    
    const { magnetId, data, userId: requestUserId, isUpdate } = body;
    console.log("Request userId:", requestUserId);
    console.log("Magnet ID received:", magnetId);
    console.log("Data received:", data);
    console.log("Is update:", isUpdate);
    console.log("Data structure check:");
    console.log("- Has contactInfo:", !!data.contactInfo);
    console.log("- Has questionAnswers:", !!data.questionAnswers);
    console.log("- Has rawInputs:", !!data.rawInputs);
    console.log("- Has inputs:", !!data.inputs);
    console.log("- Has multiStepResponses:", !!data.multiStepResponses);
    console.log("- Has totalSteps:", !!data.totalSteps);
    console.log("- Has completedSteps:", !!data.completedSteps);
    console.log("- Form type:", data.formType);
    console.log("- Magnet type:", data.magnetType);
    
    // Prioritize requestUserId over clerkUserId if present
    let finalUserId = requestUserId || clerkUserId;
    console.log("Final user ID to use:", finalUserId);
    
    // Allow anonymous leads (finalUserId can be null)
    let user = null;
    if (finalUserId) {
      // Try to find user by database ID first (for web component), then by clerkId
      user = await prisma.user.findFirst({
        where: {
          OR: [
            { id: finalUserId },
            { clerkId: finalUserId }
          ]
        }
      });
      console.log("Found user:", user?.id);
    }
    
    if (!magnetId || !data) {
      console.log("Missing fields - magnetId:", magnetId, "data:", data);
      console.log("MagnetId type:", typeof magnetId);
      console.log("Data type:", typeof data);
      return NextResponse.json({ error: "Missing required fields" }, { 
        status: 400,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    // For template leads only, create a temporary magnet record to save the lead
    if (magnetId.startsWith('template-') || magnetId === 'unknown_magnet') {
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
        
        try {
          magnet = await prisma.magnet.create({
            data: magnetData
          });
          console.log("Created temporary magnet:", magnet.id);
        } catch (createError) {
          console.error("Error creating temporary magnet:", createError);
          // If we can't create a magnet, we'll still try to save the lead data
        }
      }
      
      if (magnet) {
        // Now save the lead with the temporary magnet ID
        try {
          const lead = await prisma.lead.create({
            data: { 
              magnetId: magnet.id, 
              userId: finalUserId || null, // Use the finalUserId from request or auth
              data 
            }
          });
          console.log("Lead saved with temporary magnet:", lead);
          return NextResponse.json({ 
            message: "Lead captured successfully",
            lead: lead
          }, {
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type',
            }
          });
        } catch (leadError) {
          console.error("Error saving lead with temporary magnet:", leadError);
          return NextResponse.json({ 
            error: "Failed to save lead",
            details: leadError instanceof Error ? leadError.message : 'Unknown error'
          }, { 
            status: 500,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type',
            }
          });
        }
      } else {
        console.log("Template not found or couldn't create temporary magnet - logging lead without saving");
        
        // For template magnets without templates, we can still return success
        // The lead data was received and processed, even if not saved to database
        return NextResponse.json({ 
          message: "Lead captured successfully (no database record)",
          lead: null,
          note: "Lead data was received but not saved to database",
          magnetId: magnetId
        }, {
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          }
        });
      }
    }
    
    // Check if magnet exists
    console.log("Looking for magnet with ID:", magnetId);
    console.log("Magnet ID type:", typeof magnetId);
    console.log("Magnet ID value:", magnetId);
    console.log("Is this a standalone magnet?", !magnetId.startsWith('template-') && magnetId !== 'unknown_magnet');
    
    let magnet = null;
    try {
      magnet = await prisma.magnet.findUnique({
        where: { id: magnetId }
      });
      console.log("Magnet found:", magnet ? "YES" : "NO");
      if (magnet) {
        console.log("Magnet details:", {
          id: magnet.id,
          name: magnet.name,
          published: magnet.published,
          userId: magnet.userId
        });
      }
    } catch (dbError) {
      console.error("Database error when looking for magnet:", dbError);
      return NextResponse.json({ error: "Database connection error" }, { 
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    // If magnet not found, let's see what magnets exist
    if (!magnet) {
      try {
        const allMagnets = await prisma.magnet.findMany({
          select: { id: true, name: true, templateId: true }
        });
        console.log("Available magnets:", allMagnets);
        console.log("Available magnet IDs:", allMagnets.map(m => m.id));
        
        // For multi-step forms or other standalone magnets, create a temporary magnet record
        if (data.magnetType === "multistep-form" || data.formType === "multistep-form") {
          console.log("🎯 MULTI-STEP FORM DETECTED - Creating temporary magnet");
          console.log("Data received:", JSON.stringify(data, null, 2));
          
          try {
            // First, find or create a template for this magnet type
            let template = await prisma.template.findFirst({
              where: { type: data.magnetType || 'multistep-form' }
            });
            
            if (!template) {
              // Create a temporary template
              template = await prisma.template.create({
                data: {
                  name: `Temporary ${data.magnetType || 'Multi-Step Form'} Template`,
                  type: data.magnetType || 'multistep-form',
                  description: `Temporary template for ${data.magnetType || 'standalone'} form`,
                  content: {
                    type: data.magnetType || 'multistep-form',
                    title: data.magnetTitle || 'Untitled',
                    multiStepFormConfig: data.multiStepResponses ? {
                      steps: [],
                      showProgressBar: true,
                      allowBackNavigation: true,
                      showStepNumbers: true,
                      navigationStyle: "buttons"
                    } : undefined
                  },
                  userId: finalUserId || null
                }
              });
            }
            
            const tempMagnet = await prisma.magnet.create({
              data: {
                name: data.magnetTitle || `Temporary ${data.magnetType || 'Magnet'}`,
                description: `Temporary magnet for ${data.magnetType || 'standalone'} form`,
                config: {
                  type: data.magnetType || 'unknown',
                  title: data.magnetTitle || 'Untitled',
                  multiStepFormConfig: data.multiStepResponses ? {
                    steps: [],
                    showProgressBar: true,
                    allowBackNavigation: true,
                    showStepNumbers: true,
                    navigationStyle: "buttons"
                  } : undefined
                },
                published: true,
                userId: finalUserId || null,
                templateId: template.id
              }
            });
            
            console.log("Created temporary magnet:", tempMagnet.id);
            magnet = tempMagnet;
            
          } catch (createError) {
            console.error("Error creating temporary magnet:", createError);
            // Continue without magnet - lead won't be saved
          }
        }
      } catch (dbError) {
        console.error("Error fetching available magnets:", dbError);
      }
    }
    
    // Handle lead creation or update
    let lead = null;
    if (magnet) {
      try {
        if (isUpdate && data.contactInfo) {
          // This is an update - find existing lead by contact info and update it
          console.log("Looking for existing lead to update");
          console.log("Searching for lead with magnetId:", magnetId, "and email:", data.contactInfo.email);
          console.log("MagnetId type:", typeof magnetId);
          console.log("MagnetId value:", magnetId);
          console.log("Update request data structure:", JSON.stringify(data, null, 2));
          
          // SIMPLIFIED AND MORE RELIABLE SEARCH STRATEGY
          let existingLead = null;
          
          if (data.contactInfo.email) {
            console.log("Searching for existing lead with email:", data.contactInfo.email);
            
            // Get ALL leads for this magnet and find by email
            const allLeads = await prisma.lead.findMany({
              where: {
                magnetId: magnetId
              }
            });
            
            console.log("Found", allLeads.length, "leads with magnetId:", magnetId);
            
            // Search through all leads for matching email
            for (const lead of allLeads) {
              const leadData = lead.data as any;
              console.log("Checking lead", lead.id, "for email match");
              
              // Check all possible email locations
              const leadEmail = leadData.contactInfo?.email || 
                               leadData.inputs?.email || 
                               leadData.rawInputs?.email;
              
              if (leadEmail === data.contactInfo.email) {
                existingLead = lead;
                console.log("✅ FOUND MATCHING LEAD:", lead.id, "with email:", leadEmail);
                break;
              }
            }
            
            if (!existingLead) {
              console.log("❌ NO MATCHING LEAD FOUND for email:", data.contactInfo.email);
              
              // FALLBACK: Search by email across ALL leads (ignore magnetId)
              console.log("🔄 FALLBACK: Searching ALL leads for email:", data.contactInfo.email);
              const allLeadsFallback = await prisma.lead.findMany();
              
              for (const lead of allLeadsFallback) {
                const leadData = lead.data as any;
                const leadEmail = leadData.contactInfo?.email || 
                                 leadData.inputs?.email || 
                                 leadData.rawInputs?.email;
                
                if (leadEmail === data.contactInfo.email) {
                  existingLead = lead;
                  console.log("✅ FALLBACK FOUND LEAD:", lead.id, "with email:", leadEmail, "magnetId:", lead.magnetId);
                  break;
                }
              }
              
              if (existingLead) {
                console.log("⚠️ WARNING: Found lead with different magnetId. Original:", existingLead.magnetId, "Current:", magnetId);
              }
            }
          }
          
          if (existingLead) {
            // Update existing lead with question-answers
            console.log("✅ UPDATING EXISTING LEAD:", existingLead.id);
            console.log("Existing lead data structure:", JSON.stringify(existingLead.data, null, 2));
            
            // Merge existing data with new question-answers
            const existingData = existingLead.data as any;
            const updatedData = {
              ...existingData,
              questionAnswers: data.questionAnswers,
              rawInputs: data.rawInputs,
              updatedAt: new Date().toISOString()
            };
            
            console.log("Updated data structure:", JSON.stringify(updatedData, null, 2));
            
            lead = await prisma.lead.update({
              where: { id: existingLead.id },
              data: { 
                data: updatedData
              }
            });
            console.log("✅ LEAD SUCCESSFULLY UPDATED:", lead.id);
          } else {
            // No existing lead found, create new one
            console.log("❌ NO EXISTING LEAD FOUND - THIS SHOULD NOT HAPPEN FOR UPDATES!");
            console.log("Creating new lead as fallback, but this indicates a bug");
            
            // Try to find ANY lead with this email to debug
            const debugLeads = await prisma.lead.findMany();
            console.log("🔍 DEBUG: All leads in database:", debugLeads.map(l => ({
              id: l.id,
              magnetId: l.magnetId,
              email: (l.data as any).contactInfo?.email || (l.data as any).inputs?.email || (l.data as any).rawInputs?.email
            })));
            
            lead = await prisma.lead.create({
              data: { 
                magnetId, 
                userId: finalUserId || null,
                data 
              }
            });
            console.log("⚠️ NEW LEAD CREATED (this should not happen):", lead.id);
          }
        } else {
          // Regular lead creation
          lead = await prisma.lead.create({
            data: { 
              magnetId, 
              userId: finalUserId || null,
              data 
            }
          });
          console.log("Lead saved to database:", lead);
        }
      } catch (leadError) {
        console.error("Error saving/updating lead:", leadError);
        return NextResponse.json({ 
          error: "Failed to save lead to database",
          details: leadError instanceof Error ? leadError.message : 'Unknown error'
        }, { 
          status: 500,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          }
        });
      }
    } else {
      console.log("No magnet found - lead will not be saved");
      // For standalone magnets without database records, we can still return success
      // but log that no lead was saved
    }
    
    return NextResponse.json({ 
      message: "Lead captured successfully",
      lead: lead,
      magnetFound: !!magnet
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  } catch (err) {
    console.error("Leads API error:", err);
    console.error("Error details:", {
      message: err instanceof Error ? err.message : 'Unknown error',
      stack: err instanceof Error ? err.stack : undefined,
      name: err instanceof Error ? err.name : 'Unknown error type'
    });
    
    // Provide more specific error messages based on error type
    let errorMessage = "Internal server error";
    if (err instanceof Error) {
      if (err.message.includes('prisma') || err.message.includes('database')) {
        errorMessage = "Database connection error";
      } else if (err.message.includes('auth') || err.message.includes('clerk')) {
        errorMessage = "Authentication error";
      } else if (err.message.includes('JSON')) {
        errorMessage = "Invalid request data";
      }
    }
    
    return NextResponse.json({ 
      error: errorMessage,
      details: err instanceof Error ? err.message : 'Unknown error'
    }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }
}

export async function GET(request: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { 
        status: 401,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { 
        status: 404,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    const { searchParams } = new URL(request.url);
    const magnetId = searchParams.get("magnetId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const search = searchParams.get("search") || "";
    const period = searchParams.get("period") || "all"; // all, today, week, month, custom
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    
    console.log("🔍 Leads API called with:", { period, startDate, endDate, page, limit, search });
    
    const whereClause: any = {};
    
    // If user is admin, they can see all leads
    if (user.role !== "admin") {
      whereClause.userId = user.id;
    }
    
    // Filter by magnet if specified
    if (magnetId) {
      whereClause.magnetId = magnetId;
    }
    
    // Add date filtering based on period and custom date range
    if (period !== "all") {
      // Predefined periods
      const now = new Date();
      let startDate: Date;
      
      switch (period) {
        case "today":
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case "week":
          const dayOfWeek = now.getDay();
          const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Monday = 1, Sunday = 0
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysToSubtract);
          break;
        case "month":
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        default:
          startDate = new Date(0); // Beginning of time
      }
      
      whereClause.createdAt = {
        gte: startDate
      };
    }
    
    // Override with custom date range if provided (regardless of period)
    if (startDate && endDate) {
      whereClause.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate + 'T23:59:59.999Z') // End of the end date
      };
      console.log("🔍 Custom date range applied:", { startDate, endDate });
    }
    
    console.log("🔍 Final where clause:", JSON.stringify(whereClause, null, 2));
    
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
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }
}

// New endpoint for getting lead counts by period
export async function PUT(request: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { 
        status: 401,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { 
        status: 404,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    const whereClause: any = {};
    
    // If user is admin, they can see all leads
    if (user.role !== "admin") {
      whereClause.userId = user.id;
    }
    
    const now = new Date();
    
    // Get counts for different periods
    const [allCount, todayCount, yesterdayCount, weekCount, monthCount] = await Promise.all([
      // All time count
      prisma.lead.count({ where: whereClause }),
      
      // Today count (from start of today)
      prisma.lead.count({
        where: {
          ...whereClause,
          createdAt: {
            gte: new Date(now.getFullYear(), now.getMonth(), now.getDate())
          }
        }
      }),
      
      // Yesterday count (from start of yesterday to end of yesterday)
      prisma.lead.count({
        where: {
          ...whereClause,
          createdAt: {
            gte: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
            lt: new Date(now.getFullYear(), now.getMonth(), now.getDate())
          }
        }
      }),
      
      // This week count (from Monday)
      prisma.lead.count({
        where: {
          ...whereClause,
          createdAt: {
            gte: new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1))
          }
        }
      }),
      
      // This month count (from start of month)
      prisma.lead.count({
        where: {
          ...whereClause,
          createdAt: {
            gte: new Date(now.getFullYear(), now.getMonth(), 1)
          }
        }
      })
    ]);
    
    return NextResponse.json({ 
      all: allCount,
      today: todayCount,
      yesterday: yesterdayCount,
      week: weekCount,
      month: monthCount
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }
}

// New endpoint for getting daily lead counts
export async function PATCH(request: Request) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { 
        status: 401,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, PATCH',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { 
        status: 404,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, PATCH',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }
    
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "30"; // Default to 30 days
    const days = parseInt(period);
    
    const whereClause: any = {};
    
    // If user is admin, they can see all leads
    if (user.role !== "admin") {
      whereClause.userId = user.id;
    }
    
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
    
    // Get daily lead counts for the specified period
    const dailyCounts = [];
    
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const count = await prisma.lead.count({
        where: {
          ...whereClause,
          createdAt: {
            gte: date,
            lt: nextDate
          }
        }
      });
      
      dailyCounts.push({
        date: date.toISOString().split('T')[0],
        count: count
      });
    }
    
    return NextResponse.json({ 
      dailyCounts,
      period: days
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, PATCH',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Internal server error" }, { 
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, PATCH',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, PATCH',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
} 