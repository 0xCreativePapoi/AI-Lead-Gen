"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";

interface MagnetConfig {
  id: string;
  title: string;
  description: string;
  type: "calculator" | "quiz" | "checklist" | "assessment" | "document" | "interactive";
  fields: any[];
  logic: any[];
  styling: any;
}

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublish: (publishingOption: string, customUrl?: string) => void;
  magnet: MagnetConfig;
}



export default function PublishModal({
  isOpen,
  onClose,
  onPublish,
  magnet
}: PublishModalProps) {
  const [publishingOption, setPublishingOption] = useState("both");
  const [customUrl, setCustomUrl] = useState("");

  const handlePublish = () => {
    onPublish(publishingOption, customUrl);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Publish Magnet
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Configure lead capture and publish your magnet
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
        <div className="p-6">
          <div className="space-y-6">
            {/* Publishing Options */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Publishing Options
              </h3>
              
              <div className="space-y-3">
                <div className={`border rounded-lg p-4 cursor-pointer transition-all ${
                  publishingOption === "standalone" 
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" 
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300"
                }`}>
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      id="standalone"
                      name="publishing-option"
                      checked={publishingOption === "standalone"}
                      onChange={() => setPublishingOption("standalone")}
                      className="mt-1"
                    />
                    <label htmlFor="standalone" className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg">🌐</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          Standalone Page
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Create a dedicated webpage with a custom URL that you can share directly
                      </p>
                    </label>
                  </div>
                </div>

                <div className={`border rounded-lg p-4 cursor-pointer transition-all ${
                  publishingOption === "embed" 
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" 
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300"
                }`}>
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      id="embed"
                      name="publishing-option"
                      checked={publishingOption === "embed"}
                      onChange={() => setPublishingOption("embed")}
                      className="mt-1"
                    />
                    <label htmlFor="embed" className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg">&lt;/&gt;</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          Embed Code Only
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Get HTML code to embed the magnet on your existing website
                      </p>
                    </label>
                  </div>
                </div>

                <div className={`border rounded-lg p-4 cursor-pointer transition-all ${
                  publishingOption === "both" 
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20" 
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300"
                }`}>
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      id="both"
                      name="publishing-option"
                      checked={publishingOption === "both"}
                      onChange={() => setPublishingOption("both")}
                      className="mt-1"
                    />
                    <label htmlFor="both" className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg">🌐</span>
                        <span className="text-lg">&lt;/&gt;</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          Both Options
                        </span>
                        <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                          Recommended
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Get both a standalone page and embed code for maximum flexibility
                      </p>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Custom URL */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Custom URL (optional)
              </h3>
              
              <div className="flex">
                <span className="inline-flex items-center px-3 py-2 text-sm text-gray-500 bg-gray-100 dark:bg-gray-700 dark:text-gray-400 border border-r-0 border-gray-300 dark:border-gray-600 rounded-l-lg">
                  leadmagnets.yoursite.com/
                </span>
                <input
                  type="text"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="my-calculator"
                  className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-r-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Leave empty to auto-generate from title
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-800">
          <Button
            variant="outline"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handlePublish}
            className="flex items-center gap-2"
          >
            🚀
            Publish Magnet
          </Button>
        </div>
      </div>
    </div>
  );
} 