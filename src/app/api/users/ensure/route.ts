import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getOrCreateUser } from "@/lib/getOrCreateUser";

const adminEmail = 'terterthedev@gmail.com';

export async function POST() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    
    // Get user info from Clerk
    const response = await fetch(`https://api.clerk.dev/v1/users/${userId}`, {
      headers: {
        'Authorization': `Bearer ${process.env.CLERK_SECRET_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      console.error("Failed to fetch user from Clerk:", response.status);
      return NextResponse.json({ error: "Failed to fetch user info" }, { status: 500 });
    }
    
    const clerkUser = await response.json();
    const email = clerkUser.email_addresses?.[0]?.email_address;
    
    if (!email) {
      return NextResponse.json({ error: "No email found" }, { status: 400 });
    }
    
    // Ensure user exists in database
    const user = await getOrCreateUser({
      clerkId: userId,
      email,
      role: email === adminEmail ? 'admin' : 'user',
    });
    
    console.log("✅ User ensured in database:", user.id, user.email, user.role);
    
    return NextResponse.json({ 
      success: true, 
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Error ensuring user:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
} 