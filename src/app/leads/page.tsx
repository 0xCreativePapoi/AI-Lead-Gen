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

interface Lead {
  id: string;
  magnetId: string;
  userId: string | null;
  data: {
    // Legacy structure (for backward compatibility)
    inputs?: {
      email?: string;
      name?: string;
      phone?: string;
      [key: string]: any;
    };
    // New structure
    questionAnswers?: Array<{
      question: string;
      answer: any;
      questionType: string;
      options?: string[];
    }>;
    rawInputs?: Record<string, any>;
    // Common fields
    formType?: string;
    formId?: string;
    formName?: string;
    timestamp?: string;
  };
  createdAt: string;
  magnet?: {
    id: string;
    name: string;
  };
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

// Helper function to extract contact information from lead data
const getLeadContactInfo = (lead: Lead) => {
  // Try to get contact info from new structure first
  if (lead.data.rawInputs) {
    return {
      name: lead.data.rawInputs.name || lead.data.rawInputs.fullName || "Anonymous",
      email: lead.data.rawInputs.email || "No email",
      phone: lead.data.rawInputs.phone || lead.data.rawInputs.phoneNumber
    };
  }
  
  // Fallback to legacy structure
  if (lead.data.inputs) {
    return {
      name: lead.data.inputs.name || "Anonymous",
      email: lead.data.inputs.email || "No email",
      phone: lead.data.inputs.phone
    };
  }
  
  // Default fallback
  return {
    name: "Anonymous",
    email: "No email",
    phone: undefined
  };
};

const statusBadge = (status: string) => {
  if (status === "New") return <Badge color="primary" size="sm">New</Badge>;
  if (status === "Contacted") return <Badge color="warning" size="sm">Contacted</Badge>;
  if (status === "Qualified") return <Badge color="success" size="sm">Qualified</Badge>;
  return <Badge color="light" size="sm">{status}</Badge>;
};

const getTabs = (leadCounts: { all: number; today: number; week: number; month: number }) => {
  return [
    { label: "All Leads", count: leadCounts.all },
    { label: "Today", count: leadCounts.today },
    { label: "This Week", count: leadCounts.week },
    { label: "This Month", count: leadCounts.month },
  ];
};

export default function LeadsPage() {
  const [activeTab, setActiveTab] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLeads, setTotalLeads] = useState(0);
  const [leadCounts, setLeadCounts] = useState({
    all: 0,
    today: 0,
    week: 0,
    month: 0
  });
  const [pageSize] = useState(10);
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);

  // CSV Export function
  const exportToCSV = async () => {
    try {
      // Determine the period based on active tab
      let period = "all";
      if (activeTab === 1) period = "today";
      else if (activeTab === 2) period = "week";
      else if (activeTab === 3) period = "month";
      
      // Fetch all leads for the selected period (no pagination)
      const response = await axios.get(`/api/leads?page=1&limit=10000&search=${debouncedSearch}&period=${period}`);
      const allLeads = response.data.leads || [];
      
      if (allLeads.length === 0) {
        alert("No leads to export for the selected period.");
        return;
      }
      
      // Prepare CSV data
      const csvHeaders = [
        "Name",
        "Email", 
        "Phone",
        "Lead Magnet",
        "Form Type",
        "Captured Date",
        "Status"
      ];
      
      const csvData = allLeads.map((lead: Lead) => {
        const contactInfo = getLeadContactInfo(lead);
        return [
          contactInfo.name,
          contactInfo.email,
          contactInfo.phone || "",
          lead.magnet?.name || `Magnet ${lead.magnetId.substring(0, 8)}...`,
          lead.data.formType || "lead_capture",
          new Date(lead.createdAt).toLocaleDateString(),
          "New" // Default status
        ];
      });
      
      // Create CSV content
      const csvContent = [
        csvHeaders.join(","),
        ...csvData.map((row: string[]) => row.map((field: string) => `"${field}"`).join(","))
      ].join("\n");
      
      // Create and download CSV file
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      
      // Generate filename based on period
      let filename = "leads";
      if (period === "today") filename += "_today";
      else if (period === "week") filename += "_this_week";
      else if (period === "month") filename += "_this_month";
      filename += `_${new Date().toISOString().split('T')[0]}.csv`;
      
      link.setAttribute("href", url);
      link.setAttribute("download", filename);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up
      URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error("Error exporting CSV:", error);
      alert("Failed to export CSV. Please try again.");
    }
  };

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

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1); // Reset to first page when searching
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const fetchLeads = async () => {
      try {
        setLoading(true);
        
        // Determine the period based on active tab
        let period = "all";
        if (activeTab === 1) period = "today";
        else if (activeTab === 2) period = "week";
        else if (activeTab === 3) period = "month";
        
        const response = await axios.get(`/api/leads?page=${currentPage}&limit=${pageSize}&search=${debouncedSearch}&period=${period}`);
        setLeads(response.data.leads || []);
        setTotalLeads(response.data.total || 0);
        setTotalPages(Math.ceil((response.data.total || 0) / pageSize));
      } catch (error) {
        console.error("Error fetching leads:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchLeadCounts = async () => {
      try {
        const response = await axios.put('/api/leads');
        setLeadCounts(response.data);
      } catch (error) {
        console.error("Error fetching lead counts:", error);
      }
    };

    if (isSignedIn && role === "user") {
      fetchLeads();
      fetchLeadCounts();
    }
  }, [isSignedIn, role, currentPage, pageSize, debouncedSearch, activeTab]);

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
          {/* <Button variant="outline" startIcon={<MailIcon className="w-6 h-5" />}>Email All</Button> */}
          <Button variant="primary" startIcon={<DownloadIcon className="w-6 h-5" />} onClick={exportToCSV}>Export CSV</Button>
        </div>
      </div>
      <div className="flex gap-2 mb-4">
        {getTabs(leadCounts).map((tab, idx) => (
          <Button
            key={tab.label}
            variant={activeTab === idx ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setActiveTab(idx);
              setCurrentPage(1); // Reset to first page when switching tabs
            }}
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
        {loading ? (
          <div className="px-6 py-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading leads...</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white">
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Contact</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Lead Magnet</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Responses</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Form Type</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Captured</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Status</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead: Lead) => (
                  <TableRow key={lead.id} className="border-b border-gray-100 dark:border-gray-800">
                    <TableCell className="px-6 py-4 align-top min-w-[180px]">
                      {(() => {
                        const contactInfo = getLeadContactInfo(lead);
                        return (
                          <>
                            <div className="font-semibold text-gray-900 dark:text-white">
                              {contactInfo.name}
                            </div>
                            <div className="text-gray-500 text-xs">{contactInfo.email}</div>
                            {contactInfo.phone && (
                              <div className="text-gray-400 text-xs">{contactInfo.phone}</div>
                            )}
                          </>
                        );
                      })()}
                    </TableCell>
                    <TableCell className="px-6 py-4 align-top min-w-[180px]">
                      <div className="font-medium text-gray-800 dark:text-white mb-1">
                        {lead.magnet?.name || `Magnet ${lead.magnetId.substring(0, 8)}...`}
                      </div>
                      <div className="flex gap-1 flex-wrap">
                        <Badge color="light" size="sm">
                          {lead.data.formType || "lead_capture"}
                        </Badge>
                        {lead.data.formName && (
                          <Badge color="primary" size="sm">{lead.data.formName}</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-6 py-4 align-top min-w-[200px]">
                      {lead.data.questionAnswers && lead.data.questionAnswers.length > 0 ? (
                        <div className="space-y-1">
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            {lead.data.questionAnswers.length} response{lead.data.questionAnswers.length !== 1 ? 's' : ''}
                          </div>
                          {lead.data.questionAnswers.slice(0, 2).map((qa, index) => (
                            <div key={index} className="text-xs">
                              <span className="font-medium text-gray-700 dark:text-gray-300">
                                {qa.question.length > 30 ? qa.question.substring(0, 30) + '...' : qa.question}:
                              </span>
                              <span className="text-gray-600 dark:text-gray-400 ml-1">
                                {typeof qa.answer === 'string' && qa.answer.length > 20 
                                  ? qa.answer.substring(0, 20) + '...' 
                                  : String(qa.answer)}
                              </span>
                            </div>
                          ))}
                          {lead.data.questionAnswers.length > 2 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              +{lead.data.questionAnswers.length - 2} more...
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-500">No responses</span>
                      )}
                    </TableCell>
                    <TableCell className="px-6 py-4 align-top">
                      <span className="font-medium text-gray-800 dark:text-white">
                        {lead.data.formType || "lead_capture"}
                      </span>
                    </TableCell>
                    <TableCell className="px-6 py-4 align-top whitespace-nowrap">
                      <div className="font-medium text-gray-800 dark:text-white mb-1">
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-gray-400 text-xs">
                        {new Date(lead.createdAt).toLocaleTimeString()}
                      </div>
                    </TableCell>
                    <TableCell className="px-6 py-4 align-top">
                      <Badge color="success" size="sm">New</Badge>
                    </TableCell>
                    <TableCell className="px-6 py-4 align-top">
                      <Button variant="outline" size="sm" className="p-2 min-w-0">
                        <MoreDotIcon className="w-5 h-5 text-gray-400" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        )}
        
        {/* Pagination Controls */}
        {!loading && leads.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalLeads)} of {totalLeads} leads
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                
                {/* Page Numbers */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "primary" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(pageNum)}
                        className="w-8 h-8 p-0"
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 