const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // User Management
    registerUser: (data) => ipcRenderer.invoke('db:register-user', data),
    updateUser: (data) => ipcRenderer.invoke('db:update-user', data),
    getUsersForMatching: () => ipcRenderer.invoke('db:get-users-for-matching'),

    // Settings
    getSettings: () => ipcRenderer.invoke('db:get-settings'),
    saveSettings: (data) => ipcRenderer.invoke('db:save-settings', data),

    // Attendance & Manual Logging
    logAttendance: (data) => ipcRenderer.invoke('db:log-attendance', data),
    manualLog: (data) => ipcRenderer.invoke('db:manual-log', data),

    // Admin & Storage Management
    getUsersList: () => ipcRenderer.invoke('db:get-users-list'),
    deleteUser: (id) => ipcRenderer.invoke('db:delete-user', id),
    getAttendanceLogs: (dateRange) => ipcRenderer.invoke('db:get-attendance', dateRange),
    backupDB: () => ipcRenderer.invoke('db:backup'),
    restoreDB: (jsonStr) => ipcRenderer.invoke('db:restore', jsonStr),
    clearAllData: () => ipcRenderer.invoke('db:clear-all'),

    // System Info
    getSystemInfo: () => ipcRenderer.invoke('system:get-info'),
    platform: process.platform
});

