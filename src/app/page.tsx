"use client";

import React, { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";

export default function HomePage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    
    if (isSignedIn) {
      // Redirect authenticated users based on their role
      const redirectUser = async () => {
        try {
          // First ensure user exists in database
          try {
            await axios.post('/api/users/ensure');
            console.log("✅ User ensured in database");
          } catch (ensureError) {
            console.warn("⚠️ Failed to ensure user:", ensureError);
          }
          
          // Get user role
          console.log("🔍 Fetching user role...");
          const response = await axios.get("/api/user/role");
          const role = response.data.role;
          console.log("👤 User role:", role);
          
          if (role === "admin") {
            // Admin goes to admin-create-magnet page
            console.log("👑 Admin user - redirecting to admin-create-magnet page");
            router.replace("/admin-create-magnet");
          } else {
            // Regular users go to analytics page
            console.log("📊 Regular user - redirecting to analytics page");
            router.replace("/analytics");
          }
        } catch (error) {
          console.error("❌ Error fetching user role:", error);
          // Fallback: regular users go to analytics
          console.log("🔄 Fallback: redirecting to analytics page");
          router.replace("/analytics");
        }
      };
      
      redirectUser();
    } else {
      // For unauthenticated users, redirect to signin page
      router.replace("/signin");
    }
  }, [isSignedIn, isLoaded, router]);

  // Show minimal loading state
  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Loading...</p>
      </div>
    </div>
  );
} 