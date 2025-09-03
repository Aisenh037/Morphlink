import os
import tkinter as tk
from tkinter import ttk, font
import threading
import time
from pymongo import MongoClient
from dotenv import load_dotenv
import psutil
from datetime import datetime, timedelta

class DashboardApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Morphlink Senses Dashboard")
        self.root.geometry("450x400")
        self.root.configure(bg='#2d3436')

        # --- Style Configuration ---
        style = ttk.Style()
        style.theme_use('clam')
        style.configure("TFrame", background="#2d3436")
        style.configure("TLabel", background="#2d3436", foreground="white", font=("Segoe UI", 10))
        style.configure("Header.TLabel", font=("Segoe UI", 16, "bold"), foreground="#0984e3")
        style.configure("Metric.TLabel", font=("Segoe UI", 12, "bold"), foreground="#fdcb6e")
        style.configure("Status.TLabel", font=("Segoe UI", 10, "italic"))
        
        # --- UI Layout ---
        main_frame = ttk.Frame(root, padding="20")
        main_frame.pack(fill=tk.BOTH, expand=True)
        ttk.Label(main_frame, text="🚀 Senses Dashboard", style="Header.TLabel").pack(pady=(0, 20))

        # --- Metrics Display ---
        self.metrics = {
            "cpu": tk.StringVar(value="--%"),
            "mem": tk.StringVar(value="--%"),
            "clicks": tk.StringVar(value="--"),
            "status": tk.StringVar(value="Connecting..."),
            "top_links": tk.StringVar(value="N/A")
        }
        
        self.create_metric_display(main_frame, "System CPU:", self.metrics["cpu"])
        self.create_metric_display(main_frame, "System Memory:", self.metrics["mem"])
        ttk.Separator(main_frame, orient='horizontal').pack(fill='x', pady=15)
        self.create_metric_display(main_frame, "Redirector Traffic (60s):", self.metrics["clicks"])
        
        ttk.Label(main_frame, text="Top Links:", style="TLabel").pack(anchor="w", pady=(15, 5))
        ttk.Label(main_frame, textvariable=self.metrics["top_links"], style="Metric.TLabel", wraplength=400).pack(anchor="w")

        self.status_label = ttk.Label(root, textvariable=self.metrics["status"], style="Status.TLabel", padding=(10, 5))
        self.status_label.pack(side=tk.BOTTOM, fill=tk.X)

        self.db_client = None
        self.analytics_collection = None
        self.connect_and_start_refresh()

    def create_metric_display(self, parent, label_text, string_var):
        frame = ttk.Frame(parent)
        frame.pack(fill='x', pady=5)
        ttk.Label(frame, text=label_text, style="TLabel").pack(side=tk.LEFT)
        ttk.Label(frame, textvariable=string_var, style="Metric.TLabel").pack(side=tk.RIGHT)

    def connect_and_start_refresh(self):
        try:
            dotenv_path = os.path.join(os.path.dirname(__file__), '..', 'backend', '.env')
            load_dotenv(dotenv_path=dotenv_path)
            mongo_uri = os.getenv("DB_URL")
            if not mongo_uri:
                self.metrics["status"].set("Error: DB_URL not found in .env")
                return

            self.db_client = MongoClient(mongo_uri, serverSelectionTimeoutMS=5000)
            db = self.db_client.get_default_database()
            self.analytics_collection = db.analytics
            self.metrics["status"].set("Status: Connected to MongoDB")
            self.status_label.configure(foreground="#2ecc71")
            self.refresh_data()
        except Exception as e:
            self.metrics["status"].set("Error: DB connection failed.")
            self.status_label.configure(foreground="#e74c3c")
            print(e)
            self.db_client = None

    def refresh_data(self):
        self.metrics["cpu"].set(f"{psutil.cpu_percent()}%")
        self.metrics["mem"].set(f"{psutil.virtual_memory().percent}%")
        
        # *** THE FIX IS HERE ***
        # Instead of 'if self.analytics_collection:', we use 'is not None'.
        if self.analytics_collection is not None:
            try:
                one_min_ago = datetime.utcnow() - timedelta(minutes=1)
                clicks_last_min = self.analytics_collection.count_documents({'timestamp': {'$gte': one_min_ago}})
                self.metrics["clicks"].set(str(clicks_last_min))

                pipeline = [{'$group': {'_id': '$urlCode', 'count': {'$sum': 1}}}, {'$sort': {'count': -1}}, {'$limit': 5}]
                top_links = list(self.analytics_collection.aggregate(pipeline))
                top_links_str = "\n".join([f"/{link['_id']} ({link['count']} clicks)" for link in top_links]) or "No activity yet."
                self.metrics["top_links"].set(top_links_str)
            except Exception:
                self.metrics["status"].set("Error: DB metrics fetch failed.")
                self.status_label.configure(foreground="#e74c3c")

        self.root.after(5000, self.refresh_data)

if __name__ == "__main__":
    root = tk.Tk()
    app = DashboardApp(root)
    root.mainloop()