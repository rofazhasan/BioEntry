const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    // User Management
    registerUser: (data) => ipcRenderer.invoke('db:register-user', data),
    updateUser: (data) => ipcRenderer.invoke('db:update-user', data),
    getUsersForMatching: () => ipcRenderer.invoke('db:get-users-for-matching'),

    // Audio/Settings
    getSettings: () => ipcRenderer.invoke('db:get-settings'),
    saveSettings: (data) => ipcRenderer.invoke('db:save-settings', data),

    // Attendance
    logAttendance: (data) => ipcRenderer.invoke('db:log-attendance', data),

    // Admin
    getUsersList: () => ipcRenderer.invoke('db:get-users-list'),
    deleteUser: (id) => ipcRenderer.invoke('db:delete-user', id),
    getAttendanceLogs: (date) => ipcRenderer.invoke('db:get-attendance', date),

    // System
    platform: process.platform
});
