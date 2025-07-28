"use client";
import React, { useState } from "react";
import { DownloadIcon, MailIcon, MoreDotIcon } from "@/icons";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import axios from "axios";

const mockLeads = [
  {
    id: 1,
    name: "Sarah Johnson",
    email: "sarah.johnson@company.com",
    phone: "+1 (555) 123-4567",
    magnet: "Website Assessment Quiz",
    magnetTags: ["High Score", "Qualified"],
    score: "85%",
    source: "Organic Search",
    captured: "15/01/2024 21:30",
    status: "New",
  },
  {
    id: 2,
    name: "Michael Chen",
    email: "m.chen@startup.io",
    phone: "+1 (555) 234-5678",
    magnet: "ROI Calculator",
    magnetTags: ["High Value", "Enterprise"],
    score: "92%",
    source: "Social Media",
    captured: "15/01/2024 20:15",
    status: "Contacted",
  },
  {
    id: 3,
    name: "Emily Rodriguez",
    email: "emilyr@agency.com",
    phone: "",
    magnet: "Marketing Checklist",
    magnetTags: ["Agency"],
    score: "-",
    source: "Email Marketing",
    captured: "15/01/2024 19:45",
    status: "New",
  },
  {
    id: 4,
    name: "David Kim",
    email: "davidk@tachcorp.com",
    phone: "+1 (555) 345-6789",
    magnet: "Skills Assessment",
    magnetTags: ["Tech", "Qualified"],
    score: "78%",
    source: "Direct Traffic",
    captured: "15/01/2024 03:20",
    status: "Qualified",
  },
];

const statusBadge = (status: string) => {
  if (status === "New") return <Badge color="primary" size="sm">New</Badge>;
  if (status === "Contacted") return <Badge color="warning" size="sm">Contacted</Badge>;
  if (status === "Qualified") return <Badge color="success" size="sm">Qualified</Badge>;
  return <Badge color="light" size="sm">{status}</Badge>;
};

const tabs = [
  { label: "All Leads", count: 2847 },
  { label: "Today", count: 23 },
  { label: "This Week", count: 156 },
  { label: "This Month", count: 634 },
];

export default function LeadsPage() {
  const [activeTab, setActiveTab] = useState(0);
  const [search, setSearch] = useState("");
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
        console.log(res.data);
        setRole(res.data.role);
        if (res.data.role !== "user") {
          router.push("/");
        } else {
          setRole("user");
        }
      } catch {
        router.push("/");
      }
    };
    fetchRole();
  }, [isLoaded, isSignedIn, router]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1 text-gray-800 dark:text-white">Leads</h1>
      <div className="text-gray-500 mb-6">Manage and track your captured leads</div>
      <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
        <input
          type="text"
          placeholder="Search leads..."
          className="w-full md:w-96 h-11 rounded-lg border border-gray-200 dark:border-gray-800 px-4 text-sm bg-white dark:bg-gray-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none text-gray-800 dark:text-white"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 ml-auto">
          <Button variant="outline" startIcon={<MailIcon className="w-5 h-5" />}>Email All</Button>
          <Button variant="primary" startIcon={<DownloadIcon className="w-5 h-5" />}>Export CSV</Button>
        </div>
      </div>
      <div className="flex gap-2 mb-4">
        {tabs.map((tab, idx) => (
          <Button
            key={tab.label}
            variant={activeTab === idx ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab(idx)}
          >
            {tab.label} <span className="ml-1 text-xs font-normal">({tab.count})</span>
          </Button>
        ))}
      </div>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-0 overflow-x-auto">
        <div className="px-6 pt-6 pb-2">
          <div className="text-lg font-semibold mb-1 text-gray-800 dark:text-white">Lead List</div>
          <div className="text-gray-400 text-sm mb-4">All captured leads from your lead magnets</div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white">
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Contact</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Lead Magnet</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Score</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Source</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Captured</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Status</TableCell>
              <TableCell isHeader className="px-6 py-3 text-left font-semibold">Actions</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockLeads
              .filter(
                l =>
                  l.name.toLowerCase().includes(search.toLowerCase()) ||
                  l.email.toLowerCase().includes(search.toLowerCase()) ||
                  l.magnet.toLowerCase().includes(search.toLowerCase())
              )
              .map(lead => (
                <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                  <TableCell className="px-6 py-4 align-top min-w-[180px]">
                    <div className="font-semibold text-gray-900 dark:text-white">{lead.name}</div>
                    <div className="text-gray-500 text-xs">{lead.email}</div>
                    {lead.phone && <div className="text-gray-400 text-xs">{lead.phone}</div>}
                  </TableCell>
                  <TableCell className="px-6 py-4 align-top min-w-[180px]">
                    <div className="font-medium text-gray-800 dark:text-white mb-1">{lead.magnet}</div>
                    <div className="flex gap-1 flex-wrap">
                      {lead.magnetTags.map(tag => (
                        <Badge key={tag} color="light" size="sm">{tag}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-4 align-top">
                    {lead.score !== "-" ? (
                      <span className="font-semibold text-brand-500">{lead.score}</span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </TableCell>
                  <TableCell className="px-6 py-4 align-top">
                    <div className="font-medium text-gray-800 dark:text-white mb-1">{lead.source}</div>
                  </TableCell>
                  <TableCell className="px-6 py-4 align-top whitespace-nowrap">
                    <div className="font-medium text-gray-800 dark:text-white mb-1">{lead.captured}</div>
                  </TableCell>
                  <TableCell className="px-6 py-4 align-top">{statusBadge(lead.status)}</TableCell>
                  <TableCell className="px-6 py-4 align-top">
                    <Button variant="outline" size="sm" className="p-2 min-w-0"><MoreDotIcon className="w-5 h-5 text-gray-400" /></Button>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
} 