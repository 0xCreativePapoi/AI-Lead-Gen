import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET /api/templates - List all templates
export async function GET() {
  const templates = await prisma.template.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(templates);
}

// POST /api/templates - Create a new template
export async function POST(req: NextRequest) {
  const data = await req.json();
  // Expect: { name, type, description, content, isPublic }
  const template = await prisma.template.create({
    data: {
      name: data.name,
      type: data.type,
      description: data.description,
      content: data.content,
      isPublic: data.isPublic ?? false,
      userId: data.userId ?? null,
    },
  });
  return NextResponse.json(template, { status: 201 });
} 