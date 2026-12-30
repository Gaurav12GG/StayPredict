
from pathlib import Path
import joblib
import pandas as pd

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# --------------------------------------------------
# PATHS
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "hotel_cancellation_rf_pipeline.pkl"
THRESHOLD_PATH = BASE_DIR / "models" / "hotel_cancellation_threshold.pkl"
DATASET_PATH = BASE_DIR / "Code" / "hotel_bookings.xls"


# --------------------------------------------------
# LOAD MODEL AND THRESHOLD
# --------------------------------------------------

model = joblib.load(MODEL_PATH)
threshold = joblib.load(THRESHOLD_PATH)

# Dataset file contains CSV data despite .xls extension
analytics_df = pd.read_csv(DATASET_PATH)


# --------------------------------------------------
# FASTAPI APP
# --------------------------------------------------

app = FastAPI(
    title="StayPredict API",
    description="Hotel Booking Cancellation Prediction API",
    version="1.0.0"
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://stay-predict.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# INPUT SCHEMA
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
    agent: float
    days_in_waiting_list: int

    customer_type: str
    adr: float

    required_car_parking_spaces: int
    total_of_special_requests: int

    Stay: int
    Total_Guests: int
    Family_Booking: int


# --------------------------------------------------
# HOME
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
def health():

    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "dataset_loaded": analytics_df is not None
    }


# --------------------------------------------------
# SINGLE BOOKING PREDICTION
# --------------------------------------------------

@app.post("/predict")
def predict_cancellation(booking: BookingInput):

    try:

        input_df = pd.DataFrame([booking.model_dump()])

        probabilities = model.predict_proba(input_df)[0]

        cancellation_probability = float(probabilities[1])

        prediction = int(cancellation_probability >= threshold)

        return {
            "prediction": prediction,
            "result": (
                "Cancellation Likely"
                if prediction == 1
                else "Cancellation Unlikely"
            ),
            "cancellation_probability": round(
                cancellation_probability, 4
            ),
            "threshold": threshold
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# --------------------------------------------------
# ANALYTICS DASHBOARD
# --------------------------------------------------

@app.get("/analytics")
def get_analytics():

    try:

        total_bookings = int(len(analytics_df))

        cancelled_bookings = int(
            analytics_df["is_canceled"].sum()
        )

        not_cancelled_bookings = (
            total_bookings - cancelled_bookings
        )

        cancellation_rate = (
            cancelled_bookings / total_bookings * 100
            if total_bookings > 0 else 0
        )

        by_hotel = (
            analytics_df.groupby("hotel")["is_canceled"]
            .mean()
            .mul(100)
            .round(2)
            .to_dict()
        )

        by_month = (
            analytics_df.groupby("arrival_date_month")["is_canceled"]
            .mean()
            .mul(100)
            .round(2)
            .to_dict()
        )

        by_market_segment = (
            analytics_df.groupby("market_segment")["is_canceled"]
            .mean()
            .mul(100)
            .round(2)
            .to_dict()
        )

        by_deposit_type = (
            analytics_df.groupby("deposit_type")["is_canceled"]
            .mean()
            .mul(100)
            .round(2)
            .to_dict()
        )

        return {
            "total_bookings": total_bookings,
            "cancelled_bookings": cancelled_bookings,
            "not_cancelled_bookings": not_cancelled_bookings,
            "cancellation_rate": round(cancellation_rate, 2),
            "by_hotel": by_hotel,
            "by_month": by_month,
            "by_market_segment": by_market_segment,
            "by_deposit_type": by_deposit_type
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# --------------------------------------------------
# BULK CSV PREDICTION
# --------------------------------------------------

@app.post("/predict/batch")
def predict_batch(bookings: list[BookingInput]):

    try:

        if len(bookings) == 0:

            raise HTTPException(
                status_code=400,
                detail="No bookings provided"
            )

        if len(bookings) > 5000:

            raise HTTPException(
                status_code=400,
                detail="Maximum 5000 bookings allowed"
            )

        input_df = pd.DataFrame(
            [booking.model_dump() for booking in bookings]
        )

        probabilities = model.predict_proba(input_df)[:, 1]

        results = []

        for probability in probabilities:

            prediction = int(probability >= threshold)

            results.append({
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

        return results

    except HTTPException:
        raise

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
