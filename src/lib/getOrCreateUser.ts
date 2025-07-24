import prisma from "@/lib/prisma";

export async function getOrCreateUser({ clerkId, email, role }: { clerkId: string, email: string, role?: string }) {
  let user = await prisma.user.findUnique({ where: { clerkId } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        clerkId,
        email,
        role: role || "user",
      },
    });
  }
  return user;
} 