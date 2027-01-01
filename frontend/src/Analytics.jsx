import { useEffect, useState } from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const API = "https://staypredict-f2bf.onrender.com";

export default function Analytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await fetch(`${API}/analytics`);

        if (!response.ok) {
          throw new Error(`Analytics API failed: ${response.status}`);
        }

        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err.message || "Unable to fetch analytics");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="p-8 text-center text-cyan-400">
        Loading analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-8 rounded-xl border border-red-500/40 bg-red-500/10 p-5 text-red-400">
        <h3 className="font-bold">Analytics Error</h3>
        <p className="mt-2 text-sm">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  // Convert backend objects into chart arrays
  const convertChartData = (obj) =>
    Object.entries(obj || {}).map(([category, rate]) => ({
      category,
      cancellation_rate: Number(rate),
    }));

  const charts = [
    {
      title: "Cancellation by Hotel",
      data: convertChartData(data.by_hotel),
    },
    {
      title: "Cancellation by Month",
      data: convertChartData(data.by_month),
    },
    {
      title: "Cancellation by Market Segment",
      data: convertChartData(data.by_market_segment),
    },
    {
      title: "Cancellation by Deposit Type",
      data: convertChartData(data.by_deposit_type),
    },
  ];

  const cards = [
    ["Total Bookings", data.total_bookings],
    ["Cancelled Bookings", data.cancelled_bookings],
    ["Successful Bookings", data.not_cancelled_bookings],
    ["Cancellation Rate", `${data.cancellation_rate}%`],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-5 py-10">

      {/* Dashboard Heading */}
      <div>
        <p className="text-sm font-semibold text-cyan-400">
          HOTEL INSIGHTS
        </p>

        <h2 className="mt-2 text-3xl font-bold">
          Analytics Dashboard
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Explore booking and cancellation patterns from the historical dataset.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([title, value]) => (
          <div
            key={title}
            className="rounded-2xl border border-slate-800 bg-[#111c30] p-5"
          >
            <p className="text-sm text-slate-400">{title}</p>

            <p className="mt-3 text-2xl font-bold text-cyan-400">
              {title === "Cancellation Rate"
                ? value
                : Number(value).toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        {charts.map((chart) => (
          <div
            key={chart.title}
            className="rounded-2xl border border-slate-800 bg-[#111c30] p-5"
          >
            <h3 className="mb-5 font-semibold">
              {chart.title}
            </h3>

            <div className="h-72 w-full">
              {chart.data.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chart.data}
                    margin={{
                      top: 10,
                      right: 10,
                      left: 0,
                      bottom: 35,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#263449"
                    />

                    <XAxis
                      dataKey="category"
                      stroke="#94a3b8"
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                      fontSize={10}
                      height={65}
                    />

                    <YAxis
                      stroke="#94a3b8"
                      fontSize={11}
                      domain={[0, 100]}
                      tickFormatter={(value) => `${value}%`}
                    />

                    <Tooltip
                      formatter={(value) => [
                        `${Number(value).toFixed(2)}%`,
                        "Cancellation Rate",
                      ]}
                      contentStyle={{
                        background: "#0d1729",
                        border: "1px solid #334155",
                        borderRadius: "10px",
                        color: "#fff",
                      }}
                    />

                    <Bar
                      dataKey="cancellation_rate"
                      fill="#22d3ee"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="pt-20 text-center text-slate-400">
                  No chart data available.
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}