
import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";

const API = "http://127.0.0.1:8000";

export default function Analytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/analytics`)
      .then((res) => {
        if (!res.ok) throw new Error("Analytics API failed");
        return res.json();
      })
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="p-8 text-red-400">{error}</p>;
  if (!data) return <p className="p-8 text-cyan-400">Loading analytics...</p>;

  const charts = [
    { title: "Cancellation by Hotel", data: data.by_hotel },
    { title: "Cancellation by Month", data: data.by_month },
    { title: "Cancellation by Market Segment", data: data.by_market_segment },
    { title: "Cancellation by Deposit Type", data: data.by_deposit_type },
  ];

  const cards = [
    ["Total Bookings", data.total_bookings],
    ["Cancelled Bookings", data.cancelled_bookings],
    ["Successful Bookings", data.not_cancelled_bookings],
    ["Cancellation Rate", `${data.cancellation_rate}%`],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-5 py-10">
      <div>
        <p className="text-sm font-semibold text-cyan-400">HOTEL INSIGHTS</p>
        <h2 className="mt-2 text-3xl font-bold">Analytics Dashboard</h2>
        <p className="mt-2 text-sm text-slate-400">
          Explore booking and cancellation patterns from the historical dataset.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([title, value]) => (
          <div key={title} className="rounded-2xl border border-slate-800 bg-[#111c30] p-5">
            <p className="text-sm text-slate-400">{title}</p>
            <p className="mt-3 text-2xl font-bold text-cyan-400">
              {Number(value).toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {charts.map((chart) => (
          <div key={chart.title} className="rounded-2xl border border-slate-800 bg-[#111c30] p-5">
            <h3 className="mb-5 font-semibold">{chart.title}</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart.data} margin={{ bottom: 35 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#263449" />
                  <XAxis
                    dataKey="category"
                    stroke="#94a3b8"
                    angle={-25}
                    textAnchor="end"
                    interval={0}
                    fontSize={10}
                  />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, "Cancellation rate"]}
                    contentStyle={{ background: "#0d1729", border: "1px solid #334155" }}
                  />
                  <Bar dataKey="cancellation_rate" fill="#22d3ee" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
