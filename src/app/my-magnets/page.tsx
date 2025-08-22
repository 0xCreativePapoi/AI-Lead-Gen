"use client";

import React, { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import axios from "axios";
import Button from "@/components/ui/button/Button";
import { DownloadIcon } from "@/icons";
import Link from "next/link";

interface UserMagnet {
  id: string;
  name: string;
  description: string;
  type: string;
  content: any;
  isPublic: boolean;
  createdAt: string;
  user?: {
    name: string;
    email: string;
  };
  // Template-specific properties
  published?: boolean;
  publishedAt?: string | null;
  publishData?: any;
  // Additional properties for different magnet types
  isDraft?: boolean;
  title?: string;
  // IDs for different magnet types
  templateId?: string;
  magnetId?: string;
}

export default function MyMagnetsPage() {
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const [userMagnets, setUserMagnets] = useState<UserMagnet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPublishedLinks, setShowPublishedLinks] = useState(false);
  const [selectedMagnet, setSelectedMagnet] = useState<UserMagnet | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showUnpublishModal, setShowUnpublishModal] = useState(false);
  const [magnetToDelete, setMagnetToDelete] = useState<UserMagnet | null>(null);
  const [magnetToUnpublish, setMagnetToUnpublish] = useState<UserMagnet | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    
    if (!isSignedIn) {
      router.push("/signin");
      return;
    }

    const fetchUserMagnets = async () => {
      try {
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
        }
        
        // Fetch user's private templates (drafts)
        const templatesResponse = await axios.get("/api/templates?userPrivate=true");
        const drafts = templatesResponse.data.templates || [];
        
        // Fetch user's published magnets
        const magnetsResponse = await axios.get("/api/magnets?userPublished=true");
        const publishedMagnets = magnetsResponse.data.magnets || [];
        
        // Debug: Log the structure of published magnets
        console.log("Published magnets raw data:", publishedMagnets);
        if (publishedMagnets.length > 0) {
          console.log("First published magnet structure:", publishedMagnets[0]);
          console.log("Type field:", publishedMagnets[0].type);
          console.log("Content type:", publishedMagnets[0].content?.type);
        }
        
        // Filter out drafts that have been published (to avoid duplicates)
        const publishedTemplateIds = publishedMagnets.map((magnet: any) => magnet.templateId).filter(Boolean);
        const unpublishedDrafts = drafts.filter((draft: any) => !publishedTemplateIds.includes(draft.id));
        
        // Combine unpublished drafts and published magnets
        const allMagnets = [
          ...unpublishedDrafts.map((draft: any) => ({
            ...draft,
            isDraft: true,
            published: false,
            // For drafts, we need to store the template ID for editing
            templateId: draft.id
          })),
          ...publishedMagnets.map((magnet: any) => ({
            ...magnet,
            isDraft: false,
            published: true,
            // Map magnet properties to match our interface
            name: magnet.name || magnet.title,
            description: magnet.description,
            type: magnet.template?.type || magnet.type || magnet.content?.type || 'unknown',
            content: magnet.content,
            isPublic: magnet.isPublic || false,
            createdAt: magnet.createdAt,
            publishedAt: magnet.publishedAt,
            publishData: magnet.publishData,
            // For published magnets, we need both the magnet ID and template ID
            magnetId: magnet.id,
            templateId: magnet.template?.id || magnet.templateId || magnet.id
          }))
        ];
        
        setUserMagnets(allMagnets);
      } catch (error) {
        console.error("Error fetching user magnets:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserMagnets();
  }, [isLoaded, isSignedIn, router]);

  const handleShowPublishedLinks = (magnet: UserMagnet) => {
    console.log("Magnet data for published links:", magnet);
    console.log("Published status:", magnet.published);
    console.log("Publish data:", magnet.publishData);
    setSelectedMagnet(magnet);
    setShowPublishedLinks(true);
  };

  const handleDelete = (magnet: UserMagnet) => {
    setMagnetToDelete(magnet);
    setShowDeleteModal(true);
  };

  const handleUnpublish = (magnet: UserMagnet) => {
    setMagnetToUnpublish(magnet);
    setShowUnpublishModal(true);
  };

  const confirmDelete = async () => {
    if (!magnetToDelete) return;
    
    try {
      setActionLoading(true);
      
      if (magnetToDelete.isDraft) {
        // Delete the template from the database
        await axios.delete(`/api/templates/${magnetToDelete.templateId || magnetToDelete.id}`);
      } else {
        // Delete the published magnet from the database
        await axios.delete(`/api/magnets/${magnetToDelete.magnetId || magnetToDelete.id}`);
      }
      
      // Remove from local state
      setUserMagnets(prev => prev.filter(m => m.id !== magnetToDelete.id));
      
      // Close modal and reset
      setShowDeleteModal(false);
      setMagnetToDelete(null);
      
      // Show success message (you could add a toast here)
      alert('Magnet deleted successfully!');
    } catch (error) {
      console.error('Error deleting magnet:', error);
      alert('Failed to delete magnet. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const confirmUnpublish = async () => {
    if (!magnetToUnpublish) return;
    
    try {
      setActionLoading(true);
      
      // Unpublish the magnet
      await axios.patch(`/api/magnets/${magnetToUnpublish.magnetId || magnetToUnpublish.id}/unpublish`);
      
      // Update local state
      setUserMagnets(prev => prev.map(m => {
        if (m.id === magnetToUnpublish.id) {
          return {
            ...m,
            isDraft: true,
            published: false,
            publishedAt: null,
            publishData: {}
          };
        }
        return m;
      }));
      
      // Close modal and reset
      setShowUnpublishModal(false);
      setMagnetToUnpublish(null);
      
      // Show success message
      alert('Magnet unpublished successfully!');
    } catch (error) {
      console.error('Error unpublishing magnet:', error);
      alert('Failed to unpublish magnet. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 128px)' }}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading your magnets...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Page Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">My Magnets</h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Your customized magnets and templates. Click "Published Links" to get standalone page and embed code for published magnets.
          </p>
        </div>

        

        {/* Magnets Grid */}
        {userMagnets.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {userMagnets.map((magnet) => (
              <div
                key={magnet.id}
                className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] flex flex-col justify-between shadow-theme-xs min-h-[400px]"
              >
                {/* Magnet Image */}
                <div className="flex items-center justify-center h-48 bg-gradient-to-br from-brand-50 to-brand-100 dark:from-brand-900/20 dark:to-brand-800/20 rounded-t-2xl border-b border-gray-100 dark:border-gray-800">
                  <div className="flex flex-col items-center justify-center w-20 h-20 rounded-full bg-white dark:bg-gray-800 shadow-lg">
                    <span className="text-3xl">
                      {magnet.type === 'calculator' && '🧮'}
                      {magnet.type === 'quiz' && '❓'}
                      {magnet.type === 'checklist' && '✅'}
                      {magnet.type === 'assessment' && '📊'}
                      {magnet.type === 'document' && '📄'}
                      {magnet.type === 'multistep-form' && '📋'}
                    </span>
                  </div>
                </div>

                {/* Magnet Content */}
                <div className="flex flex-col flex-1 p-6 gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white">{magnet.name || magnet.title}</h3>
                    <div className="flex gap-2">
                      {magnet.isDraft ? (
                        <span className="px-2 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">⏳ Draft</span>
                      ) : (
                        <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">✅&nbsp;Published</span>
                      )}
                    </div>
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-300 text-sm flex-1">{magnet.description}</p>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">
                      {new Date(magnet.createdAt).toLocaleDateString()}
                    </span>
                    <span className="px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium capitalize">
                      {magnet.type}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-4">
                    <span className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      {magnet.content?.fields?.length || 0} fields
                    </span>
                    <span className="inline-flex items-center px-2 py-1 rounded-full font-medium text-xs bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-white/80">
                      Customized
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/magnet/${magnet.templateId}`} className="flex-1">
                      <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                        🎨&nbsp;Edit
                      </Button>
                    </Link>
                    <Button 
                      variant="primary" 
                      className="flex-1 w-full flex items-center justify-center gap-2"
                      onClick={() => handleShowPublishedLinks(magnet)}
                      disabled={magnet.isDraft}
                    >
                      🔗
                      {magnet.isDraft ? 'Not Published' : 'Published Links'}
                    </Button>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    {!magnet.isDraft && (
                      <Button 
                        variant="outline" 
                        className="flex-1 text-orange-600 border-orange-600 hover:bg-orange-50"
                        onClick={() => handleUnpublish(magnet)}
                      >
                        🚫 Unpublish
                      </Button>
                    )}
                    <Button 
                      variant="outline" 
                      className="flex-1 text-red-600 border-red-600 hover:bg-red-50"
                      onClick={() => handleDelete(magnet)}
                    >
                      🗑️ Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎨</div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No customized magnets yet</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Start customizing templates to create your own unique magnets
            </p>
            <Link href="/templates">
              <Button variant="primary" size="md">Browse Templates</Button>
            </Link>
          </div>
        )}

        {/* Published Links Modal */}
        {showPublishedLinks && selectedMagnet && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Published Links
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedMagnet.name}
                  </p>
                </div>
                <button
                  onClick={() => setShowPublishedLinks(false)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  ✕
                </button>
              </div>

              {/* Content */}
              <div className="p-6">
                {/* Debug Info - Remove this after testing */}
                {/* <div className="mb-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-300 dark:border-gray-600">
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Debug Info:</h4>
                  <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                    <div>Published: {String(selectedMagnet.magnetInfo?.published)}</div>
                    <div>Published At: {selectedMagnet.magnetInfo?.publishedAt || 'null'}</div>
                    <div>Publish Data: {JSON.stringify(selectedMagnet.magnetInfo?.publishData, null, 2)}</div>
                  </div>
                </div> */}

                {selectedMagnet.published ? (
                  <div className="space-y-6">
                    {/* Standalone Page Link */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                        🌐 Standalone Page
                      </h3>
                      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm text-gray-600 dark:text-gray-400">URL:</span>
                          <span className="text-sm font-mono text-gray-900 dark:text-white">
                            {selectedMagnet.publishData?.standaloneUrl || 'Not available'}
                          </span>
                        </div>
                        {selectedMagnet.publishData?.standaloneUrl && (
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(selectedMagnet.publishData.standaloneUrl, '_blank')}
                              className="flex items-center gap-2"
                            >
                              🔗 Open Link
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                navigator.clipboard.writeText(selectedMagnet.publishData.standaloneUrl);
                                // You could add a toast notification here
                              }}
                              className="flex items-center gap-2"
                            >
                              📋 Copy URL
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Embed Code */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                        &lt;/&gt; Embed Code
                      </h3>
                      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                        <div className="mb-3">
                          <span className="text-sm text-gray-600 dark:text-gray-400">HTML Code:</span>
                        </div>
                        <div className="bg-gray-900 text-green-400 p-3 rounded font-mono text-xs overflow-x-auto">
                          {selectedMagnet.publishData?.embedCode || 'Not available'}
                        </div>
                        {selectedMagnet.publishData?.embedCode && (
                          <div className="mt-3">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                navigator.clipboard.writeText(selectedMagnet.publishData.embedCode);
                                // You could add a toast notification here
                              }}
                              className="flex items-center justify-center gap-2 w-full"
                            >
                              📋 Copy Embed Code
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Publish Info */}
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300">
                        <span>✅</span>
                        <span className="text-sm">
                          Published on {selectedMagnet.publishedAt ? 
                            new Date(selectedMagnet.publishedAt).toLocaleDateString() : 
                            'Unknown date'
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-4">📝</div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      Not Published Yet
                    </h3>
                    <p className="text-gray-400 mb-4">
                      This magnet hasn't been published yet. Publish it to get standalone page and embed code links.
                    </p>
                    <Link href={`/magnet/${selectedMagnet.id}`}>
                      <Button variant="primary">
                        🚀 Publish Magnet
                      </Button>
                    </Link>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-800">
                <Button
                  variant="outline"
                  onClick={() => setShowPublishedLinks(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && magnetToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-md w-full mx-4">
              <div className="p-6">
                <div className="text-center mb-6">
                  <div className="text-4xl mb-4">🗑️</div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    Delete Magnet
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Are you sure you want to delete "<strong>{magnetToDelete.name}</strong>"? This action cannot be undone.
                  </p>
                </div>
                
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1"
                    disabled={actionLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    onClick={confirmDelete}
                    className="flex-1 bg-red-600 hover:bg-red-700 border-red-600"
                    disabled={actionLoading}
                  >
                    {actionLoading ? 'Deleting...' : 'Delete'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Unpublish Confirmation Modal */}
        {showUnpublishModal && magnetToUnpublish && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-md w-full mx-4">
              <div className="p-6">
                <div className="text-center mb-6">
                  <div className="text-4xl mb-4">🚫</div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    Unpublish Magnet
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Are you sure you want to unpublish "<strong>{magnetToUnpublish.name}</strong>"? This will remove the standalone page and embed code.
                  </p>
                </div>
                
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowUnpublishModal(false)}
                    className="flex-1"
                    disabled={actionLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    onClick={confirmUnpublish}
                    className="flex-1 bg-orange-600 hover:bg-orange-700 border-orange-600"
                    disabled={actionLoading}
                  >
                    {actionLoading ? 'Unpublishing...' : 'Unpublish'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 