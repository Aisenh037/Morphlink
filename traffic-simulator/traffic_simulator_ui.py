import tkinter as tk
from tkinter import ttk, messagebox, simpledialog
import threading
import requests
import time

class TrafficSimulatorApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Morphlink Traffic Simulator")
        self.root.geometry("450x350")

        # --- Style Configuration ---
        style = ttk.Style()
        style.theme_use('clam')
        style.configure("TButton", padding=6, font=("Segoe UI", 10))
        style.configure("TLabel", font=("Segoe UI", 10))
        style.configure("Header.TLabel", font=("Segoe UI", 14, "bold"))
        
        main_frame = ttk.Frame(root, padding="20")
        main_frame.pack(fill=tk.BOTH, expand=True)

        ttk.Label(main_frame, text="🚦 Traffic Simulator", style="Header.TLabel").pack(pady=(0, 20))

        # --- State ---
        self.api_url = "http://localhost:5000"
        self.auth_token = None
        self.latest_url_code = None
        self.status_text = tk.StringVar(value="Status: Not Authenticated")

        # --- UI Elements ---
        self.auth_button = ttk.Button(main_frame, text="1. Authenticate (Register/Login)", command=self.authenticate)
        self.auth_button.pack(fill='x', pady=5)

        self.create_link_button = ttk.Button(main_frame, text="2. Create New Short Link", command=self.create_short_link, state=tk.DISABLED)
        self.create_link_button.pack(fill='x', pady=5)

        self.generate_traffic_button = ttk.Button(main_frame, text="3. Generate High Traffic Spike", command=self.generate_traffic, state=tk.DISABLED)
        self.generate_traffic_button.pack(fill='x', pady=5)
        
        ttk.Separator(main_frame, orient='horizontal').pack(fill='x', pady=20)
        
        self.status_label = ttk.Label(main_frame, textvariable=self.status_text, wraplength=400)
        self.status_label.pack()

    def authenticate(self):
        email = simpledialog.askstring("Login", "Enter email:", parent=self.root)
        password = simpledialog.askstring("Login", "Enter password (will register if new):", parent=self.root, show='*')
        if not email or not password: return

        try:
            # Try to log in first
            res = requests.post(f"{self.api_url}/api/auth/login", json={"email": email, "password": password})
            if res.status_code != 200: # If login fails, try to register
                requests.post(f"{self.api_url}/api/auth/register", json={"name": "sim_user", "email": email, "password": password})
                res = requests.post(f"{self.api_url}/api/auth/login", json={"email": email, "password": password})
            
            res.raise_for_status()
            self.auth_token = res.json()['token']
            self.status_text.set(f"Status: Authenticated for {email}")
            self.create_link_button.config(state=tk.NORMAL)
            messagebox.showinfo("Success", "Authentication successful!")
        except requests.exceptions.RequestException as e:
            messagebox.showerror("Error", f"Authentication failed: {e}")

    def create_short_link(self):
        headers = {"Content-Type": "application/json", "x-auth-token": self.auth_token}
        try:
            res = requests.post(f"{self.api_url}/api/links", headers=headers, json={"longUrl": "https://www.google.com"})
            res.raise_for_status()
            data = res.json()
            self.latest_url_code = data['urlCode']
            self.status_text.set(f"Status: Created new link: /{self.latest_url_code}")
            self.generate_traffic_button.config(state=tk.NORMAL)
        except requests.exceptions.RequestException as e:
            messagebox.showerror("Error", f"Could not create link: {e}")

    def generate_traffic(self):
        if not self.latest_url_code:
            messagebox.showwarning("Warning", "Please create a link first.")
            return
        
        # Disable button to prevent multiple clicks
        self.generate_traffic_button.config(state=tk.DISABLED)
        self.status_text.set(f"Status: Generating 30 requests to /{self.latest_url_code}...")
        
        # Run traffic generation in a separate thread to keep UI responsive
        threading.Thread(target=self._traffic_worker, daemon=True).start()

    def _traffic_worker(self):
        url = f"{self.api_url}/{self.latest_url_code}"
        try:
            for i in range(30):
                requests.get(url, timeout=5)
                self.root.after(0, lambda i=i: self.status_text.set(f"Status: Request {i+1}/30 sent..."))
                time.sleep(1) # 1 request per second
            self.root.after(0, lambda: self.status_text.set(f"Status: Traffic burst complete! Watch the Autopilot."))
        except requests.exceptions.RequestException as e:
            self.root.after(0, lambda: messagebox.showerror("Error", f"Traffic generation failed: {e}"))
        finally:
            # Re-enable the button on the main thread
            self.root.after(0, lambda: self.generate_traffic_button.config(state=tk.NORMAL))


if __name__ == "__main__":
    root = tk.Tk()
    app = TrafficSimulatorApp(root)
    root.mainloop()