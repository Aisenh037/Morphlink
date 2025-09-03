import os
import time
from pymongo import MongoClient
from dotenv import load_dotenv
from datetime import datetime, timedelta

# --- Step 1: Construct the path to the .env file ---
# It expects to be in /autopilot and looks for /backend/.env
dotenv_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env')

# --- DEBUGGING STEP: Print the path we are checking ---
print(f"Attempting to load .env file from: {os.path.abspath(dotenv_path)}")

# --- Step 2: Check if the .env file actually exists ---
if not os.path.exists(dotenv_path):
    print("\n[ERROR] The .env file was NOT found at the expected location.")
    print("Please ensure your Node.js server folder is named 'backend' and is a sibling to this 'autopilot' folder.")
    print("Expected structure: /morphlink/backend/.env")
    exit()

# --- Step 3: Load the .env file and get the DB_URL ---
load_dotenv(dotenv_path=dotenv_path)
MONGO_URI = os.getenv("DB_URL")

# --- Step 4: Validate that the DB_URL was loaded ---
if not MONGO_URI:
    print("\n[ERROR] Found the .env file, but 'DB_URL' is missing or empty inside it.")
    print("Please make sure the .env file contains a line like: DB_URL=mongodb+srv://...")
    exit()

# --- Autopilot Rules ---
HIGH_TRAFFIC_THRESHOLD = 20  # Clicks per minute
COOLDOWN_SECONDS = 180       # 3 minutes

# --- System State ---
system_state = {"is_redirector_scaled_out": False, "last_high_traffic_time": 0}

# --- Database Connection ---
try:
    client = MongoClient(MONGO_URI)
    db = client.get_default_database()
    analytics_collection = db.analytics
    print("Autopilot Brain connected successfully to MongoDB.")
    time.sleep(2) # Pause to show success message
except Exception as e:
    print(f"\n[ERROR] Autopilot Brain failed to connect to MongoDB: {e}")
    print("Please check if your DB_URL is correct and your IP is whitelisted in MongoDB Atlas.")
    exit()

def check_traffic():
    """Checks traffic in the last minute."""
    one_min_ago = datetime.utcnow() - timedelta(minutes=1)
    return analytics_collection.count_documents({'timestamp': {'$gte': one_min_ago}})

def make_decision(clicks):
    """The core logic of the Autopilot Brain."""
    now = time.time()
    status = 'SCALED-OUT' if system_state['is_redirector_scaled_out'] else 'MONOLITH'
    print(f"[{datetime.now().strftime('%H:%M:%S')}] Check. Load: {clicks} clicks/min. Status: {status}")

    is_high_traffic = clicks > HIGH_TRAFFIC_THRESHOLD

    if is_high_traffic:
        system_state['last_high_traffic_time'] = now
        if not system_state['is_redirector_scaled_out']:
            print("\n" + "*"*18 + " AUTOPILOT ACTION " + "*"*18)
            print(f"  High traffic detected! ({clicks} > {HIGH_TRAFFIC_THRESHOLD} clicks/min).")
            print("  Decision: DEPLOY Redirector as a separate microservice.")
            print("  Action: (SIMULATING) Triggering pipeline for 'redirector-service'.")
            print("*"*50 + "\n")
            system_state['is_redirector_scaled_out'] = True
    elif system_state['is_redirector_scaled_out']:
        if (now - system_state['last_high_traffic_time']) > COOLDOWN_SECONDS:
            print("\n" + "*"*18 + " AUTOPILOT ACTION " + "*"*18)
            print(f"  Traffic subsided ({clicks} clicks/min) and cooldown has passed.")
            print("  Decision: MERGE Redirector back into the monolith.")
            print("  Action: (SIMULATING) Scaling down 'redirector-service'.")
            print("*"*50 + "\n")
            system_state['is_redirector_scaled_out'] = False

if __name__ == "__main__":
    print("="*50 + "\n      🧠 Morphlink Autopilot Brain Initialized 🧠\n" + "="*50)
    print(f"Rule 1: Scale out if traffic > {HIGH_TRAFFIC_THRESHOLD} clicks/min.")
    print(f"Rule 2: Merge back after {COOLDOWN_SECONDS}s of low traffic.")
    print("="*50)
    try:
        while True:
            make_decision(check_traffic())
            time.sleep(10)
    except KeyboardInterrupt:
        print("\nAutopilot stopped.")