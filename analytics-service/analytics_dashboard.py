import os
import time
from pymongo import MongoClient
from dotenv import load_dotenv
import psutil
from datetime import datetime, timedelta

# --- Step 1: Construct the path to the .env file ---
# The script assumes your 'backend'/'morphlink-server' folder is a sibling to this 'analytics-service' folder.
# __file__ is the current script's path. os.path.dirname gets its directory. '..' goes up one level.
dotenv_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env')

# --- DEBUGGING STEP: Print the path we are checking ---
print(f"Attempting to load .env file from: {os.path.abspath(dotenv_path)}")

# --- Step 2: Check if the .env file actually exists at that path ---
if not os.path.exists(dotenv_path):
    print("\n[ERROR] The .env file was NOT found at the expected location.")
    print("Please ensure your project structure is correct and the file is named '.env'")
    print("Expected structure: /morphlink/backend/.env")
    exit() # Stop the script if the config file is missing

# --- Step 3: Load the .env file ---
load_dotenv(dotenv_path=dotenv_path)
MONGO_URI = os.getenv("DB_URL")

# --- Step 4: Validate that the DB_URL was loaded correctly ---
if not MONGO_URI:
    print("\n[ERROR] Found the .env file, but 'DB_URL' is missing or empty inside it.")
    print("Please make sure the .env file contains a line like: DB_URL=mongodb+srv://...")
    exit()

# --- Database Connection ---
try:
    client = MongoClient(MONGO_URI)
    # The database name is part of the connection string, so get_default_database() works.
    db = client.get_default_database()
    analytics_collection = db.analytics
    print("Dashboard connected successfully to MongoDB.")
    time.sleep(2) # Pause for 2 seconds to show the success message
except Exception as e:
    print(f"\n[ERROR] An error occurred connecting to MongoDB: {e}")
    print("Please check if your DB_URL is correct and your IP is whitelisted in MongoDB Atlas.")
    exit()

def get_metrics():
    """Fetches system and click metrics."""
    cpu = psutil.cpu_percent(interval=1)
    mem = psutil.virtual_memory().percent
    
    one_min_ago = datetime.utcnow() - timedelta(minutes=1)
    clicks_last_min = analytics_collection.count_documents({'timestamp': {'$gte': one_min_ago}})

    pipeline = [
        {'$group': {'_id': '$urlCode', 'count': {'$sum': 1}}},
        {'$sort': {'count': -1}},
        {'$limit': 5}
    ]
    top_links = list(analytics_collection.aggregate(pipeline))
    return cpu, mem, clicks_last_min, top_links

def display_dashboard(cpu, mem, clicks, links):
    """Clears the console and prints the dashboard."""
    os.system('cls' if os.name == 'nt' else 'clear')
    print("="*45 + f"\n  🚀 MORPHLINK REAL-TIME SENSES DASHBOARD 🚀\n" + "="*45)
    print(f"Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
    print(f"--- System ---\n  CPU: {cpu}%   Memory: {mem}%\n")
    print(f"--- Traffic ---\n  Redirects (last 60s): {clicks}\n")
    print("--- Top 5 Links ---")
    if links:
        for link in links: print(f"  - /{link['_id']}: {link['count']} clicks")
    else: print("  No activity yet.")
    print("\n" + "="*45 + "\n(Watching... Press Ctrl+C to exit)")

if __name__ == "__main__":
    try:
        while True:
            cpu, mem, clicks, links = get_metrics()
            display_dashboard(cpu, mem, clicks, links)
            time.sleep(5)
    except KeyboardInterrupt:
        print("\nDashboard stopped.")