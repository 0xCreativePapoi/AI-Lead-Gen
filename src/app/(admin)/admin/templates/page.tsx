"use client"

import React, { useState } from "react";
import ComponentCard from "@/components/common/ComponentCard";
import { Modal } from "@/components/ui/modal";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Select from "@/components/form/Select";
import FileInput from "@/components/form/input/FileInput";
import Label from "@/components/form/Label";
import {
  PlusIcon,
  PencilIcon,
  TrashBinIcon,
  FileIcon,
} from "@/icons";

const TEMPLATE_TYPES = [
  { value: "calculator", label: "Calculator" },
  { value: "quiz", label: "Quiz/Assessment" },
  { value: "poll", label: "Poll/Survey" },
  { value: "document", label: "Document" },
  { value: "interactive", label: "Interactive Tool" },
];

// Add types for template and form
interface Template {
  id: number;
  name: string;
  type: string;
  description: string;
  file: File | null;
}

interface FormState {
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
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>({
    name: "",
    type: "",
    description: "",
    file: null,
  });
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const openCreate = () => {
    setEditId(null);
    setForm({ name: "", type: "", description: "", file: null });
    setModalOpen(true);
  };
  const openEdit = (tpl: Template) => {
    setEditId(tpl.id);
    setForm({
      name: tpl.name,
      type: tpl.type,
      description: tpl.description,
      file: tpl.file || null,
    });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setForm({ name: "", type: "", description: "", file: null });
    setEditId(null);
  };
  const handleFormChange = (field: keyof FormState, value: string | File | null) => {
    setForm((f) => ({ ...f, [field]: value }));
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, file: e.target.files ? e.target.files[0] : null }));
  };
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name || !form.type) return;
    if (editId) {
      setTemplates((prev) =>
        prev.map((tpl) =>
          tpl.id === editId ? { ...tpl, ...form, id: editId } : tpl
        )
      );
    } else {
      setTemplates((prev) => [
        ...prev,
        { ...form, id: Date.now() },
      ]);
    }
    closeModal();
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
  const handleUpload = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // For demo, just close modal
    closeUpload();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4 flex items-center gap-2">
        <FileIcon className="w-7 h-7 text-brand-500" /> Admin Template Management
      </h1>
      <div className="flex gap-3 mb-6">
        <button
          className="flex items-center gap-2 px-4 py-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600"
          onClick={openCreate}
        >
          <PlusIcon className="w-5 h-5" /> New Template
        </button>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          onClick={openUpload}
        >
          <FileIcon className="w-5 h-5" /> Upload Template
        </button>
      </div>
      <ComponentCard title="Templates">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800">
                <th className="px-4 py-2 text-left font-semibold">Name</th>
                <th className="px-4 py-2 text-left font-semibold">Type</th>
                <th className="px-4 py-2 text-left font-semibold">Description</th>
                <th className="px-4 py-2 text-left font-semibold">File</th>
                <th className="px-4 py-2 text-left font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((tpl) => (
                <tr key={tpl.id} className="border-b border-gray-100 dark:border-gray-800">
                  <td className="px-4 py-2">{tpl.name}</td>
                  <td className="px-4 py-2 capitalize">{TEMPLATE_TYPES.find(t=>t.value===tpl.type)?.label || tpl.type}</td>
                  <td className="px-4 py-2">{tpl.description}</td>
                  <td className="px-4 py-2">{tpl.file ? (tpl.file as File).name : "-"}</td>
                  <td className="px-4 py-2">
                    <button
                      className="inline-flex items-center gap-1 text-brand-500 hover:underline mr-2"
                      onClick={() => openEdit(tpl)}
                    >
                      <PencilIcon className="w-4 h-4" /> Edit
                    </button>
                    <button
                      className="inline-flex items-center gap-1 text-error-500 hover:underline"
                      onClick={() => handleDelete(tpl.id)}
                    >
                      <TrashBinIcon className="w-4 h-4" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
              {templates.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-gray-400">No templates found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ComponentCard>
      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={closeModal} className="max-w-lg w-full p-6">
        <h2 className="text-xl font-semibold mb-4">{editId ? "Edit" : "New"} Template</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input
              name="name"
              placeholder="Template name"
              defaultValue={form.name}
              onChange={e => handleFormChange("name", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="type">Type</Label>
            <Select
              options={TEMPLATE_TYPES}
              placeholder="Select type"
              onChange={val => handleFormChange("type", val)}
              defaultValue={form.type}
            />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <TextArea
              placeholder="Template description"
              value={form.description}
              onChange={val => handleFormChange("description", val)}
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="file">File (optional)</Label>
            <FileInput onChange={handleFileChange} />
            {form.file && <div className="text-xs mt-1">{(form.file as File).name}</div>}
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
              onClick={closeModal}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-brand-500 text-white hover:bg-brand-600"
            >
              {editId ? "Save Changes" : "Create"}
            </button>
          </div>
        </form>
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