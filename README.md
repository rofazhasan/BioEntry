# BioEntry Pro v6.0 (Enterprise Universal Edition)

**BioEntry Pro** is a state-of-the-art, cross-platform Attendance Management System built with Electron, React, and TensorFlow.js (`@vladmandic/human`). It features "Sci-Fi" aesthetics, adaptive AI hardware acceleration (WebGL $\rightarrow$ WASM $\rightarrow$ CPU), multi-camera switching, universal macOS architecture binaries (Apple Silicon M1/M2/M3/M4 & Intel x64), Excel/PDF reporting, and data backup/restore capabilities.

---

## 🚀 Features

### 1. Universal macOS & Adaptive AI Engine
* **Universal macOS Compatibility**: Native support for **all** Apple Silicon MacBooks (M1/M2/M3/M4) and Intel x64 Macs across all macOS versions.
* **Multi-Backend AI Acceleration (`humanEngine`)**: Automatically selects best hardware backend: `WebGL (GPU)` $\rightarrow$ `WASM (CPU Accelerated)` $\rightarrow$ `CPU (Standard Fallback)`.
* **Multi-Camera Device Selector**: Switch seamlessly between built-in FaceTime HD camera, external USB webcams, or iPhone Continuity Camera on Mac.

### 2. Biometric Verification & HUD
* **Face Mesh & Iris Tracking**: 468-point facial landmark mesh analysis for precision matching.
* **Liveness & Anti-Spoofing Check**: Real-time eye distance, nose depth, and face symmetry analysis.
* **Web Audio Sound Feedback**: Audio chime confirmation upon successful attendance verification.
* **Quick Manual Check-in**: Admin override popup for manual employee check-in.

### 3. Reporting & Enterprise Analytics
* **Excel (.xlsx) & PDF Export**: Export attendance logs with institute header, timestamps, and digital signatures.
* **Deep Analytics**: Track daily check-in trends, peak arrival hours, late arrival flags (>9:30 AM), and role distribution.

### 4. Admin & Data Management
* **Instant Search**: Search employee table by name or designation.
* **Backup & Restore**: Download complete database backup as JSON and restore seamlessly.
* **Database Management**: Edit user profiles, rescan face vectors, update signatures, or clear database with safety confirmation.

---

## 🛠 Tech Stack

* **Core**: [Electron](https://www.electronjs.org/) (Cross-platform Desktop App)
* **Frontend**: [React](https://react.dev/) + [Vite](https://vitejs.dev/)
* **Styling**: [TailwindCSS](https://tailwindcss.com/) (Glassmorphism Dark Theme)
* **AI Engine**: [Human.js](https://github.com/vladmandic/human) (TensorFlow.js)
* **Database**: JSON (Local Embedded Safe Storage)
* **Export Utilities**: jsPDF, AutoTable, XLSX

---

## 📦 Building macOS Installers

```bash
# Clone the repository
git clone https://github.com/rofazhasan/BioEntry.git
cd BioEntry

# Install Dependencies
npm install

# Run in Development Mode
npm run dev
# (In a separate terminal)
npm run electron:start

# Build Universal macOS Installer (M1/M2/M3/M4 + Intel)
npm run build:mac-universal

# Build Apple Silicon M-Series Installer
npm run build:mac-arm64

# Build Intel x64 Mac Installer
npm run build:mac-x64
```

Generated `.dmg` installers will be located in the `dist_app/` folder:
- `BioEntry Pro-6.0.0-universal.dmg` (Universal Mac Installer for all MacBooks)
- `BioEntry Pro-6.0.0-arm64.dmg` (Apple Silicon M1/M2/M3/M4)
- `BioEntry Pro-6.0.0.dmg` (Intel x64)

---

## 👨‍💻 Developer

**Md. Rofaz Hasan Rafiu**
* Full Stack Developer & AI Engineer
* [LinkedIn](https://www.linkedin.com/in/md-rofaz-hasan-rafiu)
* [GitHub](https://github.com/rofazhasan)

---

## 📄 License
Copyright © 2024-2026 BioEntry Systems. All Rights Reserved.
