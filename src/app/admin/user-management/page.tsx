"use client";
import React, { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";
import Button from "@/components/ui/button/Button";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/ui/table";
import Badge from "@/components/ui/badge/Badge";
import Notification from "@/components/ui/Notification";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  status: string;
}



export default function AdminUserManagementPage() {
  const { isLoaded, isSignedIn, user: currentUser } = useUser();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{
    type: "warning" | "success" | "error" | "info";
    title: string;
    message: string;
    isVisible: boolean;
  }>({
    type: "info",
    title: "",
    message: "",
    isVisible: false
  });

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
        } else {
          // Fetch users if admin
          const usersRes = await axios.get("/api/users");
          setUsers(usersRes.data.users.map((user: any) => ({
            id: user.id,
            name: user.name || "Unknown User",
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            status: "active" // Default status
          })));
        }
      } catch {
        router.push("/");
      } finally {
        setLoading(false);
      }
    };
    fetchRole();
  }, [isLoaded, isSignedIn, router]);

  if (role !== "admin") return null;
  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
          <div>
            <h1 className="text-3xl font-bold mb-1 text-gray-800 dark:text-white">User Management</h1>
            <div className="text-gray-500 text-base">Manage all registered users</div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
        <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading users...</p>
          </div>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(search.toLowerCase()) ||
    user.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleStatusChange = (userId: string, newStatus: string) => {
    setUsers(prev => prev.map(user => 
      user.id === userId ? { ...user, status: newStatus } : user
    ));
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await axios.put("/api/users", { id: userId, role: newRole });
      setUsers(prev => prev.map(user => 
        user.id === userId ? { ...user, role: newRole } : user
      ));
      setNotification({
        type: "success",
        title: "Role Updated",
        message: `✅ User role updated to ${newRole} successfully!`,
        isVisible: true
      });
    } catch (error) {
      console.error("Error updating user role:", error);
      setNotification({
        type: "error",
        title: "Update Failed",
        message: "❌ Error updating user role. Please try again.",
        isVisible: true
      });
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    // Prevent deleting own account
    if (userId === users.find(u => u.email === currentUser?.emailAddresses[0]?.emailAddress)?.id) {
      setNotification({
        type: "warning",
        title: "Cannot Delete Own Account",
        message: "⚠️ You cannot delete your own account for security reasons.",
        isVisible: true
      });
      return;
    }

    if (!confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await axios.delete(`/api/users?id=${userId}`);
      setUsers(prev => prev.filter(user => user.id !== userId));
      setNotification({
        type: "success",
        title: "User Deleted",
        message: `✅ User "${userName}" deleted successfully!`,
        isVisible: true
      });
    } catch (error) {
      console.error("Error deleting user:", error);
      setNotification({
        type: "error",
        title: "Delete Failed",
        message: "❌ Error deleting user. Please try again.",
        isVisible: true
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold mb-1 text-gray-800 dark:text-white">User Management</h1>
          <div className="text-gray-500 text-base">Manage all registered users</div>
        </div>
        <div className="flex gap-2 mt-2 md:mt-0">
          <Button variant="primary">Add New User</Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search users by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>
          <div className="flex gap-2">
            <select className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
              <option value="">All Roles</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
            <select className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-0 overflow-x-auto">
        <div className="px-6 pt-6 pb-2">
          <div className="text-lg font-semibold mb-1 text-gray-800 dark:text-white">User List</div>
          <div className="text-gray-400 text-sm mb-4">All registered users in the system</div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white">
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">User</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Email</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Role</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Status</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Joined</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Actions</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((user) => (
              <TableRow key={user.id} className="border-b border-gray-100 dark:border-gray-800">
                <TableCell className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                      <span className="text-gray-600 dark:text-gray-300 font-medium">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">{user.name}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-6 py-4 text-gray-600 dark:text-gray-300">
                  {user.email}
                </TableCell>
                <TableCell className="px-6 py-4">
                  <select
                    value={user.role}
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                    className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </TableCell>
                <TableCell className="px-6 py-4">
                  <Badge
                    // variant={user.status === "active" ? "success" : "warning"}
                    // className="text-xs"
                  >
                    {user.status}
                  </Badge>
                </TableCell>
                <TableCell className="px-6 py-4 text-gray-600 dark:text-gray-300">
                  {new Date(user.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="px-6 py-4">
                  <div className="flex gap-2">
                    {user.email === currentUser?.emailAddresses[0]?.emailAddress ? (
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 rounded-full">
                        Current User
                      </span>
                    ) : (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDeleteUser(user.id, user.name)}
                        className="text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:border-red-700 dark:hover:bg-red-900/20"
                      >
                        🗑️ Delete
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Notification */}
      <Notification
        type={notification.type}
        title={notification.title}
        message={notification.message}
        isVisible={notification.isVisible}
        onClose={() => setNotification(prev => ({ ...prev, isVisible: false }))}
      />
    </div>
  );
} 