"use client";

import React, { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";
import Button from "@/components/ui/button/Button";
import Link from "next/link";
import Notification from "@/components/ui/Notification";

interface Template {
  id: string;
  name: string;
  description: string;
  type: string;
  content: any;
  isPublic: boolean;
  createdAt: string;
  user: {
    name: string;
    email: string;
  };
}

export default function MagnetsPage() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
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
    if (isSignedIn && isLoaded) {
      axios.get("/api/user/role")
        .then(res => {
          setUserRole(res.data.role);
          if (res.data.role !== "admin") {
            router.push("/");
          } else {
            fetchTemplates();
          }
        })
        .catch(() => {
          router.push("/");
        });
    }
  }, [isSignedIn, isLoaded, router]);

  const fetchTemplates = async () => {
    try {
      const response = await axios.get("/api/templates");
      setTemplates(response.data.templates);
    } catch (error) {
      console.error("Error fetching templates:", error);
    } finally {
      setLoading(false);
    }
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm("Are you sure you want to delete this magnet?")) return;
    
    try {
      await axios.delete(`/api/templates/${id}`);
      setTemplates(templates.filter(t => t.id !== id));
      setNotification({
        type: "success",
        title: "Template Deleted",
        message: "✅ Template deleted successfully!",
        isVisible: true
      });
    } catch (error) {
      console.error("Error deleting template:", error);
      setNotification({
        type: "error",
        title: "Delete Failed",
        message: "❌ Error deleting template. Please try again.",
        isVisible: true
      });
    }
  };

  const togglePublic = async (id: string, currentStatus: boolean) => {
    try {
      await axios.put(`/api/templates/${id}`, {
        isPublic: !currentStatus
      });
      setTemplates(templates.map(t => 
        t.id === id ? { ...t, isPublic: !currentStatus } : t
      ));
      setNotification({
        type: "success",
        title: "Template Updated",
        message: `✅ Template ${!currentStatus ? 'published' : 'unpublished'} successfully!`,
        isVisible: true
      });
    } catch (error) {
      console.error("Error updating template:", error);
      setNotification({
        type: "error",
        title: "Update Failed",
        message: "❌ Error updating template. Please try again.",
        isVisible: true
      });
    }
  };

  // Filter templates based on search term and selected filter
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.type.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = selectedFilter === "all" || template.type === selectedFilter;
    
    return matchesSearch && matchesFilter;
  });

  if (!isLoaded || !isSignedIn || userRole !== "admin") {
    return <div className="text-center py-12">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
    <p className="text-gray-600 dark:text-gray-400">Loading magnets...</p>
  </div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Saved Magnets
          </h1>
          <Link href="/admin-create-magnet">
            <Button variant="primary">
              Create New Magnet
            </Button>
          </Link>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search templates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Filter Navigation */}
        <div className="mb-8">
          <div className="flex items-center space-x-2 overflow-x-auto">
            {[
              { id: "all", label: "All Templates", icon: "🔍" },
              { id: "calculator", label: "Calculators", icon: "🧮" },
              { id: "quiz", label: "Quizzes", icon: "❓" },
              { id: "checklist", label: "Checklists", icon: "✅" },
              { id: "assessment", label: "Assessments", icon: "📊" },
              { id: "document", label: "Documents", icon: "📄" },
              { id: "multistep-form", label: "Multi-Step Forms", icon: "📋" },  
              
            ].map((filter) => (
              <button
                key={filter.id}
                onClick={() => setSelectedFilter(filter.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  selectedFilter === filter.id
                    ? "bg-brand-500 text-white"
                    : "bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                }`}
              >
                <span className="text-lg">{filter.icon}</span>
                <span>{filter.label}</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading magnets...</p>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">🧮</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              {templates.length === 0 ? "No magnets found" : "No magnets match your search"}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              {templates.length === 0 
                ? "Create your first magnet to get started"
                : "Try adjusting your search terms or filters"
              }
            </p>
            {templates.length === 0 && (
              <Link href="/admin-create-magnet">
                <Button variant="primary">
                  Create Your First Magnet
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((template) => (
              <div key={template.id} className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-theme-xs flex flex-col h-full">
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1 truncate">
                      {template.content?.title || template.name}
                    </h3>

                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full flex-shrink-0 ml-2 ${
                    template.isPublic 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
                  }`}>
                    {template.isPublic ? 'Public' : 'Private'}
                  </span>
                </div>
                
                {/* Description */}
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                  {template.content?.description || template.description}
                </p>
                
                {/* Stats */}
                <div className="space-y-2 mb-6">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Type:</span>
                    <span className="text-gray-900 dark:text-white capitalize font-medium">{template.type}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Fields:</span>
                    <span className="text-gray-900 dark:text-white font-medium">{template.content?.fields?.length || 0}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500">Created:</span>
                    <span className="text-gray-900 dark:text-white font-medium">
                      {new Date(template.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                
                {/* Buttons - Push to bottom */}
                <div className="flex gap-2 mt-auto">
                                  <Link href={`/admin-magnet/${template.id}`} className="flex-1">
                  <Button variant="outline" className="w-full">
                    View Magnet
                  </Button>
                </Link>
                  <Button
                    variant="outline"
                    onClick={() => togglePublic(template.id, template.isPublic)}
                    className={`px-3 flex-shrink-0 ${
                      template.isPublic 
                        ? 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-700'
                        : 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600'
                    }`}
                  >
                    {template.isPublic ? 'Public' : 'Private'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => deleteTemplate(template.id)}
                    className="px-3 flex-shrink-0 text-red-600 border-red-300 hover:bg-red-50 dark:text-red-400 dark:border-red-700 dark:hover:bg-red-900/20"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Notification */}
        <Notification
          type={notification.type}
          title={notification.title}
          message={notification.message}
          isVisible={notification.isVisible}
          onClose={() => setNotification(prev => ({ ...prev, isVisible: false }))}
        />
      </div>
    </div>
  );
} 