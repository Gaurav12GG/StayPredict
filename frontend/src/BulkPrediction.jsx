
import { useState } from "react";
import Papa from "papaparse";

const API = "https://staypredict-f2bf.onrender.com";

const categoricalColumns = [
  "hotel",
  "arrival_date_month",
  "meal",
  "country",
  "market_segment",
  "distribution_channel",
  "reserved_room_type",
  "assigned_room_type",
  "deposit_type",
  "customer_type",
];

const requiredColumns = [
  "hotel",
  "lead_time",
  "arrival_date_year",
  "arrival_date_month",
  "arrival_date_week_number",
  "arrival_date_day_of_month",
  "stays_in_weekend_nights",
  "stays_in_week_nights",
  "adults",
  "children",
  "babies",
  "meal",
  "country",
  "market_segment",
  "distribution_channel",
  "is_repeated_guest",
  "previous_cancellations",
  "previous_bookings_not_canceled",
  "reserved_room_type",
  "assigned_room_type",
  "booking_changes",
  "deposit_type",
  "agent",
  "days_in_waiting_list",
  "customer_type",
  "adr",
  "required_car_parking_spaces",
  "total_of_special_requests",
  "Stay",
  "Total_Guests",
  "Family_Booking",
];

export default function BulkPrediction() {
  const [bookings, setBookings] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  const handleFile = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    setResults([]);
    setBookings([]);
    setError("");
    setFileName("");

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please upload a CSV file.");
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,

      complete: ({ data, errors, meta }) => {
        if (errors.length) {
          setError("Could not read the CSV correctly.");
          return;
        }

        const headers = (meta.fields || []).map((h) => h.trim());

        const missingColumns = requiredColumns.filter(
          (column) => !headers.includes(column)
        );

        if (missingColumns.length > 0) {
          setError(
            `Missing columns: ${missingColumns.join(", ")}`
          );
          return;
        }

        if (data.length === 0) {
          setError("CSV contains no booking records.");
          return;
        }

        if (data.length > 5000) {
          setError("Maximum 5,000 booking records are allowed.");
          return;
        }

        const cleanedData = data.map((row) => {
          const converted = {};

          requiredColumns.forEach((key) => {
            const value = row[key]?.trim();

            if (categoricalColumns.includes(key)) {
              converted[key] = value;
            } else {
              converted[key] = Number(value);
            }
          });

          return converted;
        });

        const invalidRow = cleanedData.find((row) =>
          requiredColumns.some(
            (key) =>
              row[key] === "" ||
              row[key] === undefined ||
              row[key] === null ||
              (!categoricalColumns.includes(key) &&
                !Number.isFinite(row[key]))
          )
        );

        if (invalidRow) {
          setError(
            "Some CSV rows contain missing or invalid values. Please check your file."
          );
          return;
        }

        setBookings(cleanedData);
        setFileName(file.name);
      },

      error: () => {
        setError("CSV file could not be read.");
      },
    });

    event.target.value = "";
  };

  const predict = async () => {
    if (!bookings.length) {
      setError("Please upload a valid CSV file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const response = await fetch(`${API}/predict/batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookings),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Bulk prediction failed."
        );
      }

      if (!Array.isArray(data)) {
        throw new Error("Unexpected response received from the API.");
      }

      if (data.length !== bookings.length) {
        throw new Error("Prediction result count does not match booking count.");
      }

      setResults(data);
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Unable to connect to the backend. Please try again."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const downloadResults = () => {
    if (!results.length) return;

    const output = bookings.map((booking, index) => ({
      ...booking,
      prediction: results[index].prediction,
      result: results[index].result,
      cancellation_probability:
        results[index].cancellation_probability,
    }));

    const csv = Papa.unparse(output);

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "hotel_cancellation_predictions.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7 px-5 py-10">
      <div>
        <p className="text-sm font-semibold text-cyan-400">
          BATCH PROCESSING
        </p>

        <h2 className="mt-2 text-3xl font-bold">
          Bulk Prediction
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Upload a CSV containing booking records to predict multiple cancellations.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#111c30] p-7">
        <label className="mb-3 block text-sm font-semibold">
          Upload Booking CSV
        </label>

        <input
          type="file"
          accept=".csv"
          onChange={handleFile}
          className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-cyan-400 file:px-4 file:py-2 file:font-semibold file:text-slate-950"
        />

        <p className="mt-3 text-xs text-slate-500">
          CSV must contain all 31 model input columns. Maximum 5,000 rows.
        </p>

        {bookings.length > 0 && (
          <div className="mt-5">
            <p className="text-sm font-semibold text-cyan-400">
              {fileName}
            </p>

            <p className="mt-1 text-sm text-slate-400">
              {bookings.length} booking records loaded successfully.
            </p>

            <button
              onClick={predict}
              disabled={loading}
              className="mt-4 rounded-xl bg-cyan-400 px-6 py-3 font-semibold text-slate-950 disabled:opacity-50"
            >
              {loading
                ? "Processing..."
                : "Predict All Bookings"}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}
      </div>

      {results.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#111c30] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">
                Prediction Results
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                {results.length} bookings processed successfully.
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
                  <tr
                    key={index}
                    className="border-t border-slate-800"
                  >
                    <td className="p-3">{index + 1}</td>

                    <td
                      className={`p-3 font-medium ${
                        Number(item.prediction) === 1
                          ? "text-red-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {item.result}
                    </td>

                    <td className="p-3">
                      {(
                        Number(item.cancellation_probability) * 100
                      ).toFixed(2)}%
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
