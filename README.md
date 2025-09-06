# Morphlink: The Intelligent, Self-Evolving URL Shortener

Morphlink is a modern, full-stack URL shortener built with the MERN stack (MongoDB, Express, React, Node.js). It goes beyond simple link shortening by incorporating a modular backend, real-time analytics, and a sophisticated, automated control system designed to adapt its own architecture based on traffic load.

This project serves as a powerful demonstration of building intelligent, self-regulating web applications that can truly take care of themselves.

 

## 🚀 Core Features

* **Secure User Authentication**: Full registration and login system using JWT for secure, session-based access.
* **Dynamic Link Management**: Authenticated users can create, view, and manage their own short links through an intuitive dashboard.
* **High-Performance Redirects**: A fast and efficient redirection service to handle high volumes of traffic.
* **Real-Time Analytics**: Each link comes with a detailed analytics page showing total clicks, timestamps, IP addresses, and user agents.
* **Polished UI with Theme Switching**: A professional user interface with a persistent light/dark mode toggle for a great user experience.

## ✨ The Intelligent Brain: A Self-Evolving Architecture

The true innovation of Morphlink is its ability to dynamically reconfigure its own architecture in response to real-world traffic, without any human intervention.

1.  **The Senses**: A real-time **Analytics Dashboard** (built in Python with Tkinter) provides live observability into system metrics and traffic patterns by reading from the shared database.

2.  **The Brain**: A standalone **Autopilot Controller** (built in Python with Tkinter) acts as the system's brain. It follows a key rule:
    > If redirector traffic remains high for **more than two minutes**, the system's architecture must change to handle the sustained load.

3.  **Magical Transformation**: When the Brain detects a sustained traffic spike, it makes an API call to the main server (the "Mothership"). The Mothership then **spawns the Redirector module as a separate microservice process**. A proxy server seamlessly reroutes high-volume traffic to this new, dedicated service. When traffic subsides for a sustained two-minute period, the Brain commands the Mothership to **terminate the microservice process and merge its functionality back** into the monolith to conserve resources.

## 🛠️ Technology Stack

* **Frontend**: React, React Router, Axios, `jwt-decode`, `react-icons`
* **Backend (Mothership)**: Node.js, Express, Mongoose, `child_process`
* **Proxy**: Node.js, Express, `http-proxy-middleware`
* **Database**: MongoDB (via MongoDB Atlas)
* **Authentication**: JSON Web Tokens (JWT), bcryptjs
* **Monitoring & Control**: Python, Tkinter, PyMongo, Psutil, Requests

---

## ⚙️ Running the Project Locally

To run the complete Morphlink ecosystem, you will need multiple terminals open simultaneously. This guide assumes you have already set up your project structure and `.env` files as described.

### Prerequisites
* **Node.js and npm**: Required for the backend, proxy, and frontend.
* **Python and pip**: Required for the Senses Dashboard, Autopilot Brain, and Traffic Simulator.
* **A MongoDB Atlas Account**: A cloud database is required for all services to communicate.

---

### Step 2: Run the Backend Monolith (Terminal 1)

This terminal will run the core "Mothership" application. It manages all API logic and controls the lifecycle of the Redirector microservice.

1.  **Navigate to the backend directory:**
    ```bash
    cd backend
    ```

2.  **Install dependencies** (if you haven't already):
    ```bash
    npm install
    ```

3.  **Start the server:**
    ```bash
    npm start
    ```
    Keep this terminal open. You should see a confirmation message:
    `🚀 Morphlink Mothership (Monolith) running on http://localhost:5000`

---

### Step 3: Run the Python Control Panels (Terminals 2 & 3)

These GUI applications are your command center for monitoring and observing the live system.

#### Senses Dashboard (Terminal 2)
This window provides a real-time view of your application's traffic and health.

1.  **Open a new terminal.**
2.  **Navigate to the analytics service directory:**
    ```bash
    cd analytics-service
    ```
3.  **Install Python dependencies** (if you haven't already):
    ```bash
    pip install -r requirements.txt
    ```
4.  **Run the dashboard script:**
    ```bash
    python senses_dashboard_ui.py
    ```
    A new GUI window will pop up, showing live metrics.

#### Autopilot Brain (Terminal 3)
This window shows the state of the system's architecture and the decisions the Brain is making.

1.  **Open a third terminal.**
2.  **Navigate to the autopilot directory:**
    ```bash
    cd autopilot
    ```
3.  **Install Python dependencies** (if you haven't already):
    ```bash
    pip install -r requirements.txt
    ```
4.  **Run the autopilot script:**
    ```bash
    python autopilot_ui.py
    ```
    A second GUI window will pop up, showing the system's current state (e.g., `MONITORING`).

---

### Step 4: Run the Traffic Simulator (Terminal 4)

This GUI replaces the need for command-line tools like `curl` and allows you to easily test the entire system's intelligence.

1.  **Open a fourth terminal.**
2.  **Navigate to the traffic simulator directory:**
    ```bash
    cd traffic-simulator
    ```
3.  **Install Python dependencies** (if you haven't already):
    ```bash
    pip install -r requirements.txt
    ```
4.  **Run the simulator script:**
    ```bash
    python traffic_simulator_ui.py
    ```
    A third GUI window will pop up. Use this control panel to authenticate, create links, and generate traffic spikes. When you generate traffic, watch the Senses and Autopilot windows to see your self-evolving application in action!

## 📜 License

This project is open-source and available under the MIT License.
