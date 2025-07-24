"use client";
import { SignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import axios from "axios";

export default function SignInPage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      // Fetch user role and redirect accordingly
      axios.get("/api/user/role").then(res => {
        if (res.data.role === "admin") {
          router.push("/analytics");
        } else {
          router.push("/");
        }
      }).catch(() => {
        router.push("/");
      });
    }
  }, [isSignedIn, isLoaded, router]);

  return <SignIn />;
}
