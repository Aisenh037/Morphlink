import os
import tkinter as tk
from tkinter import ttk, scrolledtext
import time
from pymongo import MongoClient
from dotenv import load_dotenv
from datetime import datetime, timedelta

class AutopilotApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Morphlink Autopilot Brain (v2.0)")
        self.root.geometry("600x500")
        self.root.configure(bg='#2c3e50')

        # --- Style Configuration ---
        style = ttk.Style()
        style.theme_use('clam')
        style.configure("TFrame", background="#2c3e50")
        style.configure("TLabel", background="#2c3e50", foreground="white", font=("Segoe UI", 10))
        style.configure("Header.TLabel", font=("Segoe UI", 16, "bold"), foreground="#ecf0f1")
        style.configure("SubHeader.TLabel", font=("Segoe UI", 10, "italic"), foreground="#bdc3c7")
        style.configure("Metric.TLabel", font=("Segoe UI", 14, "bold"))
        style.configure("Status.TLabel", font=("Segoe UI", 18, "bold"), padding=10, relief="ridge", anchor="center")
        
        main_frame = ttk.Frame(root, padding="20")
        main_frame.pack(fill=tk.BOTH, expand=True)
        ttk.Label(main_frame, text="🧠 Autopilot Brain", style="Header.TLabel").pack()
        ttk.Label(main_frame, text="Intelligent State Machine Controller", style="SubHeader.TLabel").pack(pady=(0, 20))

        # --- UI State Variables ---
        self.current_status_text = tk.StringVar(value="INITIALIZING")
        self.status_label = ttk.Label(main_frame, textvariable=self.current_status_text, style="Status.TLabel")
        self.status_label.pack(fill='x', pady=10)

        self.current_traffic_text = tk.StringVar(value="-- clicks/min")
        self.timer_text = tk.StringVar(value="")
        ttk.Label(main_frame, text="Current Redirector Load:", style="TLabel").pack(pady=(10,0))
        ttk.Label(main_frame, textvariable=self.current_traffic_text, style="Metric.TLabel", foreground="#3498db").pack()
        ttk.Label(main_frame, textvariable=self.timer_text, style="SubHeader.TLabel").pack()

        ttk.Label(main_frame, text="Decision Log:", style="TLabel").pack(anchor="w", pady=(20, 5))
        self.log_area = scrolledtext.ScrolledText(main_frame, height=10, width=70, wrap=tk.WORD, bg="#34495e", fg="white", font=("Consolas", 9))
        self.log_area.pack(expand=True, fill="both")
        self.log_area.configure(state='disabled')
        
        # --- Backend and State Machine ---
        self.analytics_collection = None
        self.state = "INITIALIZING" 
        self.state_timer_start = 0
        self.config = {"threshold": 20, "duration": 120}
        
        self.connect_and_start_loop()

    def log_message(self, msg, level="INFO"):
        timestamp = datetime.now().strftime('%H:%M:%S')
        full_msg = f"[{timestamp}] [{level}] {msg}\n"
        self.log_area.configure(state='normal')
        self.log_area.insert(tk.END, full_msg)
        self.log_area.configure(state='disabled')
        self.log_area.see(tk.END)

    def update_ui(self):
        self.current_status_text.set(self.state)
        color_map = {
            "MONITORING": "#27ae60", "ESCALATING": "#f1c40f",
            "SCALED_OUT": "#e67e22", "DEESCALATING": "#3498db",
            "INITIALIZING": "#7f8c8d"
        }
        self.status_label.configure(background=color_map.get(self.state, "#c0392b"), foreground="white")
        
        if self.state in ["ESCALATING", "DEESCALATING"]:
            elapsed = int(time.time() - self.state_timer_start)
            remaining = self.config["duration"] - elapsed
            action = "Scaling out" if self.state == "ESCALATING" else "Merging back"
            self.timer_text.set(f"{action} in {remaining}s if conditions persist...")
        else:
            self.timer_text.set("")

    def connect_and_start_loop(self):
        try:
            dotenv_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env')
            load_dotenv(dotenv_path=dotenv_path)
            mongo_uri = os.getenv("DB_URL")
            if not mongo_uri: self.log_message("DB_URL not found", "ERROR"); return

            client = MongoClient(mongo_uri, serverSelectionTimeoutMS=5000)
            db = client.get_default_database()
            self.analytics_collection = db.analytics
            self.log_message("Brain connected to MongoDB.")
            self.state = "MONITORING"
            self.decision_loop()
        except Exception as e:
            self.log_message(f"DB connection failed: {e}", "ERROR")

    def decision_loop(self):
        # *** THE FIX IS HERE ***
        # Instead of 'if not self.analytics_collection:', we use 'is None'.
        if self.analytics_collection is None:
            self.log_message("DB connection lost. Retrying...", "ERROR")
            self.root.after(10000, self.connect_and_start_loop)
            return

        one_min_ago = datetime.utcnow() - timedelta(minutes=1)
        clicks = self.analytics_collection.count_documents({'timestamp': {'$gte': one_min_ago}})
        self.current_traffic_text.set(f"{clicks} clicks/min")
        is_high_traffic = clicks > self.config["threshold"]
        
        # --- State Machine Logic (no changes needed here) ---
        if self.state == "MONITORING":
            if is_high_traffic:
                self.log_message(f"High traffic detected ({clicks}). Entering ESCALATING state.")
                self.state = "ESCALATING"
                self.state_timer_start = time.time()
        elif self.state == "ESCALATING":
            if not is_high_traffic:
                self.log_message(f"Traffic spike was brief ({clicks}). Returning to MONITORING.")
                self.state = "MONITORING"
            elif (time.time() - self.state_timer_start) >= self.config["duration"]:
                self.log_message(f"High traffic sustained for {self.config['duration']}s. Scaling out!", "ACTION")
                self.log_message("(SIMULATING) Deploying Redirector as Microservice.", "ACTION")
                self.state = "SCALED_OUT"
        elif self.state == "SCALED_OUT":
            if not is_high_traffic:
                self.log_message(f"Traffic subsided ({clicks}). Entering DEESCALATING (cooldown).")
                self.state = "DEESCALATING"
                self.state_timer_start = time.time()
        elif self.state == "DEESCALATING":
            if is_high_traffic:
                self.log_message(f"Traffic spiked during cooldown ({clicks})! Aborting merge.", "ACTION")
                self.state = "SCALED_OUT"
            elif (time.time() - self.state_timer_start) >= self.config["duration"]:
                self.log_message(f"Sustained low traffic for {self.config['duration']}s. Merging back.", "ACTION")
                self.log_message("(SIMULATING) Merging Redirector back into Monolith.", "ACTION")
                self.state = "MONITORING"
        
        self.update_ui()
        self.root.after(5000, self.decision_loop)

if __name__ == "__main__":
    root = tk.Tk()
    app = AutopilotApp(root)
    root.mainloop()