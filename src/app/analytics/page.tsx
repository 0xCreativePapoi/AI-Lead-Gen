"use client";

import React from "react";
import Button from "@/components/ui/button/Button";
import { CalenderIcon, DownloadIcon } from "@/icons";
import dynamic from "next/dynamic";
const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });
// import ReactApexChart from "react-apexcharts";
// import { useUser } from "@clerk/nextjs";
// import { useRouter } from "next/navigation";
// import { useEffect, useState } from "react";
// import axios from "axios";

const StatisticsChart = dynamic(() => import("@/components/ecommerce/StatisticsChart"), { ssr: false });
const MonthlySalesChart = dynamic(() => import("@/components/ecommerce/MonthlySalesChart"), { ssr: false });

const statCards = [
  {
    label: "Total Views",
    value: "12,847",
    change: "+18.2%",
    changeType: "up",
    sub: "vs last month",
  },
  {
    label: "Total Leads",
    value: "2,847",
    change: "+21.5%",
    changeType: "up",
    sub: "vs last month",
  },
  {
    label: "Conversion Rate",
    value: "22.1%",
    change: "-2.3%",
    changeType: "down",
    sub: "vs last month",
  },
  {
    label: "Active Lead Magnets",
    value: "8",
    change: "+2",
    changeType: "up",
    sub: "vs last month",
  },
];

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
  // const { isLoaded, isSignedIn } = useUser();
  // const router = useRouter();
  // const [role, setRole] = useState<string | null>(null);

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
  //         router.push("/analytics");
  //       }
  //     } catch {
  //       router.push("/analytics");
  //     }
  //   };
  //   fetchRole();
  // }, [isLoaded, isSignedIn, router]);

  // if (role !== "admin") return null;

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold mb-1 text-gray-800 dark:text-white">Analytics</h1>
          <div className="text-gray-500 text-base">Track performance and optimize your lead magnets</div>
        </div>
        <div className="flex gap-2 mt-2 md:mt-0">
          <Button variant="outline" startIcon={<CalenderIcon className="w-6 h-6" />}>Last 30 days</Button>
          <Button variant="primary" startIcon={<DownloadIcon className="w-6 h-6" />}>Export Report</Button>
        </div>
      </div>
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] flex flex-col gap-2 min-h-[120px]">
            <div className="text-sm text-gray-500 font-medium flex items-center gap-2">{card.label}</div>
            <div className="text-3xl font-bold text-gray-900 dark:text-white">{card.value}</div>
            <div className="flex items-center gap-2 text-xs">
              <span className={card.changeType === "up" ? "text-green-600" : "text-red-500"}>{card.change}</span>
              <span className="text-gray-400">{card.sub}</span>
            </div>
          </div>
        ))}
      </div>
      {/* Conversion Trends Chart */}
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-6">
        <div className="mb-2">
          <div className="text-lg font-semibold text-gray-900 dark:text-white">Conversion Trends</div>
          <div className="text-gray-500 text-sm">Views, leads, and conversion rates over time</div>
        </div>
        <div className="mt-4">
          <StatisticsChart />
        </div>
      </div>
      {/* Bottom Grid: Lead Magnet Performance & Traffic Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-6 flex flex-col">
          <div className="mb-2">
            <div className="text-lg font-semibold text-gray-900 dark:text-white">Lead Magnet Performance</div>
            <div className="text-gray-500 text-sm">Conversion rates by lead magnet type</div>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-[220px]">
            <MonthlySalesChart />
          </div>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-6 flex flex-col">
          <div className="mb-2">
            <div className="text-lg font-semibold text-gray-900 dark:text-white">Traffic Sources</div>
            <div className="text-gray-500 text-sm">Where your leads are coming from</div>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center min-h-[220px]">
            <div className="w-full flex flex-col items-center">
              <div className="w-full flex justify-center">
                <div className="max-w-[320px] w-full">
                  <ReactApexChart
                    options={trafficSourceData.options}
                    series={trafficSourceData.series}
                    type="donut"
                    height={220}
                  />
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-4">
                {trafficSourceLegend.map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-sm">
                    <span className="inline-block w-3 h-3 rounded-full" style={{ background: item.color }}></span>
                    <span style={{ color: item.color }}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 