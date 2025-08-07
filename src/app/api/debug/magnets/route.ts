import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const magnets = await prisma.magnet.findMany({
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

    return NextResponse.json({
      success: true,
      magnets: magnets.map(magnet => ({
        id: magnet.id,
        name: magnet.name,
        published: magnet.published,
        userId: magnet.userId,
        user: (magnet as any).user,
        createdAt: magnet.createdAt
      }))
    });
  } catch (error) {
    console.error("Error fetching magnets:", error);
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
} 