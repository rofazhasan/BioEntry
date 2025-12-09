# BioEntry Pro v6.0 (Enterprise Edition)

**BioEntry Pro** is a state-of-the-art, cross-platform Attendance Management System built with Electron, React, and TensorFlow.js. It features "Sci-Fi" aesthetics, advanced biometric verification (face mesh, iris tracking), and deep analytics.

![BioEntry Pro](https://via.placeholder.com/800x400?text=BioEntry+Pro+Dashboard)

## 🚀 Features

### 1. Advanced Biometrics (Privacy-First)
*   **Face Mesh Technology**: Uses `@vladmandic/human` for real-time 468-point face mesh analysis.
*   **Liveness Checks**: Analyzes blink rate, nose depth, and face symmetry to prevent spoofing.
*   **Client-Side AI**: All processing happens locally on the GPU. No data is sent to the cloud.

### 2. Analytics Engine (Deep Insights)
*   **Real-time Dashboard**: Track Present/Absent counts instantly.
*   **Peak Arrival Analysis**: Visual line charts identifying busy entry hours.
*   **Late Tracker**: Automatically flags frequent latecomers (>9:30 AM).
*   **Department Disaggregation**: Breakdown of attendance by role/designation.

### 3. Professional Reporting
*   **PDF Export**: Generate official attendance sheets with:
    *   Institute Name & Address Header.
    *   Precise Timestamps (e.g., `25,Dec,2025(Mon Time:8:30 AM)`).
    *   **Digital Signatures**: Embedded authentic signatures in the report.

### 4. Admin Administration
*   **User Management**: Register, specific edit, and manage profiles.
*   **Security**: modify user data like photo, signature and basic info.
*   **Settings**: Configure Institute details directly from the dashboard.

## 🛠 Tech Stack

*   **Core**: [Electron](https://www.electronjs.org/) (Cross-platform Desktop App)
*   **Frontend**: [React](https://react.dev/) + [Vite](https://vitejs.dev/)
*   **Styling**: [TailwindCSS](https://tailwindcss.com/) (Glassmorphism UI)
*   **AI/ML**: [Human.js](https://github.com/vladmandic/human) (TensorFlow.js)
*   **Database**: JSON (Local Embedded Safe Storage)
*   **Charts**: Chart.js & React-Chartjs-2

## 📦 Installation & Setup

### Prerequisites
*   Node.js (v18 or higher)
*   npm or yarn

### Build from Source

```bash
# 1. Clone the repository
git clone https://github.com/rofazhasan/BioEntry-Pro.git
cd BioEntry-Pro

# 2. Install Dependencies
npm install

# 3. Run in Development Mode
npm run dev
# (In a separate terminal)
npm run electron:start

# 4. Build for Production (Mac/Windows)
npm run build
```

## 👨‍💻 Developer

**Md. Rofaz Hasan Rafiu**
*   Full Stack Developer & AI Engineer
*   [LinkedIn](https://www.linkedin.com/in/md-rofaz-hasan-rafiu)
*   [GitHub](https://github.com/rofazhasan)

## 📄 License
Copyright © 2025 BioEntry Systems. All Rights Reserved.
