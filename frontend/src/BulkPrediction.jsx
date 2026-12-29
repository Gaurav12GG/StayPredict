
import { useState } from "react";
import Papa from "papaparse";

export default function BulkPrediction() {
  const [bookings, setBookings] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setResults([]);
    setError("");

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data, errors }) => {
        if (errors.length) {
          setError("Could not read the CSV correctly.");
          return;
        }

        setBookings(data);
      },
      error: () => setError("CSV file could not be read."),
    });
  };

  const predict = async () => {
    if (!bookings.length) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://127.0.0.1:8000/predict/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookings.map((row) => {
          const converted = { ...row };

          Object.keys(converted).forEach((key) => {
            if (key !== "hotel" && key !== "arrival_date_month" &&
                key !== "meal" && key !== "country" &&
                key !== "market_segment" && key !== "distribution_channel" &&
                key !== "reserved_room_type" && key !== "assigned_room_type" &&
                key !== "deposit_type" && key !== "customer_type") {
              converted[key] = Number(converted[key]);
            }
          });

          return converted;
        })),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || data.error || "Prediction failed");

      setResults(data.predictions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadResults = () => {
    const output = bookings.map((booking, index) => ({
      ...booking,
      prediction: results[index].prediction,
      result: results[index].result,
      cancellation_probability: results[index].cancellation_probability,
    }));

    const csv = Papa.unparse(output);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "hotel_cancellation_predictions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7 px-5 py-10">
      <div>
        <p className="text-sm font-semibold text-cyan-400">BATCH PROCESSING</p>
        <h2 className="mt-2 text-3xl font-bold">Bulk Prediction</h2>
        <p className="mt-2 text-sm text-slate-400">
          Upload a CSV containing booking records to predict multiple cancellations.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#111c30] p-7">
        <label className="mb-3 block text-sm font-semibold">Upload booking CSV</label>
        <input
          type="file"
          accept=".csv"
          onChange={handleFile}
          className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-cyan-400 file:px-4 file:py-2 file:font-semibold file:text-slate-950"
        />

        <p className="mt-3 text-xs text-slate-500">
          CSV must contain all 31 model input columns with the same names and compatible values as the training data. Maximum 5,000 rows.
        </p>

        {bookings.length > 0 && (
          <div className="mt-5">
            <p className="text-sm text-cyan-400">
              {bookings.length} booking records loaded
            </p>
            <button
              onClick={predict}
              disabled={loading || bookings.length > 5000}
              className="mt-4 rounded-xl bg-cyan-400 px-6 py-3 font-semibold text-slate-950 disabled:opacity-50"
            >
              {loading ? "Processing..." : "Predict All Bookings"}
            </button>
          </div>
        )}

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      </div>

      {results.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#111c30] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">Prediction Results</h3>
              <p className="mt-1 text-sm text-slate-400">
                {results.length} bookings processed
              </p>
            </div>
            <button
              onClick={downloadResults}
              className="rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950"
            >
              Download CSV
            </button>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400">
                <tr>
                  <th className="p-3">Booking</th>
                  <th className="p-3">Prediction</th>
                  <th className="p-3">Probability</th>
                </tr>
              </thead>
              <tbody>
                {results.slice(0, 20).map((item, index) => (
                  <tr key={index} className="border-t border-slate-800">
                    <td className="p-3">{index + 1}</td>
                    <td className="p-3">{item.result}</td>
                    <td className="p-3">
                      {(item.cancellation_probability * 100).toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {results.length > 20 && (
              <p className="mt-3 text-xs text-slate-500">
                Showing first 20 records. Download CSV for all results.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
