"use client";
import React, { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";
import Button from "@/components/ui/button/Button";

export default function AdminCreateMagnetPage() {
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.push("/signin");
      return;
    }
    // Fetch user role from backend
    const fetchRole = async () => {
      try {
        const res = await axios.get("/api/user/role");
        setRole(res.data.role);
        if (res.data.role !== "admin") {
          router.push("/");
        }
      } catch {
        router.push("/");
      }
    };
    fetchRole();
  }, [isLoaded, isSignedIn, router]);

  if (role !== "admin") return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold mb-1 text-gray-800 dark:text-white">Create Magnet Template</h1>
          <div className="text-gray-500 text-base">Create new magnet templates for users</div>
        </div>
        <div className="flex gap-2 mt-2 md:mt-0">
          <Button variant="primary">Create New Template</Button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
        <p className="text-gray-600 dark:text-gray-300">Template creation interface will be implemented here.</p>
      </div>
    </div>
  );
} 