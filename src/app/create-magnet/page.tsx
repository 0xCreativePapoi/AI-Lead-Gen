"use client"

import React, { useState } from "react";
import ComponentCard from "@/components/common/ComponentCard";
import { Modal } from "@/components/ui/modal";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import FileInput from "@/components/form/input/FileInput";
import Label from "@/components/form/Label";
import {
  PencilIcon,
  TrashBinIcon,
  FileIcon,
} from "@/icons";
import Badge from "@/components/ui/badge/Badge";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/ui/table";
// import { useUser } from "@clerk/nextjs";
// import { useRouter } from "next/navigation";
// import { useEffect } from "react";
// import axios from "axios";

const TEMPLATE_TYPES = [
  { value: "calculator", label: "Calculator" },
  { value: "quiz", label: "Quiz/Assessment" },
  { value: "poll", label: "Poll/Survey" },
  { value: "document", label: "Document" },
  { value: "interactive", label: "Interactive Tool" },
];

// Add types for template
interface Template {
  id: number;
  name: string;
  type: string;
  description: string;
  file: File | null;
}

const initialTemplates: Template[] = [
  {
    id: 1,
    name: "ROI Calculator",
    type: "calculator",
    description: "A simple ROI calculator for marketers.",
    file: null,
  },
  {
    id: 2,
    name: "Personality Quiz",
    type: "quiz",
    description: "A fun quiz to capture leads.",
    file: null,
  },
  {
    id: 3,
    name: "Customer Feedback Poll",
    type: "poll",
    description: "A poll to gather customer feedback.",
    file: null,
  },
];

export default function AdminTemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>(initialTemplates);
  const [modalOpen, setModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  // const { isLoaded, isSignedIn } = useUser();
  // const router = useRouter();
  // const [role, setRole] = useState<string | null>(null);

  const [aiPrompt, setAiPrompt] = useState(
    "Create a lead magnet calculator for ROI. The calculator should have fields for initial amount, interest rate, and time period, and output the total value."
  );
  const [magnetType, setMagnetType] = useState("calculator");
  const [aiTitle, setAiTitle] = useState("");
  const [aiDesc, setAiDesc] = useState("");
  const [aiResultLabel, setAiResultLabel] = useState("");
  const [aiFormula, setAiFormula] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiPreview, setAiPreview] = useState<{
    type: string;
    title: string;
    desc: string;
    resultLabel: string;
    formula?: string;
  } | null>(null);

  // useEffect(() => {
  //   if (!isLoaded) return;
  //   if (!isSignedIn) {
  //     router.push("/signin");
  //     return;
  //   }
  //   // Fetch user role from backend
  //   const fetchRole = async () => {
  //     try {
  //       const res = await axios.get("/api/user/role");
  //       setRole(res.data.role);
  //       if (res.data.role !== "admin") {
  //         router.push("/");
  //       }
  //     } catch {
  //       router.push("/");
  //     }
  //   };
  //   fetchRole();
  // }, [isLoaded, isSignedIn, router]);

  // if (role !== "admin") return null;

  const openCreate = () => {
    setModalOpen(true);
  };
  const openEdit = () => {
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
  };
  const handleDelete = (id: number) => {
    if (window.confirm("Delete this template?")) {
      setTemplates((prev) => prev.filter((tpl) => tpl.id !== id));
    }
  };
  // Upload modal (for file-based templates)
  const openUpload = () => {
    setUploadModalOpen(true);
  };
  const closeUpload = () => {
    setUploadModalOpen(false);
  };
  const handleUpload = () => {
    if (!aiPreview) return;
    setTemplates((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: aiPreview.title,
        type: magnetType,
        description: aiPreview.desc,
        file: null,
      },
    ]);
    setModalOpen(false);
  };
  // Mock LLM generation
  const handleGenerate = () => {
    setAiGenerating(true);
    setTimeout(() => {
      setAiPreview({
        type: magnetType,
        title: aiTitle || "Sample " + TEMPLATE_TYPES.find(t=>t.value===magnetType)?.label,
        desc: aiDesc || "This is a generated " + magnetType,
        resultLabel: aiResultLabel || "Result",
        formula: aiFormula || (magnetType === "calculator" ? "A * (1 + r/100)^t" : undefined),
      });
      setAiGenerating(false);
    }, 1200);
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white leading-tight">Admin Template Management</h1>
      </div>
      <div className="flex gap-3 mb-6">
        <button
          className="flex items-center gap-2 px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600"
          onClick={openCreate}
        >
          +&nbsp;&nbsp;New Template
        </button>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          onClick={openUpload}
        >
          <FileIcon className="w-6 h-6" /> Upload Template
        </button>
      </div>
      <ComponentCard title="Templates">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white">
                <TableCell isHeader className="pl-6 py-3 text-left font-semibold">Name</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Type</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Description</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">File</TableCell>
                <TableCell isHeader className="pr-6 py-3 text-left font-semibold">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {templates.map((tpl) => (
                <TableRow key={tpl.id} className="border-b border-gray-100 dark:border-gray-800">
                  <TableCell className="pl-6 py-4 text-theme-sm text-gray-800 dark:text-white/90">{tpl.name}</TableCell>
                  <TableCell className="px-6 py-4">
                    <Badge color="light" size="sm">
                      {TEMPLATE_TYPES.find(t=>t.value===tpl.type)?.label || tpl.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-6 py-4 text-theme-sm text-gray-500 dark:text-gray-400">{tpl.description}</TableCell>
                  <TableCell className="px-6 py-4 text-theme-xs text-gray-500 dark:text-gray-400">{tpl.file ? (tpl.file as File).name : "-"}</TableCell>
                  <TableCell className="pr-6 py-4">
                    <button
                      className="inline-flex items-center gap-1 text-brand-500 hover:underline mr-2"
                      onClick={openEdit}
                    >
                      <PencilIcon className="w-4 h-4" /> Edit
                    </button>
                    <button
                      className="inline-flex items-center gap-1 text-error-500 hover:underline"
                      onClick={() => handleDelete(tpl.id)}
                    >
                      <TrashBinIcon className="w-4 h-4" /> Delete
                    </button>
                  </TableCell>
                </TableRow>
              ))}
              {templates.length === 0 && (
                <TableRow>
                  <td colSpan={5} className="text-center py-6 text-gray-400">No templates found.</td>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </ComponentCard>
      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={closeModal} className="max-w-5xl w-full p-0">
        <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-gray-100 dark:divide-gray-800">
          {/* Left: AI Prompt & Form */}
          <div className="w-full md:w-1/2 p-8">
            <h2 className="text-xl font-semibold mb-2">AI Magnet Builder</h2>
            <p className="text-gray-500 text-theme-sm mb-4">Describe your lead magnet or select a style to get started.</p>
            <Label>Prompt</Label>
            <textarea
              className="w-full h-24 rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm bg-white dark:bg-gray-900 mb-4"
              value={aiPrompt}
              onChange={e => setAiPrompt(e.target.value)}
            />
            <Label>Magnet Style</Label>
            <select
              className="w-full h-11 rounded-lg border border-gray-200 dark:border-gray-800 px-4 mb-4 text-sm bg-white dark:bg-gray-900"
              value={magnetType}
              onChange={e => setMagnetType(e.target.value)}
            >
              {TEMPLATE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <Label>Title</Label>
            <Input
              name="aiTitle"
              placeholder="e.g. ROI Calculator"
              defaultValue={aiTitle}
              onChange={e => setAiTitle(e.target.value)}
              className="mb-4"
            />
            <Label>Description</Label>
            <TextArea
              placeholder="Describe your magnet"
              value={aiDesc}
              onChange={val => setAiDesc(val)}
              rows={2}
              className="mb-4"
            />
            <Label>Result Label</Label>
            <Input
              name="aiResultLabel"
              placeholder="e.g. Total Value"
              defaultValue={aiResultLabel}
              onChange={e => setAiResultLabel(e.target.value)}
              className="mb-4"
            />
            {magnetType === "calculator" && (
              <>
                <Label>Calculation Formula</Label>
                <TextArea
                  placeholder="e.g. Calculate compound growth over time"
                  value={aiFormula}
                  onChange={val => setAiFormula(val)}
                  rows={2}
                  className="mb-4"
                />
                <div className="text-xs text-gray-400 mb-4">Use field labels as variables (e.g., loanAmount, currentRate)</div>
              </>
            )}
            <button
              className="w-full h-11 rounded-lg bg-brand-500 text-white font-semibold mt-2 hover:bg-brand-600 transition"
              onClick={handleGenerate}
              disabled={aiGenerating}
            >
              {aiGenerating ? "Generating..." : "Generate"}
            </button>
          </div>
          {/* Right: Live Preview & Upload */}
          <div className="w-full md:w-1/2 p-8 bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center">
            <h2 className="text-xl font-semibold mb-4">Live Preview</h2>
            {!aiPreview && (
              <div className="text-gray-400 text-theme-sm">Fill out the form and click Generate to preview your magnet.</div>
            )}
            {aiPreview && (
              <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 mb-6">
                <h3 className="text-lg font-bold mb-1 text-brand-500 flex items-center gap-2">
                  {TEMPLATE_TYPES.find(t=>t.value===aiPreview.type)?.label}
                </h3>
                <div className="font-semibold text-gray-900 dark:text-white mb-1">{aiPreview.title}</div>
                <div className="text-gray-500 text-theme-sm mb-4">{aiPreview.desc}</div>
                <div className="text-theme-xs text-gray-400 mb-2">Result Label: <span className="text-gray-700 dark:text-white font-medium">{aiPreview.resultLabel}</span></div>
                {aiPreview.formula && (
                  <div className="text-theme-xs text-gray-400 mb-2">Formula: <span className="text-gray-700 dark:text-white font-medium">{aiPreview.formula}</span></div>
                )}
                <div className="mt-4">
                  <button
                    className="w-full h-11 rounded-lg bg-brand-500 text-white font-semibold hover:bg-brand-600 transition"
                    onClick={handleUpload}
                  >
                    Upload to Templates
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>
      {/* Upload Modal */}
      <Modal isOpen={uploadModalOpen} onClose={closeUpload} className="max-w-md w-full p-6">
        <h2 className="text-xl font-semibold mb-4">Upload Template</h2>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <Label htmlFor="upload-file">File</Label>
            <FileInput />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
              onClick={closeUpload}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-500 text-white hover:bg-brand-600"
            >
              Upload
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
} 