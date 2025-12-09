import React, { useEffect, useState, useRef } from 'react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Trash2, FileText, RefreshCw, Calendar, Edit, Building2 } from 'lucide-react';
import Human from '@vladmandic/human';
import Webcam from 'react-webcam';
import SignatureCanvas from 'react-signature-canvas';

export default function Admin() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState({ institute: '', address: '' });
    const [dateRange, setDateRange] = useState({
        start: new Date().toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0]
    });

    // Edit Modal State
    const [editingUser, setEditingUser] = useState(null);
    const [editForm, setEditForm] = useState({ name: '', designation: '' });
    const [editStep, setEditStep] = useState('info'); // info, face, sig

    // Edit Refs
    const webcamRef = useRef(null);
    const sigRef = useRef(null);
    const [human, setHuman] = useState(null);

    // Initial Load
    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        if (window.api) {
            const list = await window.api.getUsersList();
            setUsers(list);
            const sett = await window.api.getSettings();
            setSettings(sett);
        }
        setLoading(false);
    };

    const saveSettings = async () => {
        if (window.api) {
            await window.api.saveSettings(settings);
            alert("Settings Saved!");
        }
    };

    // --- USER EDITING ---
    const startEdit = (user) => {
        setEditingUser(user);
        setEditForm({ name: user.name, designation: user.designation });
        setEditStep('info');
        // Init Human if needed for face update
        if (!human) {
            const h = new Human({ backend: 'webgl', modelBasePath: 'https://vladmandic.github.io/human/models/' });
            h.init().then(() => setHuman(h));
        }
    };

    const saveEdit = async (updates = {}) => {
        // Merge updates into editForm
        const finalData = { ...editForm, ...updates, id: editingUser.id };
        await window.api.updateUser(finalData);
        setEditingUser(null);
        loadData();
    };

    const captureNewFace = async () => {
        if (!human || !webcamRef.current) return;
        const result = await human.detect(webcamRef.current.video);
        if (result.face && result.face.length > 0) {
            saveEdit({ embedding: Array.from(result.face[0].embedding) });
        } else {
            alert("No face detected");
        }
    };

    const saveNewSig = () => {
        if (!sigRef.current.isEmpty()) {
            saveEdit({ signature: sigRef.current.getTrimmedCanvas().toDataURL('image/png') });
        }
    };


    // --- PROFESSIONAL PDF EXPORT ---
    const exportPDF = async () => {
        if (!settings.institute) {
            alert("Please set Institute Name first!");
            return;
        }

        const doc = new jsPDF();

        // 1. HEADER (Professional)
        const pageWidth = doc.internal.pageSize.width;
        // 1. Header (Institute Info)
        doc.setFont("times", "bold");
        doc.setFontSize(22);
        doc.text(settings.institute || "My Institute", 105, 20, { align: "center" });

        doc.setFontSize(12);
        doc.setFont("times", "normal");
        doc.text(settings.address || "123 Main Street, City", 105, 28, { align: "center" });

        doc.setLineWidth(0.5);
        doc.line(10, 35, 200, 35); // Horizontal Line

        // 2. Sub-Header (Report Details)
        doc.setFont("times", "bold");
        doc.setFontSize(14);
        doc.text("Attendance Sheet", 14, 45);

        doc.setFontSize(10);
        doc.setFont("times", "normal");
        doc.text(`Period: ${dateRange.start} to ${dateRange.end}`, 14, 52);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 58);

        // 3. GENERATE TABLE DATA (Logic: Expand Dates x Users)
        const allLogs = await window.api.getAttendanceLogs({ startDate: dateRange.start, endDate: dateRange.end });

        let tableRows = [];

        // Helper to format Date: 25,Dec,2025(Mon Time:8:30:30 AM)
        const formatExportDate = (isoString, isPresent) => {
            const dateObj = new Date(isPresent ? isoString : isoString); // isoString is fully timestamp if present, or YYYY-MM-DD if absent (needs care)

            // If absent, isoString is just YYYY-MM-DD, so time is irrelevant/midnight
            // If present, isoString is Full ISO.

            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

            const day = dateObj.getDate();
            const month = months[dateObj.getMonth()];
            const year = dateObj.getFullYear();
            const dayName = days[dateObj.getDay()];

            if (isPresent) {
                let hours = dateObj.getHours();
                const ampm = hours >= 12 ? 'PM' : 'AM';
                hours = hours % 12;
                hours = hours ? hours : 12; // the hour '0' should be '12'
                const minutes = dateObj.getMinutes().toString().padStart(2, '0');
                const seconds = dateObj.getSeconds().toString().padStart(2, '0');
                return `${day},${month},${year}(${dayName} Time:${hours}:${minutes}:${seconds} ${ampm})`;
            } else {
                return `${day},${month},${year}(${dayName})`;
            }
        };

        // Helper to generate date array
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

        dates.forEach(date => {
            // For each date, list all users
            users.forEach(user => {
                // Find log
                const log = allLogs.find(l => l.name === user.name && l.timestamp.startsWith(date));

                let status = "Absent";
                let displayDate = formatExportDate(date, false); // Default absent format

                if (log) {
                    status = "Present";
                    displayDate = formatExportDate(log.timestamp, true);
                }

                // Logic: "Todays can generate which not contain absentees"
                if (date === todayStr && status === "Absent") {
                    return;
                }

                tableRows.push([
                    displayDate,
                    user.name,
                    user.designation,
                    { content: '', image: user.signature }, // Image Placeholder
                    status
                ]);
            });
        });

        // Use autoTable with Image Support
        doc.autoTable({
            startY: 60,
            head: [['Date', 'Name', 'Designation', 'Signature', 'Status']],
            body: tableRows,
            theme: 'grid',
            headStyles: { fillColor: [40, 40, 40], textColor: 255, font: 'times', fontStyle: 'bold' },
            styles: { valign: 'middle', halign: 'center', minCellHeight: 15, fontSize: 10, font: 'times' }, // Smaller font for long dates
            columnStyles: {
                0: { cellWidth: 70 }, // Wider Date Column
                3: { cellWidth: 30 }  // Signature Column
            },
            didDrawCell: (data) => {
                if (data.column.index === 3 && data.cell.raw && typeof data.cell.raw === 'object') {
                    // Draw Signature Image (Compressed to Fit)
                    if (data.cell.raw.image) {
                        try {
                            // Target Box: x+2, y+2, width-4, height-4
                            const padding = 2;
                            const boxW = data.cell.width - (padding * 2);
                            const boxH = data.cell.height - (padding * 2);

                            // Force scaling to fit box strictly
                            doc.addImage(data.cell.raw.image, 'PNG', data.cell.x + padding, data.cell.y + padding, boxW, boxH);
                        } catch (e) {
                            // If invalid image, ignore
                        }
                    }
                }
            },
            rowPageBreak: 'auto'
        });

        doc.save(`Attendance_${dateRange.start}_${dateRange.end}.pdf`);
    };

    return (
        <div className="h-full w-full p-8 fade-in overflow-y-auto relative">

            {/* SETTINGS BAR (Top) */}
            <div className="bg-white/5 border border-white/10 p-6 rounded-2xl mb-8 flex gap-6 items-end">
                <div className="flex-1">
                    <label className="block text-gray-400 text-xs mb-1 flex gap-2"><Building2 className="w-3 h-3" /> Institute Name</label>
                    <input
                        className="w-full bg-black/50 border border-white/20 rounded p-2 text-white"
                        value={settings.institute}
                        onChange={e => setSettings({ ...settings, institute: e.target.value })}
                        placeholder="e.g. Acme Corp"
                    />
                </div>
                <div className="flex-[2]">
                    <label className="block text-gray-400 text-xs mb-1">Address</label>
                    <input
                        className="w-full bg-black/50 border border-white/20 rounded p-2 text-white"
                        value={settings.address}
                        onChange={e => setSettings({ ...settings, address: e.target.value })}
                        placeholder="e.g. 123 Tech Park, NY"
                    />
                </div>
                <button onClick={saveSettings} className="bg-green-600/80 hover:bg-green-600 px-4 py-2 rounded text-sm font-bold h-10">
                    Save Info
                </button>
            </div>

            {/* CONTROLS */}
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">User Database</h2>
                <div className="flex gap-4 bg-white/5 p-2 rounded-xl border border-white/10 items-center">
                    <span className="text-gray-400 text-sm pl-2">Report Period:</span>
                    <input type="date" className="bg-transparent text-white text-sm outline-none" value={dateRange.start} onChange={e => setDateRange({ ...dateRange, start: e.target.value })} />
                    <span className="text-gray-600">-</span>
                    <input type="date" className="bg-transparent text-white text-sm outline-none" value={dateRange.end} onChange={e => setDateRange({ ...dateRange, end: e.target.value })} />
                    <button onClick={exportPDF} className="bg-blue-600 px-4 py-2 rounded-lg text-sm font-bold flex gap-2 items-center hover:bg-blue-500">
                        <FileText className="w-4 h-4" /> Professional PDF
                    </button>
                </div>
            </div>

            {/* TABLE */}
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-black/50 text-gray-400 uppercase text-xs font-bold">
                        <tr>
                            <th className="p-4">Name</th>
                            <th className="p-4">Designation</th>
                            <th className="p-4">Signature</th>
                            <th className="p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {users.map(user => (
                            <tr key={user.id} className="hover:bg-white/5">
                                <td className="p-4 font-semibold">{user.name}</td>
                                <td className="p-4 text-blue-400">{user.designation}</td>
                                <td className="p-4">
                                    {user.signature ? (
                                        <img src={user.signature} alt="sig" className="h-8 bg-white rounded p-1" />
                                    ) : <span className="text-gray-600 text-xs">None</span>}
                                </td>
                                <td className="p-4 flex justify-end gap-2">
                                    <button onClick={() => startEdit(user)} className="p-2 bg-blue-500/10 text-blue-400 rounded hover:bg-blue-500 hover:text-white transition">
                                        <Edit className="w-4 h-4" />
                                    </button>
                                    <button onClick={async () => { if (confirm("Delete?")) { await window.api.deleteUser(user.id); loadData(); } }} className="p-2 bg-red-500/10 text-red-500 rounded hover:bg-red-500 hover:text-white transition">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* EDIT MODAL */}
            {editingUser && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-900 border border-white/20 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
                        <h3 className="text-xl font-bold mb-4">Edit User: {editingUser.name}</h3>

                        <div className="flex gap-2 mb-6 border-b border-white/10 pb-2">
                            {['info', 'face', 'sig'].map(t => (
                                <button
                                    key={t}
                                    onClick={() => setEditStep(t)}
                                    className={`px-3 py-1 rounded text-sm capitalize ${editStep === t ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                                >
                                    {t === 'sig' ? 'Signature' : t}
                                </button>
                            ))}
                        </div>

                        {editStep === 'info' && (
                            <div className="space-y-4">
                                <input className="w-full bg-black/50 p-3 rounded" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} placeholder="Name" />
                                <input className="w-full bg-black/50 p-3 rounded" value={editForm.designation} onChange={e => setEditForm({ ...editForm, designation: e.target.value })} placeholder="Designation" />
                                <button onClick={() => saveEdit()} className="w-full bg-blue-600 p-3 rounded font-bold mt-4">Save Info</button>
                            </div>
                        )}

                        {editStep === 'face' && (
                            <div className="flex flex-col items-center gap-4">
                                <div className="w-40 h-40 rounded-full overflow-hidden border-2 border-blue-500">
                                    <Webcam ref={webcamRef} className="w-full h-full object-cover scale-x-[-1]" mirrored={true} />
                                </div>
                                <button onClick={captureNewFace} className="bg-red-600 px-6 py-2 rounded font-bold">Rescan Face</button>
                            </div>
                        )}

                        {editStep === 'sig' && (
                            <div className="space-y-4">
                                <div className="bg-white p-1 rounded h-40">
                                    <SignatureCanvas ref={sigRef} penColor="black" canvasProps={{ className: 'w-full h-full' }} />
                                </div>
                                <button onClick={saveNewSig} className="w-full bg-green-600 p-3 rounded font-bold">Save New Signature</button>
                            </div>
                        )}

                        <button onClick={() => setEditingUser(null)} className="mt-4 text-gray-500 w-full hover:text-white">Cancel</button>
                    </div>
                </div>
            )}

        </div>
    );
}
