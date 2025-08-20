import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  try {
    console.log("🔍 Fetching standalone magnet with slug:", slug);
    console.log("🔍 Slug type:", typeof slug);
    console.log("🔍 Slug length:", slug.length);
    
    // First, try to find by exact slug match (for backward compatibility)
    let magnet = await prisma.magnet.findFirst({
      where: {
        name: { equals: slug, mode: 'insensitive' },
        published: true
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    // If not found, try to find by checking publishData for matching standalone URLs
    if (!magnet) {
      console.log("🔍 Exact match not found, checking publishData for standalone URLs...");
      console.log("🔍 Looking for publishData.standaloneUrl containing:", slug);
      
      const magnetsWithPublishData = await prisma.magnet.findMany({
        where: { 
          published: true
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      
      for (const m of magnetsWithPublishData) {
        const publishData = m.publishData as any;
        console.log(`🔍 Checking magnet ${m.id} (${m.name}):`, publishData?.standaloneUrl);
        if (publishData && publishData.standaloneUrl) {
          const urlParts = publishData.standaloneUrl.split('/');
          const urlSlug = urlParts[urlParts.length - 1];
          console.log(`🔍 Extracted URL slug: "${urlSlug}" vs requested: "${slug}"`);
          if (urlSlug === slug) {
            console.log("✅ Found magnet by matching standalone URL in publishData");
            magnet = m;
            break;
          }
        }
      }
    }
    
    // If not found, try parsing the slug for user ID (format: magnet-name-userid)
    if (!magnet) {
      console.log("Exact match not found, trying to parse slug for user ID...");
      
      // The slug format is: magnet-name-userid (e.g., "roi-calculator-abc12345")
      // User ID is typically 8 characters (like b4daeaaa)
      const userIDLength = 8;
      if (slug.length > userIDLength + 1) { // +1 for the hyphen
        const potentialUserID = slug.substring(slug.length - userIDLength);
        const baseName = slug.substring(0, slug.length - userIDLength - 1); // -1 for the hyphen
        
        console.log("Parsed slug - Base name:", baseName, "Potential User ID:", potentialUserID);
        
        // Check if the potential user ID looks like a valid UUID fragment (alphanumeric)
        if (/^[a-f0-9]{8}$/i.test(potentialUserID)) {
          console.log("Valid user ID format detected, searching by base name and user ID...");
          
          // Try to find magnet by base name and user ID
          magnet = await prisma.magnet.findFirst({
            where: {
              AND: [
                {
                  OR: [
                    { name: { equals: baseName, mode: 'insensitive' } },
                    { name: { contains: baseName.replace(/-/g, ' '), mode: 'insensitive' } },
                    { name: { contains: baseName, mode: 'insensitive' } }
                  ]
                },
                {
                  user: {
                    id: { startsWith: potentialUserID }
                  }
                },
                { published: true }
              ]
            },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          });
        }
        
        if (!magnet) {
          // Try alternative approach: search by name containing base name
          console.log("Trying alternative search by name containing base name...");
          magnet = await prisma.magnet.findFirst({
            where: {
              AND: [
                {
                  name: { contains: baseName.replace(/-/g, ' '), mode: 'insensitive' }
                },
                { published: true }
              ]
            },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          });
        }
      }
      
      // If still not found, try searching by the full slug as a name
      if (!magnet) {
        console.log("Trying to find magnet by full slug as name...");
        magnet = await prisma.magnet.findFirst({
          where: {
            AND: [
              {
                OR: [
                  { name: { equals: slug, mode: 'insensitive' } },
                  { name: { contains: slug.replace(/-/g, ' '), mode: 'insensitive' } },
                  { name: { contains: slug, mode: 'insensitive' } }
                ]
              },
              { published: true }
            ]
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        });
      }
    }
    
    console.log("Database query result:", magnet ? "Found" : "Not found");
    
    if (!magnet) {
      console.log("Magnet not found for slug:", slug);
      console.log("Available magnets in database:");
      const allMagnets = await prisma.magnet.findMany({
        where: { published: true },
        include: {
          user: {
            select: { id: true }
          }
        }
      });
      console.log("Published magnets:", allMagnets.map(m => ({
        id: m.id,
        name: m.name,
        published: m.published,
        userId: m.userId,
        userID: (m as any).user?.id,
        publishData: (m as any).publishData
      })));
      
      // Try to find any magnet that might match (even unpublished for debugging)
      const anyMagnet = await prisma.magnet.findFirst({
        where: {
          OR: [
            { name: { contains: slug.split('-')[0], mode: 'insensitive' } },
            { name: { contains: slug.replace(/-/g, ' '), mode: 'insensitive' } },
            { name: { contains: slug, mode: 'insensitive' } }
          ]
        },
        include: {
          user: {
            select: { id: true }
          }
        }
      });
      
      if (anyMagnet) {
        console.log("Found potential match (may not be published):", {
          id: anyMagnet.id,
          name: anyMagnet.name,
          published: anyMagnet.published,
          userId: anyMagnet.userId,
          userID: (anyMagnet as any).user?.id
        });
      }
      
      return NextResponse.json({ 
        error: "Magnet not found",
        details: `No published magnet found for slug: ${slug}`,
        availableMagnets: allMagnets.length,
        slug: slug,
        debug: {
          slugParts: slug.split('-'),
          baseName: slug.length > 9 ? slug.substring(0, slug.length - 9) : slug,
          potentialUserID: slug.length > 8 ? slug.substring(slug.length - 8) : 'none',
          slugLength: slug.length
        }
      }, { status: 404 });
    }
    
    console.log("✅ Magnet found:", magnet.id, "Name:", magnet.name, "Published:", magnet.published);
    console.log("🔍 Magnet type:", (magnet.config as any)?.type);
    console.log("🔍 Has multiStepFormConfig:", !!(magnet.config as any)?.multiStepFormConfig);
    console.log("🔍 Magnet config keys:", Object.keys(magnet.config as any || {}));
    
    // Extract gating strategy and lead forms from config
    const config = magnet.config as any;
    const gatingStrategy = config.gatingStrategy || null;
    const leadForms = config.leadForms || [];
    
    console.log("Extracted gating strategy:", gatingStrategy);
    console.log("Extracted lead forms:", leadForms);
    
    return NextResponse.json({
      success: true,
      magnet: {
        id: magnet.id,
        name: magnet.name,
        description: magnet.description,
        content: {
          ...config,
          gatingStrategy: gatingStrategy,
          leadForms: leadForms
        },
        published: magnet.published,
        createdAt: magnet.createdAt,
        userId: magnet.userId,
        user: (magnet as any).user
      }
    });
    
  } catch (error) {
    console.error("Error fetching standalone magnet:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
} 