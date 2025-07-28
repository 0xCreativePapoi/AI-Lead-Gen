"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { SignedIn, SignedOut, UserButton, useUser } from "@clerk/nextjs";
import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import Button from "@/components/ui/button/Button";
import axios from "axios";

interface HeaderProps {
  showNavigation?: boolean;
  showLogoLink?: boolean;
}

export default function Header({ showNavigation = false, showLogoLink = false }: HeaderProps) {
  const { isSignedIn, isLoaded } = useUser();
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    if (isSignedIn && isLoaded) {
      // Fetch user role
      axios.get("/api/user/role")
        .then(res => {
          setUserRole(res.data.role);
        })
        .catch(() => {
          setUserRole("user");
        });
    }
  }, [isSignedIn, isLoaded]);

  const Logo = () => (
    <div className="flex items-center gap-3">
      <Image src="/images/logo/logo-icon.svg" alt="Lead Magnet Logo" width={32} height={32} />
      <span className="text-xl font-bold text-gray-800 dark:text-white tracking-tight">
        AI-Driven Lead Magnet
      </span>
    </div>
  );

  return (
    <header className="w-full border-b border-gray-100 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur z-20 sticky top-0">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
        {/* Logo */}
        <div className="flex items-center gap-3">
          {showLogoLink ? (
            <Link href="/" className="flex items-center gap-3">
              <Logo />
            </Link>
          ) : (
            <Logo />
          )}
        </div>

        {/* Navigation Links */}
        {showNavigation && (
          <div className="flex gap-2 items-center justify-center">
            <SignedIn>
              {userRole === "admin" ? (
                <div className="flex gap-3 mr-4">
                  <Link href="/admin/create-magnet">
                    <div className="text-gray-800 hover:underline hover:text-black dark:text-white font-medium dark:hover:text-gray-400">
                      Create Magnet
                    </div>
                  </Link>
                  <Link href="/admin/user-management">
                    <div className="text-gray-800 hover:underline hover:text-black dark:text-white font-medium dark:hover:text-gray-400">
                      User Management
                    </div>
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <Link href="/analytics">
                    <div className="text-gray-800 hover:underline hover:text-black dark:text-white font-medium dark:hover:text-gray-400">
                      Analytics
                    </div>
                  </Link>
                  <Link href="/leads">
                    <div className="text-gray-800 hover:underline hover:text-black dark:text-white font-medium dark:hover:text-gray-400">
                      Lead
                    </div>
                  </Link>
                  <Link href="/templates">
                    <div className="text-gray-800 hover:underline hover:text-black dark:text-white font-medium dark:hover:text-gray-400">
                      Templates
                    </div>
                  </Link>
                </div>
              )}
            </SignedIn>
          </div>
        )}

        {/* Right Side - Theme Toggle and Auth */}
        <div className="flex gap-2 items-center justify-end">
          <ThemeToggleButton />
          <UserButton afterSignOutUrl="/" />
          <SignedOut>
            <Link href="/signin">
              <Button variant="outline">Sign In</Button>
            </Link>
            <Link href="/signup">
              <Button variant="primary">Sign Up</Button>
            </Link>
          </SignedOut>
        </div>
      </div>
    </header>
  );
} 