
import { useState } from "react";
import Analytics from "./Analytics";
import BulkPrediction from "./BulkPrediction";

const initialBooking = {
  hotel: "City Hotel",
  lead_time: 74,
  arrival_date_year: 2016,
  arrival_date_month: "July",
  arrival_date_week_number: 30,
  arrival_date_day_of_month: 23,

  adults: 1,
  children: 0,
  babies: 0,
  stays_in_weekend_nights: 2,
  stays_in_week_nights: 2,
  Stay: 4,
  Total_Guests: 1,
  Family_Booking: 0,

  meal: "BB",
  country: "PRT",
  market_segment: "Online TA",
  distribution_channel: "TA/TO",
  is_repeated_guest: 0,
  previous_cancellations: 0,
  previous_bookings_not_canceled: 0,
  customer_type: "Transient",

  reserved_room_type: "A",
  assigned_room_type: "A",
  deposit_type: "No Deposit",
  booking_changes: 0,
  agent: 52,
  days_in_waiting_list: 0,
  adr: 68,
  required_car_parking_spaces: 0,
  total_of_special_requests: 0,
};

const steps = [
  { title: "Hotel & Arrival", subtitle: "Basic booking information" },
  { title: "Guests & Stay", subtitle: "Who is staying at the hotel?" },
  { title: "Booking Details", subtitle: "How was the booking made?" },
  { title: "Additional Details", subtitle: "Room, payment and pricing" },
];

const inputClass =
  "w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20";

const labelClass = "mb-2 block text-sm font-medium text-slate-300";

function Field({ label, children }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

function NumberField({ label, name, value, onChange, min = 0, step = 1 }) {
  return (
    <Field label={label}>
      <input
        className={inputClass}
        type="number"
        name={name}
        min={min}
        step={step}
        value={value}
        onChange={onChange}
        required
      />
    </Field>
  );
}

function SelectField({ label, name, value, options, onChange }) {
  return (
    <Field label={label}>
      <select
        className={inputClass}
        name={name}
        value={value}
        onChange={onChange}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </Field>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("predictor");

  const [booking, setBooking] = useState(initialBooking);
  const [currentStep, setCurrentStep] = useState(0);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value, type } = e.target;

    const updatedValue =
      type === "number" ? Number(value) : value;

    setBooking((prev) => {
      const updated = { ...prev, [name]: updatedValue };

      updated.Stay =
        Number(updated.stays_in_weekend_nights) +
        Number(updated.stays_in_week_nights);

      updated.Total_Guests =
        Number(updated.adults) +
        Number(updated.children) +
        Number(updated.babies);

      updated.Family_Booking =
        Number(updated.children) > 0 ||
        Number(updated.babies) > 0
          ? 1
          : 0;

      return updated;
    });

    setResult(null);
    setError("");
  };

  const nextStep = () => {
    setCurrentStep((prev) => Math.min(prev + 1, 3));
  };

  const previousStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const predictCancellation = async () => {
    setLoading(true);
    setError("");
    setResult(null);

    const payload = {
      ...booking,
      Stay:
        Number(booking.stays_in_weekend_nights) +
        Number(booking.stays_in_week_nights),
      Total_Guests:
        Number(booking.adults) +
        Number(booking.children) +
        Number(booking.babies),
      Family_Booking:
        Number(booking.children) > 0 ||
        Number(booking.babies) > 0
          ? 1
          : 0,
    };

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/predict",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();

        throw new Error(
          errorData.detail
            ? JSON.stringify(errorData.detail)
            : "Prediction request failed."
        );
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the prediction server."
      );
    } finally {
      setLoading(false);
    }
  };

  const progress = ((currentStep + 1) / 4) * 100;

  return (
    <div className="min-h-screen bg-[#080f1e] text-white">

      {/* HEADER */}
      <header className="border-b border-slate-800 bg-[#0d1729]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              <span className="text-cyan-400">Stay</span>
              Predict
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              Hotel Booking Cancellation Intelligence
            </p>
          </div>

          <div className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-300">
            Random Forest Model
          </div>
        </div>
      </header>

      {/* NAVIGATION */}
      <nav className="border-b border-slate-800 bg-[#0d1729]">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-2 px-5 py-3">

          <button
            onClick={() => setActivePage("predictor")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              activePage === "predictor"
                ? "bg-cyan-400 text-slate-950"
                : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            <span className="mr-2">✦</span>
            Predictor
          </button>

          <button
            onClick={() => setActivePage("analytics")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              activePage === "analytics"
                ? "bg-cyan-400 text-slate-950"
                : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            <span className="mr-2">▥</span>
            Analytics
          </button>

          <button
            onClick={() => setActivePage("bulk")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              activePage === "bulk"
                ? "bg-cyan-400 text-slate-950"
                : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            <span className="mr-2">⇧</span>
            Bulk Prediction
          </button>

        </div>
      </nav>

      {/* ANALYTICS PAGE */}
      {activePage === "analytics" && <Analytics />}

      {/* BULK PREDICTION PAGE */}
      {activePage === "bulk" && <BulkPrediction />}

      {/* PREDICTOR PAGE */}
      {activePage === "predictor" && (
        <main className="mx-auto max-w-5xl px-5 py-10">

          <div className="mb-8">
            <p className="mb-2 text-sm font-medium text-cyan-400">
              BOOKING ANALYSIS
            </p>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Predict Booking Cancellation
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              Enter the booking information below to estimate
              the likelihood of a hotel reservation being cancelled.
            </p>
          </div>

          {/* PROGRESS */}
          <div className="mb-8 rounded-2xl border border-slate-800 bg-[#111c30] p-5">

            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold">
                Step {currentStep + 1} of 4
              </span>

              <span className="text-xs text-slate-400">
                {Math.round(progress)}% completed
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2">
              {steps.map((step, index) => (
                <button
                  key={step.title}
                  onClick={() => {
                    setCurrentStep(index);
                    setError("");
                  }}
                  className={`text-left text-xs transition ${
                    currentStep === index
                      ? "font-semibold text-cyan-400"
                      : index < currentStep
                      ? "text-slate-300"
                      : "text-slate-500"
                  }`}
                >
                  <span className="mb-2 flex h-7 w-7 items-center justify-center rounded-full border border-current">
                    {index + 1}
                  </span>

                  <span className="hidden sm:block">
                    {step.title}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* FORM */}
          <section className="rounded-2xl border border-slate-800 bg-[#111c30] p-5 sm:p-8">

            <div className="mb-7">
              <h3 className="text-xl font-semibold">
                {steps[currentStep].title}
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                {steps[currentStep].subtitle}
              </p>
            </div>

            {/* STEP 1 */}
            {currentStep === 0 && (
              <div className="grid gap-5 sm:grid-cols-2">

                <SelectField
                  label="Hotel"
                  name="hotel"
                  value={booking.hotel}
                  onChange={handleChange}
                  options={["City Hotel", "Resort Hotel"]}
                />

                <NumberField
                  label="Lead time (days)"
                  name="lead_time"
                  value={booking.lead_time}
                  onChange={handleChange}
                />

                <NumberField
                  label="Arrival year"
                  name="arrival_date_year"
                  value={booking.arrival_date_year}
                  onChange={handleChange}
                />

                <SelectField
                  label="Arrival month"
                  name="arrival_date_month"
                  value={booking.arrival_date_month}
                  onChange={handleChange}
                  options={[
                    "January", "February", "March", "April",
                    "May", "June", "July", "August",
                    "September", "October", "November", "December",
                  ]}
                />

                <NumberField
                  label="Arrival week number"
                  name="arrival_date_week_number"
                  value={booking.arrival_date_week_number}
                  onChange={handleChange}
                  min={1}
                />

                <NumberField
                  label="Arrival day"
                  name="arrival_date_day_of_month"
                  value={booking.arrival_date_day_of_month}
                  onChange={handleChange}
                  min={1}
                />

              </div>
            )}

            {/* STEP 2 */}
            {currentStep === 1 && (
              <div>

                <div className="grid gap-5 sm:grid-cols-2">

                  <NumberField
                    label="Adults"
                    name="adults"
                    value={booking.adults}
                    onChange={handleChange}
                  />

                  <NumberField
                    label="Children"
                    name="children"
                    value={booking.children}
                    onChange={handleChange}
                  />

                  <NumberField
                    label="Babies"
                    name="babies"
                    value={booking.babies}
                    onChange={handleChange}
                  />

                  <NumberField
                    label="Weekend nights"
                    name="stays_in_weekend_nights"
                    value={booking.stays_in_weekend_nights}
                    onChange={handleChange}
                  />

                  <NumberField
                    label="Week nights"
                    name="stays_in_week_nights"
                    value={booking.stays_in_week_nights}
                    onChange={handleChange}
                  />

                </div>

                <div className="mt-7 grid gap-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5 sm:grid-cols-3">

                  <div>
                    <p className="text-xs text-slate-400">
                      Total stay
                    </p>
                    <p className="mt-1 text-2xl font-bold text-cyan-400">
                      {booking.Stay} nights
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Total guests
                    </p>
                    <p className="mt-1 text-2xl font-bold text-cyan-400">
                      {booking.Total_Guests}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Family booking
                    </p>
                    <p className="mt-1 text-2xl font-bold text-cyan-400">
                      {booking.Family_Booking ? "Yes" : "No"}
                    </p>
                  </div>

                </div>

                <p className="mt-3 text-xs text-slate-500">
                  These three values are calculated automatically.
                </p>
              </div>
            )}

            {/* STEP 3 */}
            {currentStep === 2 && (
              <div className="grid gap-5 sm:grid-cols-2">

                <SelectField
                  label="Meal plan"
                  name="meal"
                  value={booking.meal}
                  onChange={handleChange}
                  options={["BB", "FB", "HB", "SC", "Undefined"]}
                />

                <Field label="Country code">
                  <input
                    className={inputClass}
                    name="country"
                    value={booking.country}
                    onChange={handleChange}
                    placeholder="e.g. PRT"
                    required
                  />
                </Field>

                <SelectField
                  label="Market segment"
                  name="market_segment"
                  value={booking.market_segment}
                  onChange={handleChange}
                  options={[
                    "Online TA", "Offline TA/TO", "Direct",
                    "Groups", "Corporate", "Complementary",
                    "Aviation", "Undefined",
                  ]}
                />

                <SelectField
                  label="Distribution channel"
                  name="distribution_channel"
                  value={booking.distribution_channel}
                  onChange={handleChange}
                  options={[
                    "TA/TO", "Direct", "Corporate", "GDS", "Undefined",
                  ]}
                />

                <SelectField
                  label="Customer type"
                  name="customer_type"
                  value={booking.customer_type}
                  onChange={handleChange}
                  options={[
                    "Transient", "Transient-Party", "Contract", "Group",
                  ]}
                />

                <SelectField
                  label="Repeated guest"
                  name="is_repeated_guest"
                  value={String(booking.is_repeated_guest)}
                  onChange={handleChange}
                  options={["0", "1"]}
                />

                <NumberField
                  label="Agent ID"
                  name="agent"
                  value={booking.agent}
                  onChange={handleChange}
                />

                <NumberField
                  label="Previous cancellations"
                  name="previous_cancellations"
                  value={booking.previous_cancellations}
                  onChange={handleChange}
                />

                <NumberField
                  label="Previous bookings not cancelled"
                  name="previous_bookings_not_canceled"
                  value={booking.previous_bookings_not_canceled}
                  onChange={handleChange}
                />

              </div>
            )}

            {/* STEP 4 */}
            {currentStep === 3 && (
              <div className="grid gap-5 sm:grid-cols-2">

                <SelectField
                  label="Reserved room type"
                  name="reserved_room_type"
                  value={booking.reserved_room_type}
                  onChange={handleChange}
                  options={["A", "B", "C", "D", "E", "F", "G", "H", "L", "P"]}
                />

                <SelectField
                  label="Assigned room type"
                  name="assigned_room_type"
                  value={booking.assigned_room_type}
                  onChange={handleChange}
                  options={["A", "B", "C", "D", "E", "F", "G", "H", "I", "K", "L", "P"]}
                />

                <SelectField
                  label="Deposit type"
                  name="deposit_type"
                  value={booking.deposit_type}
                  onChange={handleChange}
                  options={["No Deposit", "Non Refund", "Refundable"]}
                />

                <NumberField
                  label="Booking changes"
                  name="booking_changes"
                  value={booking.booking_changes}
                  onChange={handleChange}
                />

                <NumberField
                  label="Days in waiting list"
                  name="days_in_waiting_list"
                  value={booking.days_in_waiting_list}
                  onChange={handleChange}
                />

                <NumberField
                  label="Average daily rate (ADR)"
                  name="adr"
                  value={booking.adr}
                  onChange={handleChange}
                  step={0.01}
                />

                <NumberField
                  label="Parking spaces required"
                  name="required_car_parking_spaces"
                  value={booking.required_car_parking_spaces}
                  onChange={handleChange}
                />

                <NumberField
                  label="Special requests"
                  name="total_of_special_requests"
                  value={booking.total_of_special_requests}
                  onChange={handleChange}
                />

              </div>
            )}

            {/* NAVIGATION */}
            <div className="mt-9 flex flex-col-reverse gap-3 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">

              <button
                onClick={previousStep}
                disabled={currentStep === 0 || loading}
                className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-30"
              >
                ← Back
              </button>

              {currentStep < 3 ? (
                <button
                  onClick={nextStep}
                  className="rounded-xl bg-cyan-400 px-7 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-300"
                >
                  Continue →
                </button>
              ) : (
                <button
                  onClick={predictCancellation}
                  disabled={loading}
                  className="rounded-xl bg-cyan-400 px-7 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
                >
                  {loading ? "Analyzing booking..." : "Predict Cancellation →"}
                </button>
              )}

            </div>
          </section>

          {/* ERROR */}
          {error && (
            <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* PREDICTION RESULT */}
          {result && (
            <section className="mt-8 rounded-2xl border border-slate-700 bg-[#111c30] p-6 sm:p-8">

              <p className="text-sm font-medium text-cyan-400">
                PREDICTION RESULT
              </p>

              <h3 className="mt-3 text-2xl font-bold">
                {result.result}
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Estimated cancellation probability
              </p>

              <div className="mt-5 flex items-end justify-between">
                <span className="text-4xl font-bold text-cyan-400">
                  {(result.cancellation_probability * 100).toFixed(2)}%
                </span>

                <span className="text-xs text-slate-400">
                  Threshold: {(result.threshold * 100).toFixed(0)}%
                </span>
              </div>

              <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, result.cancellation_probability * 100)
                    )}%`,
                  }}
                />
              </div>

              <p className="mt-5 text-xs leading-5 text-slate-500">
                This prediction is generated by the trained Random Forest
                classification pipeline. It is an estimate, not a guarantee
                of the customer's booking outcome.
              </p>

            </section>
          )}

        </main>
      )}

      {/* FOOTER */}
      <footer className="mt-10 pb-5 text-center text-xs text-slate-600">
        StayPredict · Hotel Booking Cancellation Prediction
      </footer>

    </div>
  );
}
