"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";

interface PublishResultsModalProps {
  isOpen: boolean;
  onClose: () => void;
  publishData: {
    magnetId: string;
    publishingOption: string;
    urls: {
      standalone?: string;
    };
    embedCode: string;
    isPublished: boolean;
  };
}

export default function PublishResultsModal({
  isOpen,
  onClose,
  publishData
}: PublishResultsModalProps) {
  const [copiedItem, setCopiedItem] = useState<string | null>(null);

  const copyToClipboard = async (text: string, itemName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItem(itemName);
      setTimeout(() => setCopiedItem(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              🎉 Magnet Published Successfully!
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Your magnet is now live and ready to capture leads
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Success Message */}
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div>
                <h3 className="text-lg font-semibold text-green-800 dark:text-green-200">
                  Your magnet is live!
                </h3>
                <p className="text-green-700 dark:text-green-300">
                  You can now share your magnet and start capturing leads
                </p>
              </div>
            </div>
          </div>

          {/* Standalone URL */}
          {publishData.urls.standalone && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                🌐 Standalone Page URL
              </h3>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={publishData.urls.standalone}
                    readOnly
                    className="flex-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-white"
                  />
                  <Button
                    variant="outline"
                    onClick={() => copyToClipboard(publishData.urls.standalone!, "url")}
                    className="flex items-center gap-2"
                  >
                    {copiedItem === "url" ? "✅ Copied!" : "📋 Copy"}
                  </Button>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Share this URL directly with your audience
                  {publishData.urls.standalone.includes('localhost') && (
                    <span className="block text-yellow-600 dark:text-yellow-400 mt-1">
                      ⚠️ This is a localhost URL. For production, you'll need to update your domain.
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Embed Code */}
          {publishData.embedCode && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                &lt;/&gt; Embed Code
              </h3>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Copy this code and paste it into your website's HTML
                    </span>
                    <Button
                      variant="outline"
                      onClick={() => copyToClipboard(publishData.embedCode, "embed")}
                      className="flex items-center gap-2"
                    >
                      {copiedItem === "embed" ? "✅ Copied!" : "📋 Copy Code"}
                    </Button>
                  </div>
                  <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-3">
                    <pre className="text-xs text-gray-800 dark:text-gray-200 overflow-x-auto">
                      <code>{publishData.embedCode}</code>
                    </pre>
                  </div>
                  {publishData.embedCode.includes('localhost') && (
                    <p className="text-xs text-yellow-600 dark:text-yellow-400">
                      ⚠️ This embed code contains localhost URLs. For production, you'll need to update the domain.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Usage Instructions */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-3">
              📝 How to Use
            </h3>
            <div className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
              <p><strong>Standalone URL:</strong> Share this link directly with your audience</p>
              <p><strong>Embed Code:</strong> Add this code to your website, blog, or landing page</p>
              <p><strong>Lead Capture:</strong> All form submissions will be saved to your dashboard</p>
              {(publishData.urls.standalone?.includes('localhost') || publishData.embedCode?.includes('localhost')) && (
                <div className="mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-yellow-800 dark:text-yellow-200 text-xs">
                    <strong>Development Mode:</strong> These URLs are for local development. 
                    For production, you'll need to update your domain in the environment variables.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-800">
          <Button
            variant="outline"
            onClick={onClose}
          >
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              // Open leads page
              window.location.href = "/leads";
            }}
            className="flex items-center gap-2"
          >
            📊 View Leads
          </Button>
        </div>
      </div>
    </div>
  );
} 