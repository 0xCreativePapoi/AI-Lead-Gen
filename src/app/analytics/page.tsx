"use client";

import React from "react";
import Button from "@/components/ui/button/Button";
import { CalenderIcon, DownloadIcon } from "@/icons";
import dynamic from "next/dynamic";
const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import axios from "axios";

const StatisticsChart = dynamic(() => import("@/components/ecommerce/StatisticsChart"), { ssr: false });
const MonthlySalesChart = dynamic(() => import("@/components/ecommerce/MonthlySalesChart"), { ssr: false });

// Leads per Day Chart Component
const LeadsPerDayChart = ({ leadStats, timeRange }: { leadStats: any; timeRange: number }) => {
  const [chartData, setChartData] = useState({
    series: [{
      name: 'Leads',
      data: Array(timeRange).fill(0)
    }],
    options: {
      chart: {
        type: 'line' as const,
        fontFamily: "Outfit, sans-serif",
        toolbar: {
          show: false,
        },
        zoom: {
          enabled: false,
        },
      },
      colors: ['#2979FF'],
      dataLabels: {
        enabled: false,
      },
      stroke: {
        curve: 'smooth' as const,
        width: 3,
      },
      grid: {
        borderColor: '#E2E8F0',
        strokeDashArray: 5,
        xaxis: {
          lines: {
            show: true,
          },
        },
        yaxis: {
          lines: {
            show: true,
          },
        },
      },
      xaxis: {
        categories: Array.from({ length: timeRange }, (_, i) => {
          const date = new Date();
          date.setDate(date.getDate() - (timeRange - 1 - i));
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }),
        labels: {
          style: {
            colors: '#64748B',
            fontSize: '12px',
          },
        },
        axisBorder: {
          show: false,
        },
        axisTicks: {
          show: false,
        },
      },
      yaxis: {
        labels: {
          style: {
            colors: '#64748B',
            fontSize: '12px',
          },
        },
        min: 0,
      },
      tooltip: {
        theme: 'light',
        style: {
          fontSize: '12px',
        },
        y: {
          formatter: (val: number) => `${val} leads`,
          title: {
            formatter: () => 'Leads: '
          }
        },
      },
      legend: {
        show: false,
      },
    },
  });

  // Fetch daily lead data
  useEffect(() => {
    const fetchDailyLeads = async () => {
      try {
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
        }
        
        const response = await axios.patch(`/api/leads?period=${timeRange}`);
        const dailyData = response.data.dailyCounts || [];
        
        if (dailyData.length > 0) {
          // Extract the count values and format dates for display
          const chartData = dailyData.map((item: any) => item.count);
          const dateLabels = dailyData.map((item: any) => {
            const date = new Date(item.date);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          });
          
          setChartData(prev => ({
            ...prev,
            series: [{
              name: 'Leads',
              data: chartData
            }],
            options: {
              ...prev.options,
              xaxis: {
                ...prev.options.xaxis,
                categories: dateLabels
              }
            }
          }));
        }
      } catch (error) {
        console.error("Error fetching daily leads:", error);
        // Keep initial zeroed chart when API fails
      }
    };

    if (leadStats.total > 0) {
      fetchDailyLeads();
    }
  }, [leadStats.total, timeRange]);

  return (
    <ReactApexChart
      options={chartData.options}
      series={chartData.series}
      type="line"
      height={300}
    />
  );
};

// Leads per Magnet Chart Component
const LeadsPerMagnetChart = () => {
  const [chartData, setChartData] = useState<{
    series: Array<{ name: string; data: number[] }>;
    options: any;
  }>({
    series: [{ name: 'Leads', data: [] }],
    options: {
      chart: { type: 'bar' as const, fontFamily: "Outfit, sans-serif", toolbar: { show: false }, zoom: { enabled: false } },
      colors: ['#10B981'],
      plotOptions: { bar: { horizontal: false, columnWidth: '70%', endingShape: 'rounded', borderRadius: 4 } },
      grid: { borderColor: '#E5E7EB', strokeDashArray: 5, xaxis: { lines: { show: true } }, yaxis: { lines: { show: true } } },
      xaxis: { categories: [], labels: { style: { colors: '#6B7280', fontSize: '12px' }, rotate: -45, rotateAlways: false }, axisBorder: { show: false }, axisTicks: { show: false } },
      yaxis: { labels: { style: { colors: '#6B7280', fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
      tooltip: { theme: 'light', style: { fontSize: '12px' }, y: { formatter: (val: number) => `${val} leads`, title: { formatter: () => 'Leads: ' } } },
      legend: { show: false }
    }
  });

  // Fetch leads per magnet data
  useEffect(() => {
    const fetchLeadsPerMagnet = async () => {
      try {
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
        }
        
        // Get leads with magnet information (same as leads page)
        const leadsResponse = await axios.get('/api/leads?page=1&limit=1000');
        const leads = leadsResponse.data.leads || [];
        
        // Group leads by magnet and count them
        const leadsByMagnet: { [key: string]: { name: string; count: number } } = {};
        
        leads.forEach((lead: any) => {
          if (lead.magnetId) {
            const magnetName = lead.magnet?.name || `Magnet ${lead.magnetId.substring(0, 8)}...`;
            
            if (!leadsByMagnet[lead.magnetId]) {
              leadsByMagnet[lead.magnetId] = { name: magnetName, count: 0 };
            }
            leadsByMagnet[lead.magnetId].count += 1;
          }
        });
        
        // Convert to arrays for the chart
        const magnetNames: string[] = [];
        const leadCounts: number[] = [];
        
        Object.values(leadsByMagnet).forEach((magnetData) => {
          magnetNames.push(magnetData.name);
          leadCounts.push(magnetData.count);
        });
        
        // Always set chart data, even with 0 values for new users
        setChartData(prev => ({
          ...prev,
          series: [{ name: 'Leads', data: leadCounts }],
          options: {
            ...prev.options,
            xaxis: {
              ...prev.options.xaxis,
              categories: magnetNames
            }
          }
        }));
      } catch (error) {
        // Keep default empty chart on error
        console.error("Error fetching leads per magnet:", error);
      }
    };

    fetchLeadsPerMagnet();
  }, []);

  return (
    <div className="w-full">
      <ReactApexChart
        options={chartData.options}
        series={chartData.series}
        type="bar"
        height={220}
        width="100%"
      />
    </div>
  );
};

// Lead Magnets Donut Chart Component
const LeadMagnetsDonutChart = () => {
  const [chartData, setChartData] = useState<{
    series: number[];
    options: any;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch real lead magnet data
  useEffect(() => {
    const fetchLeadMagnetsData = async () => {
      try {
        setLoading(true);
        
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
        }
        
        // Get leads with magnet information (same as leads page)
        const leadsResponse = await axios.get('/api/leads?page=1&limit=1000');
        const leads = leadsResponse.data.leads || [];
        
        // Group leads by magnet and count them
        const leadsByMagnet: { [key: string]: { name: string; count: number } } = {};
        
        leads.forEach((lead: any) => {
          if (lead.magnetId) {
            const magnetName = lead.magnet?.name || `Magnet ${lead.magnetId.substring(0, 8)}...`;
            
            if (!leadsByMagnet[lead.magnetId]) {
              leadsByMagnet[lead.magnetId] = { name: magnetName, count: 0 };
            }
            leadsByMagnet[lead.magnetId].count += 1;
          }
        });
        
        // Convert to arrays for the chart
        const magnetNames: string[] = [];
        const leadCounts: number[] = [];
        
        Object.values(leadsByMagnet).forEach((magnetData) => {
          magnetNames.push(magnetData.name);
          leadCounts.push(magnetData.count);
        });
        
        console.log('Donut chart - Magnet names:', magnetNames);
        console.log('Donut chart - Lead counts:', leadCounts);
        
        // Only update if we have valid data
        if (magnetNames.length > 0 && leadCounts.length > 0) {
          setChartData({
            series: leadCounts,
            options: {
              chart: {
                type: 'donut' as const,
                fontFamily: "Outfit, sans-serif",
              },
              labels: magnetNames,
              colors: ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316'].slice(0, magnetNames.length),
              legend: {
                show: false,
              },
              dataLabels: {
                enabled: false,
              },
              stroke: {
                show: true,
                width: 2,
                colors: ["#fff"],
              },
              plotOptions: {
                pie: {
                  donut: {
                    size: "70%",
                  },
                },
              },
              tooltip: {
                y: {
                  formatter: (val: number) => `${val} leads`,
                },
              },
            }
          });
        } else {
          console.log('No leads data found for donut chart, setting empty chart');
          setChartData({
            series: [],
            options: {
              chart: {
                type: 'donut' as const,
                fontFamily: "Outfit, sans-serif",
              },
              labels: [],
              colors: ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316'],
              legend: {
                show: false,
              },
              dataLabels: {
                enabled: false,
              },
              stroke: {
                show: true,
                width: 2,
                colors: ["#fff"],
              },
              plotOptions: {
                pie: {
                  donut: {
                    size: "70%",
                  },
                },
              },
              tooltip: {
                y: {
                  formatter: (val: number) => `${val} leads`,
                },
              },
            }
          });
        }
      } catch (error) {
        console.error("Error fetching lead magnets data:", error);
        console.log('Setting empty chart for donut chart due to error');
        setChartData({
          series: [],
          options: {
            chart: {
              type: 'donut' as const,
              fontFamily: "Outfit, sans-serif",
            },
            labels: [],
            colors: ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316'],
            legend: {
              show: false,
            },
            dataLabels: {
              enabled: false,
            },
            stroke: {
              show: true,
              width: 2,
              colors: ["#fff"],
            },
            plotOptions: {
              pie: {
                donut: {
                  size: "70%",
                },
              },
            },
            tooltip: {
              y: {
                formatter: (val: number) => `${val} leads`,
              },
            },
          }
        });
      } finally {
        setLoading(false);
      }
    };

    fetchLeadMagnetsData();
  }, []);

  if (loading) {
    return (
      <div className="w-full flex items-center justify-center h-[220px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-2"></div>
          <p className="text-sm text-gray-500">Loading chart data...</p>
        </div>
      </div>
    );
  }

  if (!chartData) {
    return (
      <div className="w-full flex items-center justify-center h-[220px]">
        <div className="text-center">
          <p className="text-sm text-gray-500">No data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full flex justify-center">
        <div className="max-w-[320px] w-full">
          <ReactApexChart
            options={chartData.options}
            series={chartData.series}
            type="donut"
            height={220}
          />
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-4 mt-4">
        {chartData.options.labels.map((label: string, index: number) => (
          <div key={`${label}-${index}`} className="flex items-center gap-2 text-sm">
            <span 
              className="inline-block w-3 h-3 rounded-full" 
              style={{ background: chartData.options.colors[index] || '#6B7280' }}
            ></span>
            <span className="text-gray-700 dark:text-gray-300">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const trafficSourceData = {
  series: [44, 26, 15, 10, 5],
  options: {
    chart: {
      type: 'donut' as const,
      fontFamily: "Outfit, sans-serif",
    },
    labels: [
      "Organic Search",
      "Social Media",
      "Direct Traffic",
      "Email Marketing",
      "Paid Ads",
    ],
    colors: [
      "#2979FF", // blue
      "#00C853", // green
      "#FFD600", // yellow
      "#FF5252", // red
      "#A259FF", // purple
    ],
    legend: {
      show: false,
    },
    dataLabels: {
      enabled: false,
    },
    stroke: {
      show: true,
      width: 2,
      colors: ["#fff"],
    },
    plotOptions: {
      pie: {
        donut: {
          size: "70%",
        },
      },
    },
    tooltip: {
      y: {
        formatter: (val: number) => `${val}%`,
      },
    },
  },
};

const trafficSourceLegend = [
  { color: "#2979FF", label: "Organic Search" },
  { color: "#00C853", label: "Social Media" },
  { color: "#FFD600", label: "Direct Traffic" },
  { color: "#FF5252", label: "Email Marketing" },
  { color: "#A259FF", label: "Paid Ads" },
];

export default function DashboardPage() {
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [leadStats, setLeadStats] = useState({
    today: 0,
    total: 0,
    week: 0,
    activeMagnets: 0,
    yesterday: 0
  });
  const [selectedTimeRange, setSelectedTimeRange] = useState(30); // Default to 30 days

  // Helper function to calculate percentage change
  const calculatePercentageChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  };

  // Helper function to format change text
  const formatChangeText = (current: number, previous: number) => {
    const change = current - previous;
    const percentage = calculatePercentageChange(current, previous);
    
    if (change === 0) return "No change from yesterday";
    if (change > 0) return `+${change} lead${change === 1 ? '' : 's'} vs yesterday (+${percentage}%)`;
    return `${change} lead${change === -1 ? '' : 's'} vs yesterday (${percentage}%)`;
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
        setRole(res.data.role);
        if (res.data.role !== "user") {
          router.push("/");
        } else {
          setRole("user");
        }
      } catch {
        setRole("user");
      }
    };
    fetchRole();
  }, [isLoaded, isSignedIn, router]);

  // Fetch real lead statistics
  useEffect(() => {
    const fetchLeadStats = async () => {
      if (!isSignedIn || role !== "user") return;
      
      try {
        setLoading(true);
        
        // First ensure user exists in database
        try {
          await axios.post('/api/users/ensure');
        } catch (ensureError) {
          console.warn("Failed to ensure user:", ensureError);
          // Continue anyway, user might already exist
        }
        
        // Fetch lead counts for different periods
        const [leadCountsResponse, magnetsResponse] = await Promise.all([
          axios.put('/api/leads'), // Get lead counts by period
          axios.get('/api/user-magnets') // Get user's magnets
        ]);
        
        const leadCounts = leadCountsResponse.data;
        
        // Get leads data to count unique magnets (same as LeadsPerMagnetChart)
        const leadsResponse = await axios.get('/api/leads?page=1&limit=1000');
        const leads = leadsResponse.data.leads || [];
        
        // Group leads by magnet to count unique magnets
        const uniqueMagnets = new Set();
        leads.forEach((lead: any) => {
          if (lead.magnetId) {
            uniqueMagnets.add(lead.magnetId);
          }
        });
        
        setLeadStats({
          today: leadCounts.today || 0,
          total: leadCounts.all || 0,
          week: leadCounts.week || 0,
          activeMagnets: uniqueMagnets.size,
          yesterday: leadCounts.yesterday || 0
        });
        
      } catch (error) {
        console.error("Error fetching lead stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchLeadStats();
  }, [isSignedIn, role]);

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold mb-1 text-gray-800 dark:text-white">Analytics</h1>
          <div className="text-gray-500 text-base">Track performance and optimize your lead magnets</div>
        </div>
        {/* <div className="flex gap-2 mt-2 md:mt-0">
          <Button variant="outline" startIcon={<CalenderIcon className="w-6 h-6" />}>Last 30 days</Button>
          <Button variant="primary" startIcon={<DownloadIcon className="w-6 h-6" />}>Export Report</Button>
        </div> */}
      </div>
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          // Loading state for stat cards
          Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] flex flex-col gap-2 min-h-[120px]">
              <div className="text-sm text-gray-500 font-medium flex items-center gap-2">
                <div className="w-20 h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              </div>
              <div className="text-3xl font-bold text-gray-900 dark:text-white">
                <div className="w-16 h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <div className="w-12 h-3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              </div>
            </div>
          ))
        ) : (
          // Real data stat cards
          <>
            <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] flex flex-col gap-2 min-h-[120px]">
              <div className="text-sm text-gray-500 font-medium flex items-center gap-2">Today's Leads</div>
              <div className="text-3xl font-bold text-gray-900 dark:text-white">{leadStats.today}</div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`font-medium ${leadStats.today > leadStats.yesterday ? 'text-green-600' : leadStats.today < leadStats.yesterday ? 'text-red-500' : 'text-gray-500'}`}>
                  {formatChangeText(leadStats.today, leadStats.yesterday)}
                </span>
              </div>
            </div>
            
            <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] flex flex-col gap-2 min-h-[120px]">
              <div className="text-sm text-gray-500 font-medium flex items-center gap-2">Total Leads</div>
              <div className="text-3xl font-bold text-gray-900 dark:text-white">{leadStats.total}</div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-gray-400">All time lead count</span>
              </div>
            </div>
            
            <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] flex flex-col gap-2 min-h-[120px]">
              <div className="text-sm text-gray-500 font-medium flex items-center gap-2">This Week's Leads</div>
              <div className="text-3xl font-bold text-gray-900 dark:text-white">{leadStats.week}</div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-gray-400">Leads this week</span>
              </div>
            </div>
            
            <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] flex flex-col gap-2 min-h-[120px]">
              <div className="text-sm text-gray-500 font-medium flex items-center gap-2">Active Lead Magnets</div>
              <div className="text-3xl font-bold text-gray-900 dark:text-white">{leadStats.activeMagnets}</div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-gray-400">Published magnets</span>
              </div>
            </div>
          </>
        )}
      </div>
      {/* Leads per Day Chart */}
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-6">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-lg font-semibold text-gray-900 dark:text-white">Leads per Day</div>
            <div className="text-gray-500 text-sm">Daily lead generation over time</div>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="timeRange" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Time Range:
            </label>
            <div className="relative">
              <select
                id="timeRange"
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(parseInt(e.target.value))}
                className="px-3 py-2 pr-16 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <LeadsPerDayChart leadStats={leadStats} timeRange={selectedTimeRange} />
        </div>
      </div>
      {/* Bottom Grid: Lead Magnet Performance & Traffic Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-6 flex flex-col">
          <div className="mb-2">
            <div className="text-lg font-semibold text-gray-900 dark:text-white">Leads per Active Magnet</div>
            <div className="text-gray-500 text-sm">Lead generation by published magnets only</div>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-[220px]">
            <LeadsPerMagnetChart />
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-6 flex flex-col">
          <div className="mb-2">
            <div className="text-lg font-semibold text-gray-900 dark:text-white">Lead Magnets</div>
            <div className="text-gray-500 text-sm">Lead generation by individual magnets</div>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center min-h-[220px]">
            <LeadMagnetsDonutChart />
          </div>
        </div>
      </div>
    </div>
  );
} 