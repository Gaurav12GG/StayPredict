
from pathlib import Path

import joblib
import pandas as pd

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


# --------------------------------------------------
# LOAD TRAINED MODEL AND THRESHOLD
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = BASE_DIR / "models"

model = joblib.load(
    MODEL_DIR / "hotel_cancellation_rf_pipeline.pkl"
)

threshold = float(
    joblib.load(MODEL_DIR / "hotel_cancellation_threshold.pkl")
)

# --------------------------------------------------
# ANALYTICS DATASET
# --------------------------------------------------

DATASET_PATH = BASE_DIR / "Code" / "hotel_bookings.xls"

analytics_df = pd.read_csv(DATASET_PATH)


# --------------------------------------------------
# INPUT SCHEMA - 31 MODEL FEATURES
# --------------------------------------------------

class BookingInput(BaseModel):

    hotel: str
    lead_time: int
    arrival_date_year: int
    arrival_date_month: str
    arrival_date_week_number: int
    arrival_date_day_of_month: int
    stays_in_weekend_nights: int
    stays_in_week_nights: int
    adults: int
    children: float
    babies: int
    meal: str
    country: str
    market_segment: str
    distribution_channel: str
    is_repeated_guest: int
    previous_cancellations: int
    previous_bookings_not_canceled: int
    reserved_room_type: str
    assigned_room_type: str
    booking_changes: int
    deposit_type: str
    agent: int
    days_in_waiting_list: int
    customer_type: str
    adr: float
    required_car_parking_spaces: int
    total_of_special_requests: int
    Stay: int
    Total_Guests: float
    Family_Booking: int


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="Hotel Booking Cancellation Prediction API",
    description="Machine Learning API using Random Forest",
    version="1.0.0"
)


# --------------------------------------------------
# CORS CONFIGURATION - REACT FRONTEND
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# HOME ROUTE
# --------------------------------------------------

@app.get("/")
def home():

    return {
        "message": "Hotel Cancellation Prediction API is running",
        "model": "Random Forest",
        "threshold": threshold,
        "status": "Ready"
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "model_loaded": model is not None
    }


# --------------------------------------------------
# PREDICTION ENDPOINT
# --------------------------------------------------

@app.post("/predict")
def predict_cancellation(booking: BookingInput):

    # Convert booking input into DataFrame
    input_data = pd.DataFrame(
        [booking.model_dump()]
    )

    # Predict cancellation probability
    probability = float(
        model.predict_proba(input_data)[0][1]
    )

    # Apply selected threshold
    prediction = int(probability >= threshold)

    # Return prediction result
    return {
        "prediction": prediction,

        "result": (
            "Cancellation Likely"
            if prediction == 1
            else "Cancellation Unlikely"
        ),

        "cancellation_probability": round(
            probability, 4
        ),

        "threshold": threshold
    }
# --------------------------------------------------
# ANALYTICS DASHBOARD
# --------------------------------------------------

@app.get("/analytics")
def get_analytics():

    df = analytics_df.copy()

    total_bookings = len(df)
    cancelled = int(df["is_canceled"].sum())
    not_cancelled = total_bookings - cancelled

    cancellation_rate = (
        cancelled / total_bookings * 100
        if total_bookings else 0
    )

    def group_analysis(column):

        grouped = (
            df.groupby(column, dropna=False)["is_canceled"]
            .mean()
            .mul(100)
            .round(2)
            .reset_index()
        )

        grouped.columns = ["category", "cancellation_rate"]

        return grouped.fillna("Unknown").to_dict(orient="records")

    return {
        "total_bookings": total_bookings,
        "cancelled_bookings": cancelled,
        "not_cancelled_bookings": not_cancelled,
        "cancellation_rate": round(cancellation_rate, 2),

        "by_hotel": group_analysis("hotel"),
        "by_month": group_analysis("arrival_date_month"),
        "by_market_segment": group_analysis("market_segment"),
        "by_deposit_type": group_analysis("deposit_type"),
    }


# --------------------------------------------------
# BULK PREDICTION
# --------------------------------------------------

@app.post("/predict/batch")
def predict_batch(bookings: list[BookingInput]):

    if not bookings:
        return {"predictions": [], "total": 0}

    if len(bookings) > 5000:
        return {"error": "Maximum 5000 bookings allowed."}

    df = pd.DataFrame([
        booking.model_dump() for booking in bookings
    ])

    probabilities = model.predict_proba(df)[:, 1]

    predictions = []

    for probability in probabilities:

        prediction = int(probability >= threshold)

        predictions.append({
            "prediction": prediction,
            "result": (
                "Cancellation Likely"
                if prediction == 1
                else "Cancellation Unlikely"
            ),
            "cancellation_probability": round(
                float(probability), 4
            ),
            "threshold": threshold
        })

    return {
        "total": len(predictions),
        "predictions": predictions
    }
