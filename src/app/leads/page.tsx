"use client";
import React, { useState } from "react";
import { DownloadIcon, MailIcon, MoreDotIcon, CalenderIcon } from "@/icons";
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
    // Contact info structure (newest)
    contactInfo?: {
      email?: string;
      name?: string;
      phone?: string;
      [key: string]: any;
    };
    // Multi-step form responses
    multiStepResponses?: Array<{
      stepId: string;
      fieldId: string;
      value: string | string[] | number;
      stepTitle: string;
      fieldLabel: string;
      fieldType: string;
      timestamp: string;
    }>;
    totalSteps?: number;
    completedSteps?: number;
    // Common fields
    formType?: string;
    formId?: string;
    formName?: string;
    timestamp?: string;
    // Magnet type information
    magnetType?: string;
    magnetTitle?: string;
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
  // Priority order for contact information:
  // 1. contactInfo (newest structure)
  // 2. inputs (legacy structure)
  // 3. rawInputs (fallback structure)
  
  let contactInfo = {
    name: "Anonymous",
    email: "No email",
    phone: undefined
  };
  
  console.log('🔍 Processing lead data for contact info:', {
    leadId: lead.id,
    hasContactInfo: !!lead.data.contactInfo,
    hasInputs: !!lead.data.inputs,
    hasRawInputs: !!lead.data.rawInputs,
    contactInfoData: lead.data.contactInfo,
    inputsData: lead.data.inputs,
    rawInputsData: lead.data.rawInputs
  });
  
  // First, try to get contact info from contactInfo field (newest structure)
  if (lead.data.contactInfo) {
    contactInfo = {
      name: lead.data.contactInfo.name || lead.data.contactInfo.fullName || contactInfo.name,
      email: lead.data.contactInfo.email || contactInfo.email,
      phone: lead.data.contactInfo.phone || lead.data.contactInfo.phoneNumber || contactInfo.phone
    };
    console.log('✅ Found contact info in contactInfo field:', contactInfo);
  }
  
  // Then, try to get from inputs field (legacy structure)
  if (lead.data.inputs) {
    contactInfo = {
      name: lead.data.inputs.name || lead.data.inputs.fullName || contactInfo.name,
      email: lead.data.inputs.email || contactInfo.email,
      phone: lead.data.inputs.phone || lead.data.inputs.phoneNumber || contactInfo.phone
    };
    console.log('✅ Found contact info in inputs field:', contactInfo);
  }
  
  // Finally, try to get from rawInputs field (fallback structure)
  if (lead.data.rawInputs) {
    contactInfo = {
      name: lead.data.rawInputs.name || lead.data.rawInputs.fullName || contactInfo.name,
      email: lead.data.rawInputs.email || contactInfo.email,
      phone: lead.data.rawInputs.phone || lead.data.rawInputs.phoneNumber || contactInfo.phone
    };
    console.log('✅ Found contact info in rawInputs field:', contactInfo);
  }
  
  // Clean up the data - remove "Anonymous" if we have a real name, remove "No email" if we have a real email
  if (contactInfo.name === "Anonymous" && (lead.data.contactInfo?.name || lead.data.inputs?.name || lead.data.rawInputs?.name)) {
    contactInfo.name = lead.data.contactInfo?.name || lead.data.inputs?.name || lead.data.rawInputs?.name || "Anonymous";
  }
  
  if (contactInfo.email === "No email" && (lead.data.contactInfo?.email || lead.data.inputs?.email || lead.data.rawInputs?.email)) {
    contactInfo.email = lead.data.contactInfo?.email || lead.data.inputs?.email || lead.data.rawInputs?.email || "No email";
  }
  
  console.log('🎯 Final extracted contact info:', contactInfo);
  return contactInfo;
};

// Helper function to format multi-step form responses for display
const formatMultiStepResponses = (lead: Lead) => {
  if (!lead.data.multiStepResponses || lead.data.formType !== 'multistep-form') {
    return null;
  }
  
  const responses = lead.data.multiStepResponses;
  const totalSteps = lead.data.totalSteps || 0;
  const completedSteps = lead.data.completedSteps || responses.length;
  
  return {
    responses,
    totalSteps,
    completedSteps,
    completionRate: totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0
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
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  
  // Date range state
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  
  // Date validation
  const isDateRangeValid = () => {
    if (!startDate || !endDate) return false;
    const start = new Date(startDate);
    const end = new Date(endDate);
    return start <= end;
  };
  
  // Get current date for max attribute
  const getCurrentDate = () => {
    return new Date().toISOString().split('T')[0];
  };
  
  // Open detail modal function
  const openDetailModal = (lead: Lead) => {
    setSelectedLead(lead);
    setDetailModalOpen(true);
  };

  // Download files function
  const downloadFiles = (lead: Lead) => {
    if (!lead.data.questionAnswers) return;
    
    const fileAnswers = lead.data.questionAnswers.filter((qa: any) => qa.questionType === 'file');
    
    fileAnswers.forEach((fileAnswer: any) => {
      try {
        // Check if we have base64 data
        if (fileAnswer.answer && fileAnswer.answer.data) {
          // Convert base64 to blob and download
          const base64Data = fileAnswer.answer.data;
          const byteCharacters = atob(base64Data.split(',')[1]);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: fileAnswer.answer.type });
          
          // Create download link
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = fileAnswer.answer.name;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        } else {
          // Fallback: create a text file with file info
          const fileInfo = `File: ${fileAnswer.answer?.name || 'Unknown'}\nSize: ${fileAnswer.answer?.type || 'Unknown'}\nUploaded: ${new Date().toISOString()}`;
          const blob = new Blob([fileInfo], { type: 'text/plain' });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${fileAnswer.answer?.name || 'file'}_info.txt`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        }
      } catch (error) {
        console.error('Error downloading file:', error);
        alert('Error downloading file. Please try again.');
      }
    });
  };

  // Download single file function
  const downloadSingleFile = (fileAnswer: any) => {
    try {
      // Check if we have base64 data
      if (fileAnswer && fileAnswer.data) {
        // Convert base64 to blob and download
        const base64Data = fileAnswer.data;
        const byteCharacters = atob(base64Data.split(',')[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: fileAnswer.type });
        
        // Create download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileAnswer.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      } else {
        // Fallback: create a text file with file info
        const fileInfo = `File: ${fileAnswer?.name || 'Unknown'}\nSize: ${fileAnswer?.size || 'Unknown'} bytes\nType: ${fileAnswer?.type || 'Unknown'}\nUploaded: ${new Date().toISOString()}`;
        const blob = new Blob([fileInfo], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${fileAnswer?.name || 'file'}_info.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Error downloading file. Please try again.');
    }
  };

  // CSV Export function
  const exportToCSV = async () => {
    try {
      // Determine the period based on active tab
      let period = "all";
      if (activeTab === 1) period = "today";
      else if (activeTab === 2) period = "week";
      else if (activeTab === 3) period = "month";
      
      // Build the API URL with parameters
      let apiUrl = `/api/leads?page=1&limit=10000&search=${debouncedSearch}&period=${period}`;
      
      // Add date range parameters if dates are set
      if (startDate && endDate && isDateRangeValid()) {
        apiUrl += `&startDate=${startDate}&endDate=${endDate}`;
      }
      
      // Fetch all leads for the selected period (no pagination)
      const response = await axios.get(apiUrl);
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
        "Magnet Type",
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
          lead.data.magnetType ? lead.data.magnetType.charAt(0).toUpperCase() + lead.data.magnetType.slice(1) : "Unknown",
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
      
      // Generate filename based on period and date range
      let filename = "leads";
      if (period === "today") filename += "_today";
      else if (period === "week") filename += "_this_week";
      else if (period === "month") filename += "_this_month";
      if (startDate && endDate && isDateRangeValid()) {
        filename += `_${startDate}_to_${endDate}`;
      }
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
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
        }
        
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
        
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
        }
        
        // Determine the period based on active tab
        let period = "all";
        if (activeTab === 1) period = "today";
        else if (activeTab === 2) period = "week";
        else if (activeTab === 3) period = "month";
        
        // Build the API URL with parameters
        let apiUrl = `/api/leads?page=${currentPage}&limit=${pageSize}&search=${debouncedSearch}&period=${period}`;
        
        // Add date range parameters if dates are set
        if (startDate && endDate && isDateRangeValid()) {
          apiUrl += `&startDate=${startDate}&endDate=${endDate}`;
          console.log('🔍 Date filter active:', { startDate, endDate });
        } else {
          console.log('🔍 No date filter:', { startDate, endDate, isValid: isDateRangeValid() });
        }
        
        console.log('🔍 Fetching leads with URL:', apiUrl);
        const response = await axios.get(apiUrl);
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
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
        }
        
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
  }, [isSignedIn, role, currentPage, pageSize, debouncedSearch, activeTab, startDate, endDate]);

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
        
        {/* Date Range Selector - Inline with tabs */}
        <div className="flex items-center gap-2 ml-4">
          <div className="relative">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                console.log('Start date changed:', e.target.value);
                setStartDate(e.target.value);
              }}
              max={endDate || getCurrentDate()}
              className="px-3 py-3 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none cursor-pointer hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
              placeholder="Start Date"
            />
          </div>
          <span className="text-gray-400">to</span>
          <div className="relative">
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                console.log('End date changed:', e.target.value);
                setEndDate(e.target.value);
              }}
              min={startDate}
              max={getCurrentDate()}
              className="px-3 py-3 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:focus:ring-brand-900 outline-none cursor-pointer hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
              placeholder="End Date"
            />
          </div>
          {/* Date Filter Status */}
          {/* {startDate && endDate && isDateRangeValid() && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900 px-2 py-1 rounded">
                Filter: {startDate} to {endDate} ({leads.length} results)
              </span>
              <button
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                }}
                className="text-xs text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
              >
                ✕ Clear
              </button>
            </div>
          )} */}
        </div>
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
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Magnet Type</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Detail</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Captured</TableCell>
                <TableCell isHeader className="px-6 py-3 text-left font-semibold">Status</TableCell>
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
                    <TableCell className="px-6 py-4 align-middle min-w-[120px]">
                      <Badge 
                        color={lead.data.magnetType === 'calculator' ? 'primary' : 
                               lead.data.magnetType === 'quiz' ? 'warning' : 
                               lead.data.magnetType === 'assessment' ? 'success' : 
                               lead.data.magnetType === 'checklist' ? 'info' : 
                               lead.data.magnetType === 'multistep-form' ? 'info' : 'light'} 
                        size="sm"
                      >
                        {lead.data.magnetType ? lead.data.magnetType.charAt(0).toUpperCase() + lead.data.magnetType.slice(1) : 'Unknown'}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-6 py-4 align-top min-w-[120px]">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => openDetailModal(lead)}
                        className="flex items-center gap-2 px-3 py-2"
                      >
                        <span className="text-sm">📋</span>
                        <span className="text-xs font-medium">
                          {lead.data.questionAnswers && lead.data.questionAnswers.length > 0 
                            ? `${lead.data.questionAnswers.length} responses`
                            : 'View details'
                          }
                        </span>
                      </Button>
                    </TableCell>
                    <TableCell className="px-6 py-4 align-top whitespace-nowrap">
                      <div className="font-medium text-gray-800 dark:text-white mb-1">
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-gray-400 text-xs">
                        {new Date(lead.createdAt).toLocaleTimeString()}
                      </div>
                    </TableCell>
                    <TableCell className="px-6 py-4 align-middle">
                      <Badge color="success" size="sm">New</Badge>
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

        {/* Detail Modal */}
        {detailModalOpen && selectedLead && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Lead Details
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">
                    {selectedLead.magnet?.name || `Magnet ${selectedLead.magnetId.substring(0, 8)}...`}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDetailModalOpen(false)}
                  className="p-2"
                >
                  ✕
                </Button>
              </div>

              {/* Modal Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Column - Contact Info */}
                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                        👤 Contact Information
                      </h3>
                      {(() => {
                        const contactInfo = getLeadContactInfo(selectedLead);
                        return (
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span className="text-gray-600 dark:text-gray-400">Name:</span>
                              <span className="font-medium text-gray-900 dark:text-white">{contactInfo.name}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600 dark:text-gray-400">Email:</span>
                              <span className="font-medium text-gray-900 dark:text-white">{contactInfo.email}</span>
                            </div>
                            {contactInfo.phone && (
                              <div className="flex justify-between">
                                <span className="text-gray-600 dark:text-gray-400">Phone:</span>
                                <span className="font-medium text-gray-900 dark:text-white">{contactInfo.phone}</span>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                        📊 Lead Information
                      </h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">Magnet Type:</span>
                          <Badge 
                            color={selectedLead.data.magnetType === 'calculator' ? 'primary' : 
                                   selectedLead.data.magnetType === 'quiz' ? 'warning' : 
                                   selectedLead.data.magnetType === 'assessment' ? 'success' : 
                                   selectedLead.data.magnetType === 'checklist' ? 'info' : 
                                   selectedLead.data.magnetType === 'multistep-form' ? 'info' : 'light'} 
                            size="sm"
                          >
                            {selectedLead.data.magnetType ? selectedLead.data.magnetType.charAt(0).toUpperCase() + selectedLead.data.magnetType.slice(1) : 'Unknown'}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">Form:</span>
                          <span className="font-medium text-gray-900 dark:text-white">{selectedLead.data.formName || 'Default Form'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">Captured:</span>
                          <span className="font-medium text-gray-900 dark:text-white">
                            {new Date(selectedLead.createdAt).toLocaleDateString()} at {new Date(selectedLead.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column - User Responses */}
                  <div className="space-y-4">
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                        💬 User Responses
                      </h3>
                      {selectedLead.data.questionAnswers && selectedLead.data.questionAnswers.length > 0 ? (
                        <div className="space-y-3">
                          {selectedLead.data.questionAnswers.map((qa, index) => (
                            <div key={index} className="border-l-4 border-brand-500 pl-3">
                              <div className="font-medium text-gray-900 dark:text-white text-sm mb-1">
                                {qa.question}
                              </div>
                              <div className="text-gray-600 dark:text-gray-400 text-sm">
                                {qa.questionType === 'file' && qa.answer && typeof qa.answer === 'object' ? (
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                      <span>📄 {qa.answer.name}</span>
                                      <span className="text-xs opacity-75">
                                        ({(qa.answer.size / 1024 / 1024).toFixed(2)} MB)
                                      </span>
                                    </div>
                                    {qa.answer.data && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => downloadSingleFile(qa.answer)}
                                        className="flex items-center gap-1 px-2 py-1 text-xs"
                                      >
                                        <span className="text-sm">📥</span>
                                        Download
                                      </Button>
                                    )}
                                  </div>
                                ) : (
                                  Array.isArray(qa.answer) ? qa.answer.join(', ') : String(qa.answer)
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : selectedLead.data.rawInputs ? (
                        <div className="space-y-3">
                          {Object.entries(selectedLead.data.rawInputs).map(([key, value]) => {
                            // Skip contact info fields as they're shown above
                            if (['name', 'email', 'phone', 'fullName', 'phoneNumber'].includes(key)) return null;
                            
                            return (
                              <div key={key} className="border-l-4 border-brand-500 pl-3">
                                <div className="font-medium text-gray-900 dark:text-white text-sm mb-1 capitalize">
                                  {key.replace(/_/g, ' ')}
                                </div>
                                <div className="text-gray-600 dark:text-gray-400 text-sm">
                                  {Array.isArray(value) ? value.join(', ') : String(value)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-gray-500 dark:text-gray-400 text-sm">
                          No responses recorded for this lead.
                        </div>
                      )}
                    </div>
                    
                    {/* Multi-Step Form Responses */}
                    {selectedLead.data.formType === 'multistep-form' && selectedLead.data.multiStepResponses && (
                      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                          📝 Multi-Step Form Responses
                        </h3>
                        <div className="space-y-3">
                          <div className="flex items-center gap-4 mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                                {selectedLead.data.completedSteps || 0}
                              </div>
                              <div className="text-xs text-blue-600 dark:text-blue-400">Steps Completed</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                                {selectedLead.data.totalSteps || 0}
                              </div>
                              <div className="text-xs text-green-600 dark:text-green-400">Total Steps</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                                {selectedLead.data.totalSteps && selectedLead.data.completedSteps 
                                  ? Math.round((selectedLead.data.completedSteps / selectedLead.data.totalSteps) * 100) 
                                  : 0}%
                              </div>
                              <div className="text-xs text-purple-600 dark:text-purple-400">Completion Rate</div>
                            </div>
                          </div>
                          
                          {selectedLead.data.multiStepResponses.map((response, index) => (
                            <div key={index} className="border-l-4 border-purple-500 pl-3">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-1 rounded">
                                  {response.stepTitle}
                                </span>
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {response.fieldType}
                                </span>
                              </div>
                              <div className="font-medium text-gray-900 dark:text-white text-sm mb-1">
                                {response.fieldLabel}
                              </div>
                              <div className="text-gray-600 dark:text-gray-400 text-sm">
                                {Array.isArray(response.value) ? response.value.join(', ') : String(response.value)}
                              </div>
                              <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                {new Date(response.timestamp).toLocaleTimeString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <Button
                  variant="outline"
                  onClick={() => setDetailModalOpen(false)}
                >
                  Close
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    // Here you could add export functionality or other actions
                    setDetailModalOpen(false);
                  }}
                >
                  OK
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 