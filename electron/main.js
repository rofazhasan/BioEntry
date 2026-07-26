const { app, BrowserWindow, ipcMain, screen, Menu, systemPreferences } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

// --- HARDWARE ACCELERATION & MAC COMPATIBILITY SWITCHES ---
// Ensures WebGL and GPU acceleration run smoothly across Intel and Apple Silicon Macs
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('enable-webgl');

// --- SAFE MODE DATABASE (JSON) ---
const DATA_FILE = path.join(app.getPath('userData'), 'bio_data.json');

console.log("Data File:", DATA_FILE);

// In-Memory State
let db = {
    settings: { institute: "", address: "" },
    users: [],       // { id, name, designation, embedding: [], signature: "", created_at }
    attendance: []   // { id, name, timestamp, status }
};

// Load Data
function loadDB() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const raw = fs.readFileSync(DATA_FILE, 'utf-8');
            const data = JSON.parse(raw);
            if (!data.settings) data.settings = { institute: "", address: "" };
            if (!data.users) data.users = [];
            if (!data.attendance) data.attendance = [];
            db = data;
        } else {
            saveDB();
        }
    } catch (e) {
        console.error("DB Load Error:", e);
    }
}

function saveDB() {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
    } catch (e) {
        console.error("DB Save Error:", e);
    }
}

loadDB();

// --- IPC HANDLERS ---

// 0. Settings
ipcMain.handle('db:get-settings', () => db.settings);
ipcMain.handle('db:save-settings', (_, settings) => {
    db.settings = settings;
    saveDB();
    return { success: true };
});

// 1. Register User
ipcMain.handle('db:register-user', (_, { name, designation, embedding, signature }) => {
    try {
        if (db.users.find(u => u.name.trim().toLowerCase() === name.trim().toLowerCase())) {
            return { success: false, message: "User with this name already exists" };
        }
        const newUser = {
            id: Date.now(),
            name: name.trim(),
            designation: designation ? designation.trim() : "Employee",
            embedding: Array.from(embedding || []),
            signature: signature || "",
            created_at: new Date().toISOString()
        };
        db.users.push(newUser);
        saveDB();
        return { success: true };
    } catch (e) {
        return { success: false, message: e.message };
    }
});

// 1.5 Update User
ipcMain.handle('db:update-user', (_, { id, name, designation, embedding, signature }) => {
    const idx = db.users.findIndex(u => u.id === id);
    if (idx === -1) return { success: false, message: "User not found" };

    if (name) db.users[idx].name = name.trim();
    if (designation) db.users[idx].designation = designation.trim();
    if (embedding) db.users[idx].embedding = Array.from(embedding);
    if (signature) db.users[idx].signature = signature;

    saveDB();
    return { success: true };
});

// 2. Get Matching Users
ipcMain.handle('db:get-users-for-matching', () => {
    return db.users.map(u => ({
        id: u.id,
        name: u.name,
        designation: u.designation,
        embedding: u.embedding
    }));
});

// 3. Log Attendance
ipcMain.handle('db:log-attendance', (_, { name }) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const exists = db.attendance.find(a => a.name === name && a.timestamp.startsWith(today));

        if (exists) return { success: true, alreadyLogged: true };

        db.attendance.push({
            id: Date.now(),
            name,
            timestamp: new Date().toISOString(),
            status: "Present"
        });
        saveDB();
        return { success: true, alreadyLogged: false };
    } catch (e) {
        return { success: false, message: e.message };
    }
});

// 3.5 Manual Log Attendance
ipcMain.handle('db:manual-log', (_, { name, timestamp, status }) => {
    try {
        db.attendance.push({
            id: Date.now(),
            name,
            timestamp: timestamp || new Date().toISOString(),
            status: status || "Present"
        });
        saveDB();
        return { success: true };
    } catch (e) {
        return { success: false, message: e.message };
    }
});

// 4. Admin List
ipcMain.handle('db:get-users-list', () => db.users);

// 5. Delete User
ipcMain.handle('db:delete-user', (_, id) => {
    db.users = db.users.filter(u => u.id !== id);
    saveDB();
    return { success: true };
});

// 6. Get Attendance Logs
ipcMain.handle('db:get-attendance', (_, { startDate, endDate }) => {
    const start = startDate || new Date().toISOString().split('T')[0];
    const end = endDate || start;

    return db.attendance.filter(a => {
        const logDate = a.timestamp.split('T')[0];
        return logDate >= start && logDate <= end;
    });
});

// 7. Backup & Restore & Clear Data
ipcMain.handle('db:backup', () => JSON.stringify(db, null, 2));

ipcMain.handle('db:restore', (_, jsonString) => {
    try {
        const data = JSON.parse(jsonString);
        if (data && Array.isArray(data.users)) {
            db = data;
            saveDB();
            return { success: true };
        }
        return { success: false, message: "Invalid backup format" };
    } catch (e) {
        return { success: false, message: e.message };
    }
});

ipcMain.handle('db:clear-all', () => {
    db.users = [];
    db.attendance = [];
    saveDB();
    return { success: true };
});

// 8. System Diagnostics
ipcMain.handle('system:get-info', () => ({
    platform: process.platform,
    arch: process.arch,
    cpus: os.cpus().length,
    cpuModel: os.cpus()[0]?.model || "Apple Silicon / Intel Processor",
    totalMemGB: (os.totalmem() / (1024 ** 3)).toFixed(1),
    electronVersion: process.versions.electron,
    nodeVersion: process.versions.node,
    chromeVersion: process.versions.chrome
}));

// --- WINDOW ---
let mainWindow;

function createWindow() {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;

    mainWindow = new BrowserWindow({
        width: 1280,
        height: 900,
        minWidth: 1024,
        minHeight: 700,
        title: "BioEntry Pro Enterprise",
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
            webSecurity: false
        },
    });

    if (process.env.VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    const menuTemplate = [
        { label: "App", submenu: [{ role: 'quit' }] },
        { label: "View", submenu: [{ role: 'reload' }, { role: 'toggleDevTools' }] }
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate));
}

app.whenReady().then(async () => {
    // Request macOS Camera Permissions if supported
    if (process.platform === 'darwin' && systemPreferences.askForMediaAccess) {
        try {
            await systemPreferences.askForMediaAccess('camera');
        } catch (e) {
            console.log("Media access request exception:", e);
        }
    }
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

