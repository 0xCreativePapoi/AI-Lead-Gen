"use client";
import { SignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import axios from "axios";

export default function SignInPage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      console.log("🔐 User signed in, checking role for redirect...");
      setIsRedirecting(true);
      
      // Redirect based on user role
      const redirectUser = async () => {
        try {
          // Small delay to ensure user is fully authenticated
          await new Promise(resolve => setTimeout(resolve, 500));
          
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
            console.log("🚀 Redirecting admin to admin-create-magnet page");
            router.push("/admin-create-magnet");
          } else {
            // Regular users go to analytics page
            console.log("📊 Redirecting user to analytics page");
            router.push("/analytics");
          }
        } catch (error) {
          console.error("❌ Error fetching user role:", error);
          // Fallback: regular users go to analytics
          console.log("🔄 Fallback: redirecting to analytics page");
          router.push("/analytics");
        }
      };
      
      redirectUser();
    }
  }, [isSignedIn, isLoaded, router]);

  // Show loading state while redirecting
  if (isRedirecting) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mb-4"></div>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          Redirecting you to your dashboard...
        </p>
      </div>
    );
  }

  return <SignIn />;
}
