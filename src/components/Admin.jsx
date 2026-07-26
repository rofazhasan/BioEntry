import React, { useEffect, useState, useRef } from 'react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Trash2, FileText, FileSpreadsheet, Building2, Search, Download, Upload, UserPlus, Edit, AlertTriangle } from 'lucide-react';
import Webcam from 'react-webcam';
import SignatureCanvas from 'react-signature-canvas';
import { createHumanInstance } from '../utils/humanEngine';
import { exportAttendanceToExcel } from '../utils/excelExport';

export default function Admin() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [settings, setSettings] = useState({ institute: '', address: '' });
    const [dateRange, setDateRange] = useState({
        start: new Date().toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0]
    });

    // Edit User Modal State
    const [editingUser, setEditingUser] = useState(null);
    const [editForm, setEditForm] = useState({ name: '', designation: '' });
    const [editStep, setEditStep] = useState('info'); // info, face, sig

    // Manual Log Modal State
    const [manualLogUser, setManualLogUser] = useState(null);
    const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
    const [manualTime, setManualTime] = useState("09:00");
    const [manualStatus, setManualStatus] = useState("Present");

    // Refs
    const webcamRef = useRef(null);
    const sigRef = useRef(null);
    const fileInputRef = useRef(null);
    const [human, setHuman] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        if (window.api) {
            const list = await window.api.getUsersList();
            setUsers(list || []);
            const sett = await window.api.getSettings();
            if (sett) setSettings(sett);
        }
        setLoading(false);
    };

    const saveSettings = async () => {
        if (window.api) {
            await window.api.saveSettings(settings);
            alert("✓ Institute settings saved!");
        }
    };

    // --- USER EDITING ---
    const startEdit = async (user) => {
        setEditingUser(user);
        setEditForm({ name: user.name, designation: user.designation });
        setEditStep('info');
        if (!human) {
            try {
                const { human: h } = await createHumanInstance();
                setHuman(h);
            } catch (e) {
                console.warn("Edit modal human init fail:", e);
            }
        }
    };

    const saveEdit = async (updates = {}) => {
        const finalData = { ...editForm, ...updates, id: editingUser.id };
        await window.api.updateUser(finalData);
        setEditingUser(null);
        loadData();
    };

    const captureNewFace = async () => {
        if (!human || !webcamRef.current?.video) return;
        const result = await human.detect(webcamRef.current.video);
        if (result.face && result.face.length > 0) {
            saveEdit({ embedding: Array.from(result.face[0].embedding) });
            alert("✓ Face ID updated!");
        } else {
            alert("No face detected. Please face the camera.");
        }
    };

    const saveNewSig = () => {
        if (sigRef.current && !sigRef.current.isEmpty()) {
            saveEdit({ signature: sigRef.current.getTrimmedCanvas().toDataURL('image/png') });
            alert("✓ Signature updated!");
        }
    };

    // --- MANUAL LOG SUBMIT ---
    const submitManualLog = async () => {
        if (!manualLogUser) return;
        const fullIso = new Date(`${manualDate}T${manualTime}:00`).toISOString();
        const res = await window.api.manualLog({
            name: manualLogUser.name,
            timestamp: fullIso,
            status: manualStatus
        });
        if (res.success) {
            alert(`✓ Attendance logged for ${manualLogUser.name} on ${manualDate}`);
            setManualLogUser(null);
        } else {
            alert("Error logging attendance: " + res.message);
        }
    };

    // --- BACKUP & RESTORE & CLEAR ---
    const handleBackup = async () => {
        if (!window.api) return;
        const jsonStr = await window.api.backupDB();
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `BioEntry_Backup_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleRestoreFile = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (event) => {
            const content = event.target.result;
            const res = await window.api.restoreDB(content);
            if (res.success) {
                alert("✓ Database restored successfully!");
                loadData();
            } else {
                alert("Restore failed: " + res.message);
            }
        };
        reader.readAsText(file);
    };

    const handleClearAll = async () => {
        if (confirm("⚠️ WARNING: This will permanently delete ALL registered users and attendance records! Are you sure?")) {
            if (confirm("Confirm one last time to ERASE ALL DATA.")) {
                await window.api.clearAllData();
                loadData();
                alert("Database cleared.");
            }
        }
    };

    // --- EXPORTS ---
    const exportExcel = async () => {
        const logs = await window.api.getAttendanceLogs({ startDate: dateRange.start, endDate: dateRange.end });
        exportAttendanceToExcel({
            logs,
            users,
            institute: settings.institute || "BioEntry Pro",
            startDate: dateRange.start,
            endDate: dateRange.end
        });
    };

    const exportPDF = async () => {
        if (!settings.institute) {
            alert("Please set and save Institute Name first.");
            return;
        }

        const doc = new jsPDF();
        doc.setFont("times", "bold");
        doc.setFontSize(22);
        doc.text(settings.institute || "My Institute", 105, 20, { align: "center" });

        doc.setFontSize(11);
        doc.setFont("times", "normal");
        doc.text(settings.address || "", 105, 28, { align: "center" });

        doc.setLineWidth(0.5);
        doc.line(10, 34, 200, 34);

        doc.setFont("times", "bold");
        doc.setFontSize(14);
        doc.text("Official Attendance Sheet", 14, 44);

        doc.setFontSize(10);
        doc.setFont("times", "normal");
        doc.text(`Period: ${dateRange.start} to ${dateRange.end}`, 14, 51);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 57);

        const allLogs = await window.api.getAttendanceLogs({ startDate: dateRange.start, endDate: dateRange.end });

        const formatExportDate = (isoString, isPresent) => {
            const dateObj = new Date(isoString);
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

            const day = dateObj.getDate();
            const month = months[dateObj.getMonth()];
            const year = dateObj.getFullYear();
            const dayName = days[dateObj.getDay()];

            if (isPresent) {
                let hours = dateObj.getHours();
                const ampm = hours >= 12 ? 'PM' : 'AM';
                hours = hours % 12 || 12;
                const minutes = dateObj.getMinutes().toString().padStart(2, '0');
                const seconds = dateObj.getSeconds().toString().padStart(2, '0');
                return `${day},${month},${year}(${dayName} Time:${hours}:${minutes}:${seconds} ${ampm})`;
            } else {
                return `${day},${month},${year}(${dayName})`;
            }
        };

        const getDates = (start, end) => {
            let arr = [];
            let dt = new Date(start);
            let endDt = new Date(end);
            while (dt <= endDt) {
                arr.push(new Date(dt).toISOString().split('T')[0]);
                dt.setDate(dt.getDate() + 1);
            }
            return arr;
        };

        const dates = getDates(dateRange.start, dateRange.end);
        const todayStr = new Date().toISOString().split('T')[0];

        let tableRows = [];
        dates.forEach(date => {
            users.forEach(user => {
                const log = allLogs.find(l => l.name === user.name && l.timestamp.startsWith(date));
                let status = "Absent";
                let displayDate = formatExportDate(date, false);

                if (log) {
                    status = "Present";
                    displayDate = formatExportDate(log.timestamp, true);
                }

                if (date === todayStr && status === "Absent") return;

                tableRows.push([
                    displayDate,
                    user.name,
                    user.designation || 'Staff',
                    { content: '', image: user.signature },
                    status
                ]);
            });
        });

        doc.autoTable({
            startY: 62,
            head: [['Date & Time', 'Employee Name', 'Designation', 'Signature', 'Status']],
            body: tableRows,
            theme: 'grid',
            headStyles: { fillColor: [30, 41, 59], textColor: 255, font: 'times', fontStyle: 'bold' },
            styles: { valign: 'middle', halign: 'center', minCellHeight: 14, fontSize: 9, font: 'times' },
            columnStyles: {
                0: { cellWidth: 70 },
                3: { cellWidth: 32 }
            },
            didDrawCell: (data) => {
                if (data.column.index === 3 && data.cell.raw && typeof data.cell.raw === 'object') {
                    if (data.cell.raw.image) {
                        try {
                            const padding = 2;
                            const boxW = data.cell.width - (padding * 2);
                            const boxH = data.cell.height - (padding * 2);
                            doc.addImage(data.cell.raw.image, 'PNG', data.cell.x + padding, data.cell.y + padding, boxW, boxH);
                        } catch (e) { }
                    }
                }
            },
            rowPageBreak: 'auto'
        });

        doc.save(`Attendance_${dateRange.start}_to_${dateRange.end}.pdf`);
    };

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.designation && u.designation.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="h-full w-full p-6 sm:p-8 fade-in overflow-y-auto relative space-y-6">

            {/* TOP SETTINGS & DATA TOOLS BAR */}
            <div className="bg-white/5 border border-white/10 p-6 rounded-3xl flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center shadow-xl">
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                    <div>
                        <label className="block text-gray-400 text-xs font-semibold mb-1 flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-blue-400" /> Institute Name
                        </label>
                        <input
                            className="w-full bg-black/50 border border-white/20 rounded-xl p-2.5 text-sm text-white focus:border-blue-500 outline-none"
                            value={settings.institute}
                            onChange={e => setSettings({ ...settings, institute: e.target.value })}
                            placeholder="e.g. BioEntry International Institute"
                        />
                    </div>
                    <div>
                        <label className="block text-gray-400 text-xs font-semibold mb-1">Campus / Address</label>
                        <input
                            className="w-full bg-black/50 border border-white/20 rounded-xl p-2.5 text-sm text-white focus:border-blue-500 outline-none"
                            value={settings.address}
                            onChange={e => setSettings({ ...settings, address: e.target.value })}
                            placeholder="e.g. 742 Tech Innovation Way, San Francisco"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap gap-3">
                    <button onClick={saveSettings} className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition">
                        Save Info
                    </button>
                    <button onClick={handleBackup} className="bg-white/10 hover:bg-white/20 border border-white/10 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2 transition" title="Export Database Backup">
                        <Download className="w-4 h-4 text-cyan-400" /> Backup JSON
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} className="bg-white/10 hover:bg-white/20 border border-white/10 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2 transition" title="Import Database Backup">
                        <Upload className="w-4 h-4 text-purple-400" /> Restore
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleRestoreFile} accept=".json" className="hidden" />

                    <button onClick={handleClearAll} className="bg-red-500/20 hover:bg-red-600 border border-red-500/30 text-red-300 hover:text-white px-3 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5" title="Clear All Data">
                        <AlertTriangle className="w-4 h-4" /> Reset DB
                    </button>
                </div>
            </div>

            {/* SEARCH & EXPORT CONTROLS */}
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 bg-white/5 p-4 rounded-2xl border border-white/10">

                {/* Search Bar */}
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder="Search employee by name or role..."
                        className="w-full bg-black/60 border border-white/20 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-blue-500 outline-none"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Date Picker & Export Format Buttons */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-xl border border-white/10 text-xs">
                        <span className="text-gray-400">Period:</span>
                        <input type="date" className="bg-transparent text-white outline-none cursor-pointer" value={dateRange.start} onChange={e => setDateRange({ ...dateRange, start: e.target.value })} />
                        <span className="text-gray-600">-</span>
                        <input type="date" className="bg-transparent text-white outline-none cursor-pointer" value={dateRange.end} onChange={e => setDateRange({ ...dateRange, end: e.target.value })} />
                    </div>

                    <button onClick={exportExcel} className="bg-emerald-600/90 hover:bg-emerald-500 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 text-white transition shadow-md">
                        <FileSpreadsheet className="w-4 h-4" /> Excel (.xlsx)
                    </button>

                    <button onClick={exportPDF} className="bg-blue-600 hover:bg-blue-500 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 text-white transition shadow-md">
                        <FileText className="w-4 h-4" /> Professional PDF
                    </button>
                </div>
            </div>

            {/* USER DIRECTORY TABLE */}
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-black/60 text-gray-400 uppercase text-xs font-bold">
                            <tr>
                                <th className="p-4">Employee</th>
                                <th className="p-4">Designation</th>
                                <th className="p-4">Signature</th>
                                <th className="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-sm">
                            {filteredUsers.length > 0 ? (
                                filteredUsers.map(user => (
                                    <tr key={user.id} className="hover:bg-white/5 transition">
                                        <td className="p-4 font-semibold text-white">{user.name}</td>
                                        <td className="p-4 text-blue-400">{user.designation || 'Staff'}</td>
                                        <td className="p-4">
                                            {user.signature ? (
                                                <img src={user.signature} alt="sig" className="h-8 bg-white rounded p-1" />
                                            ) : (
                                                <span className="text-gray-600 text-xs">No signature</span>
                                            )}
                                        </td>
                                        <td className="p-4 flex justify-end gap-2">
                                            <button
                                                onClick={() => setManualLogUser(user)}
                                                className="px-3 py-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg hover:bg-emerald-500 hover:text-white transition text-xs font-bold flex items-center gap-1"
                                                title="Log Attendance Manually"
                                            >
                                                <UserPlus className="w-3.5 h-3.5" /> Log
                                            </button>

                                            <button
                                                onClick={() => startEdit(user)}
                                                className="p-2 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500 hover:text-white transition"
                                                title="Edit User Info"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>

                                            <button
                                                onClick={async () => {
                                                    if (confirm(`Delete user "${user.name}"?`)) {
                                                        await window.api.deleteUser(user.id);
                                                        loadData();
                                                    }
                                                }}
                                                className="p-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500 hover:text-white transition"
                                                title="Delete User"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4" className="text-center p-12 text-gray-500">
                                        No registered employees found. Use the Registration tab to add users.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MANUAL LOG MODAL */}
            {manualLogUser && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-900 border border-white/20 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
                        <h3 className="text-xl font-bold text-white">Manual Log for {manualLogUser.name}</h3>

                        <div>
                            <label className="block text-gray-400 text-xs mb-1">Date</label>
                            <input
                                type="date"
                                className="w-full bg-black/60 border border-white/20 rounded-xl p-3 text-white text-sm outline-none"
                                value={manualDate}
                                onChange={e => setManualDate(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="block text-gray-400 text-xs mb-1">Time</label>
                            <input
                                type="time"
                                className="w-full bg-black/60 border border-white/20 rounded-xl p-3 text-white text-sm outline-none"
                                value={manualTime}
                                onChange={e => setManualTime(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="block text-gray-400 text-xs mb-1">Status</label>
                            <select
                                className="w-full bg-black/60 border border-white/20 rounded-xl p-3 text-white text-sm outline-none"
                                value={manualStatus}
                                onChange={e => setManualStatus(e.target.value)}
                            >
                                <option value="Present">Present</option>
                                <option value="Late">Late</option>
                                <option value="Excused">Excused</option>
                            </select>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setManualLogUser(null)} className="flex-1 bg-gray-800 hover:bg-gray-700 py-3 rounded-xl font-bold text-gray-300 text-sm">
                                Cancel
                            </button>
                            <button onClick={submitManualLog} className="flex-[2] bg-emerald-600 hover:bg-emerald-500 py-3 rounded-xl font-bold text-white text-sm">
                                Confirm Attendance Log
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* EDIT USER MODAL */}
            {editingUser && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-900 border border-white/20 rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4">
                        <h3 className="text-xl font-bold text-white">Edit Profile: {editingUser.name}</h3>

                        <div className="flex gap-2 border-b border-white/10 pb-2">
                            {['info', 'face', 'sig'].map(t => (
                                <button
                                    key={t}
                                    onClick={() => setEditStep(t)}
                                    className={`px-4 py-1.5 rounded-xl text-xs font-bold capitalize transition ${editStep === t ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white bg-white/5'}`}
                                >
                                    {t === 'sig' ? 'Signature' : t}
                                </button>
                            ))}
                        </div>

                        {editStep === 'info' && (
                            <div className="space-y-4">
                                <input className="w-full bg-black/60 border border-white/20 p-3 rounded-xl text-white text-sm outline-none" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} placeholder="Full Name" />
                                <input className="w-full bg-black/60 border border-white/20 p-3 rounded-xl text-white text-sm outline-none" value={editForm.designation} onChange={e => setEditForm({ ...editForm, designation: e.target.value })} placeholder="Designation" />
                                <button onClick={() => saveEdit()} className="w-full bg-blue-600 p-3 rounded-xl font-bold text-white">Save Changes</button>
                            </div>
                        )}

                        {editStep === 'face' && (
                            <div className="flex flex-col items-center gap-4">
                                <div className="w-44 h-44 rounded-full overflow-hidden border-2 border-blue-500 bg-black">
                                    <Webcam ref={webcamRef} className="w-full h-full object-cover scale-x-[-1]" mirrored={true} />
                                </div>
                                <button onClick={captureNewFace} className="bg-blue-600 hover:bg-blue-500 px-6 py-2.5 rounded-xl font-bold text-white text-sm">
                                    Rescan Face Vectors
                                </button>
                            </div>
                        )}

                        {editStep === 'sig' && (
                            <div className="space-y-4">
                                <div className="bg-white p-1 rounded-xl h-40">
                                    <SignatureCanvas ref={sigRef} penColor="black" canvasProps={{ className: 'w-full h-full' }} />
                                </div>
                                <button onClick={saveNewSig} className="w-full bg-emerald-600 p-3 rounded-xl font-bold text-white">Save Signature</button>
                            </div>
                        )}

                        <button onClick={() => setEditingUser(null)} className="mt-2 text-xs text-gray-500 w-full hover:text-white text-center">Close</button>
                    </div>
                </div>
            )}

        </div>
    );
}
