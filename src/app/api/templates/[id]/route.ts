import { NextRequest, NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import prisma from '@/lib/prisma';
import { getOrCreateUser } from '@/lib/getOrCreateUser';

// GET /api/templates/[id] - Get a single template
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const template = await prisma.template.findUnique({ where: { id } });
  if (!template) {
    return NextResponse.json({ error: 'Template not found' }, { status: 404 });
  }
  return NextResponse.json(template);
}

// PUT /api/templates/[id] - Update a template
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const data = await req.json();
  try {
    const template = await prisma.template.update({
      where: { id },
      data: {
        name: data.name,
        type: data.type,
        description: data.description,
        content: data.content,
        isPublic: data.isPublic,
      },
    });
    return NextResponse.json(template);
  } catch {
    return NextResponse.json({ error: 'Template not found or update failed' }, { status: 404 });
  }
}

// DELETE /api/templates/[id] - Delete a template (admin only)
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const primaryEmail = user.emailAddresses?.[0]?.emailAddress;
  const clerkId = user.id;
  // Ensure user exists in DB
  const dbUser = await getOrCreateUser({ clerkId, email: primaryEmail });
  if (!dbUser || dbUser.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = params;
  try {
    await prisma.template.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Template not found or delete failed' }, { status: 404 });
  }
} 