
import { useState } from "react";
import Analytics from "./Analytics";
import BulkPrediction from "./BulkPrediction";

const API_URL = "https://staypredict-f2bf.onrender.com";

const initialForm = {
  hotel: "City Hotel",
  lead_time: 74,
  arrival_date_year: 2016,
  arrival_date_month: "July",
  arrival_date_week_number: 30,
  arrival_date_day_of_month: 23,
  stays_in_weekend_nights: 2,
  stays_in_week_nights: 2,
  adults: 2,
  children: 0,
  babies: 0,
  meal: "BB",
  country: "PRT",
  market_segment: "Online TA",
  distribution_channel: "TA/TO",
  is_repeated_guest: 0,
  previous_cancellations: 0,
  previous_bookings_not_canceled: 0,
  reserved_room_type: "A",
  assigned_room_type: "A",
  booking_changes: 0,
  deposit_type: "No Deposit",
  agent: 9,
  days_in_waiting_list: 0,
  customer_type: "Transient",
  adr: 68,
  required_car_parking_spaces: 0,
  total_of_special_requests: 0,
};

const steps = [
  "Hotel Details",
  "Guest Details",
  "Booking History",
  "Additional Details",
];

const fields = [
  [
    { key: "hotel", label: "Hotel", type: "select", options: ["City Hotel", "Resort Hotel"] },
    { key: "lead_time", label: "Lead Time (days)", type: "number" },
    { key: "arrival_date_year", label: "Arrival Year", type: "number" },
    { key: "arrival_date_month", label: "Arrival Month", type: "select", options: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] },
    { key: "arrival_date_week_number", label: "Arrival Week Number", type: "number" },
    { key: "arrival_date_day_of_month", label: "Arrival Day", type: "number" },
    { key: "stays_in_weekend_nights", label: "Weekend Nights", type: "number" },
    { key: "stays_in_week_nights", label: "Week Nights", type: "number" },
  ],
  [
    { key: "adults", label: "Adults", type: "number" },
    { key: "children", label: "Children", type: "number" },
    { key: "babies", label: "Babies", type: "number" },
    { key: "meal", label: "Meal Type", type: "select", options: ["BB", "HB", "FB", "SC", "Undefined"] },
    { key: "country", label: "Country Code", type: "text" },
    { key: "market_segment", label: "Market Segment", type: "select", options: ["Online TA", "Offline TA/TO", "Direct", "Groups", "Corporate", "Complementary", "Aviation", "Undefined"] },
    { key: "distribution_channel", label: "Distribution Channel", type: "select", options: ["TA/TO", "Direct", "Corporate", "GDS", "Undefined"] },
  ],
  [
    { key: "is_repeated_guest", label: "Repeated Guest", type: "select", options: ["0", "1"] },
    { key: "previous_cancellations", label: "Previous Cancellations", type: "number" },
    { key: "previous_bookings_not_canceled", label: "Previous Successful Bookings", type: "number" },
    { key: "reserved_room_type", label: "Reserved Room Type", type: "select", options: ["A", "B", "C", "D", "E", "F", "G", "H", "L", "P"] },
    { key: "assigned_room_type", label: "Assigned Room Type", type: "select", options: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "K", "L", "P"] },
    { key: "booking_changes", label: "Booking Changes", type: "number" },
    { key: "deposit_type", label: "Deposit Type", type: "select", options: ["No Deposit", "Non Refund", "Refundable"] },
  ],
  [
    { key: "agent", label: "Agent ID", type: "number" },
    { key: "days_in_waiting_list", label: "Waiting List Days", type: "number" },
    { key: "customer_type", label: "Customer Type", type: "select", options: ["Transient", "Transient-Party", "Contract", "Group"] },
    { key: "adr", label: "Average Daily Rate (ADR)", type: "number" },
    { key: "required_car_parking_spaces", label: "Parking Spaces", type: "number" },
    { key: "total_of_special_requests", label: "Special Requests", type: "number" },
  ],
];

export default function App() {
  const [activeTab, setActiveTab] = useState("predict");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const updateField = (key, value, type) => {
    setForm((prev) => ({
      ...prev,
      [key]: type === "number" ? Number(value) : value,
    }));
  };

  const getPayload = () => ({
    ...form,
    is_repeated_guest: Number(form.is_repeated_guest),
    Stay:
      Number(form.stays_in_weekend_nights) +
      Number(form.stays_in_week_nights),
    Total_Guests:
      Number(form.adults) +
      Number(form.children) +
      Number(form.babies),
    Family_Booking:
      Number(form.children) > 0 || Number(form.babies) > 0 ? 1 : 0,
  });

  const handlePredict = async () => {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(getPayload()),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Prediction failed. Please check your inputs."
        );
      }

      setResult(data);
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Unable to connect to the API. Please try again after a moment."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm(initialForm);
    setResult(null);
    setError("");
    setStep(0);
  };

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan-400";

  return (
    <div className="min-h-screen bg-[#080f1e] text-white">
      <header className="border-b border-slate-800 bg-[#0d1729]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-wide">
              <span className="text-cyan-400">Stay</span>Predict
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Hotel Booking Cancellation Prediction
            </p>
          </div>

          <nav className="flex flex-wrap gap-2">
            {[
              ["predict", "Predictor"],
              ["analytics", "Analytics"],
              ["bulk", "Bulk Prediction"],
            ].map(([tab, label]) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === tab
                    ? "bg-cyan-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">
        {activeTab === "analytics" && <Analytics />}

        {activeTab === "bulk" && <BulkPrediction />}

        {activeTab === "predict" && (
          <>
            <div className="mb-8">
              <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-cyan-400">
                AI Powered Prediction
              </p>
              <h2 className="text-3xl font-bold">
                Predict Booking Cancellation
              </h2>
              <p className="mt-2 text-slate-400">
                Enter booking details to estimate the probability of cancellation.
              </p>
            </div>

            <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
              {steps.map((name, index) => (
                <div
                  key={name}
                  className={`rounded-xl border p-4 ${
                    step === index
                      ? "border-cyan-400 bg-cyan-400/10"
                      : step > index
                      ? "border-emerald-500/50 bg-emerald-500/5"
                      : "border-slate-700 bg-slate-900"
                  }`}
                >
                  <p className="text-xs text-slate-400">
                    STEP {index + 1}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{name}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
              <section className="rounded-2xl border border-slate-800 bg-[#101c30] p-6 md:p-8">
                <h3 className="mb-6 text-xl font-semibold">
                  {steps[step]}
                </h3>

                <div className="grid gap-5 sm:grid-cols-2">
                  {fields[step].map((field) => (
                    <div key={field.key}>
                      <label className="mb-2 block text-sm text-slate-300">
                        {field.label}
                      </label>

                      {field.type === "select" ? (
                        <select
                          className={inputClass}
                          value={form[field.key]}
                          onChange={(e) =>
                            updateField(field.key, e.target.value, "select")
                          }
                        >
                          {field.options.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          className={inputClass}
                          type={field.type}
                          value={form[field.key]}
                          onChange={(e) =>
                            updateField(field.key, e.target.value, field.type)
                          }
                          required
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-10 flex flex-wrap justify-between gap-3">
                  <button
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    disabled={step === 0 || loading}
                    className="rounded-xl border border-slate-600 px-6 py-3 text-sm font-semibold text-slate-300 disabled:opacity-30"
                  >
                    Previous
                  </button>

                  {step < 3 ? (
                    <button
                      onClick={() => setStep((s) => Math.min(3, s + 1))}
                      className="rounded-xl bg-cyan-500 px-7 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400"
                    >
                      Next Step
                    </button>
                  ) : (
                    <button
                      onClick={handlePredict}
                      disabled={loading}
                      className="rounded-xl bg-cyan-500 px-7 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                    >
                      {loading ? "Predicting..." : "Predict Cancellation"}
                    </button>
                  )}
                </div>

                {error && (
                  <div className="mt-6 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
                    {error}
                  </div>
                )}
              </section>

              <aside className="h-fit rounded-2xl border border-slate-800 bg-[#101c30] p-6">
                <h3 className="mb-5 text-lg font-semibold">
                  Booking Summary
                </h3>

                <div className="space-y-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">Hotel</span>
                    <span>{form.hotel}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">Lead Time</span>
                    <span>{form.lead_time} days</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">Total Stay</span>
                    <span>
                      {Number(form.stays_in_weekend_nights) +
                        Number(form.stays_in_week_nights)}{" "}
                      nights
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">Total Guests</span>
                    <span>
                      {Number(form.adults) +
                        Number(form.children) +
                        Number(form.babies)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">Deposit</span>
                    <span>{form.deposit_type}</span>
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-700 pt-5">
                  <p className="text-xs text-slate-400">MODEL</p>
                  <p className="mt-1 font-semibold text-cyan-400">
                    Random Forest Classifier
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Classification threshold: 0.55
                  </p>
                </div>
              </aside>
            </div>

            {result && (
              <section className="mt-8 rounded-2xl border border-cyan-500/40 bg-[#101c30] p-6 md:p-8">
                <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
                  Prediction Result
                </p>

                <div className="mt-5 grid gap-6 md:grid-cols-2">
                  <div>
                    <p className="text-sm text-slate-400">
                      Cancellation Status
                    </p>
                    <h3
                      className={`mt-2 text-2xl font-bold ${
                        Number(result.prediction) === 1
                          ? "text-red-400"
                          : "text-emerald-400"
                      }`}
                    >
                      {result.result}
                    </h3>
                  </div>

                  <div>
                    <p className="text-sm text-slate-400">
                      Cancellation Probability
                    </p>
                    <h3 className="mt-2 text-3xl font-bold text-cyan-400">
                      {(Number(result.cancellation_probability) * 100).toFixed(2)}%
                    </h3>
                  </div>
                </div>

                <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-700">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          Number(result.cancellation_probability) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  Model threshold: {result.threshold ?? 0.55}
                </p>

                <button
                  onClick={resetForm}
                  className="mt-7 rounded-xl border border-cyan-500 px-6 py-3 text-sm font-semibold text-cyan-400 hover:bg-cyan-500/10"
                >
                  New Prediction
                </button>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="mt-12 border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        StayPredict | Hotel Booking Cancellation Prediction Project
      </footer>
    </div>
  );
}
