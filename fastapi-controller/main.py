import os
import time
import asyncio
from pymongo import MongoClient
from dotenv import load_dotenv
from datetime import datetime, timedelta
import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# --- 1. Configuration & Setup ---
app = FastAPI(title="Morphlink Autopilot Brain")

# Allow requests from your frontend (or anywhere for local testing)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load config from the backend's .env file for easy development
# In production, these will be set directly in Render's environment
dotenv_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env')
load_dotenv(dotenv_path=dotenv_path)

MONGO_URI = os.getenv("DB_URL")
RENDER_API_KEY = os.getenv("RENDER_API_KEY") 
RENDER_REDIRECTOR_ID = os.getenv("RENDER_REDIRECTOR_ID") 

# --- 2. State Machine & Rules ---
# This dictionary holds the live state of our system
system_state = {
    "state": "INITIALIZING",
    "last_check": None,
    "current_traffic": 0
}
config = {"threshold": 20, "duration": 120} # 2 minutes

# --- 3. Database Connection ---
try:
    client = MongoClient(MONGO_URI)
    db = client.get_default_database()
    analytics_collection = db.analytics
    print("FastAPI Controller connected to MongoDB successfully.")
except Exception as e:
    print(f"FATAL: Could not connect to MongoDB. {e}")
    # In a real app, you might want to exit or have a retry mechanism
    analytics_collection = None

# --- 4. API Endpoints (The Senses) ---
@app.get("/api/status")
async def get_status():
    """Provides the current state of the Autopilot Brain for a web dashboard."""
    return system_state

@app.get("/api/metrics")
async def get_metrics():
    """Provides real-time traffic metrics."""
    if analytics_collection is None: # Corrected check here as well
        raise HTTPException(status_code=503, detail="Database connection not available")
        
    clicks_last_min = analytics_collection.count_documents({
        'timestamp': {'$gte': datetime.utcnow() - timedelta(minutes=1)}
    })
    return {"clicks_last_minute": clicks_last_min}

# --- 5. The Brain's Core Logic ---
def set_redirector_instances(count: int):
    """Makes a real API call to Render to scale the redirector service."""
    if not RENDER_API_KEY or not RENDER_REDIRECTOR_ID:
        print(f"ACTION: (SIMULATED) Set redirector instances to {count}. Render API keys not configured.")
        return

    url = f"https://api.render.com/v1/services/{RENDER_REDIRECTOR_ID}/scale"
    headers = {"Authorization": f"Bearer {RENDER_API_KEY}", "Content-Type": "application/json"}
    payload = {"numInstances": count}
    
    try:
        response = requests.post(url, headers=headers, json=payload)
        response.raise_for_status()
        print(f"SUCCESS: Render API call to set instances to {count} was successful.")
    except requests.exceptions.RequestException as e:
        print(f"ERROR: Render API call failed: {e.response.text if e.response else e}")

async def decision_loop():
    """The main loop that runs in the background to make decisions."""
    state_timer_start = 0
    while True:
        # *** THE FIX IS HERE ***
        if analytics_collection is not None:
            try:
                clicks = analytics_collection.count_documents({'timestamp': {'$gte': datetime.utcnow() - timedelta(minutes=1)}})
                system_state.update({"current_traffic": clicks, "last_check": datetime.utcnow().isoformat()})
                is_high_traffic = clicks > config["threshold"]
                
                # The intelligent state machine logic
                current_state = system_state["state"]
                if current_state == "MONITORING" and is_high_traffic:
                    system_state["state"] = "ESCALATING"; state_timer_start = time.time()
                elif current_state == "ESCALATING":
                    if not is_high_traffic: system_state["state"] = "MONITORING"
                    elif (time.time() - state_timer_start) >= config["duration"]:
                        set_redirector_instances(1); system_state["state"] = "SCALED_OUT"
                elif current_state == "SCALED_OUT" and not is_high_traffic:
                    system_state["state"] = "DEESCALATING"; state_timer_start = time.time()
                elif current_state == "DEESCALATING":
                    if is_high_traffic: system_state["state"] = "SCALED_OUT"
                    elif (time.time() - state_timer_start) >= config["duration"]:
                        set_redirector_instances(0); system_state["state"] = "MONITORING"
            except Exception as e:
                print(f"Error in decision loop: {e}")
        await asyncio.sleep(15) # Check every 15 seconds

# --- 6. Application Startup Event ---
@app.on_event("startup")
async def startup_event():
    """This function runs once when the FastAPI server starts."""
    system_state["state"] = "MONITORING"
    # Start the decision_loop as a background task that runs forever
    asyncio.create_task(decision_loop())
    print("🚀 FastAPI Controller is running and Brain has been activated.")