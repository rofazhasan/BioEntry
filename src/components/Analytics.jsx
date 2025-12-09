import React, { useEffect, useState } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { Calendar, User, TrendingUp, Users, BarChart3, PieChart, Activity } from 'lucide-react';

ChartJS.register(
    CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement
);

export default function Analytics() {
    const [view, setView] = useState('overview'); // overview, yearly, user
    const [loading, setLoading] = useState(false);

    // Global filter
    const [range, setRange] = useState({
        month: new Date().getMonth(),
        year: new Date().getFullYear()
    });

    // Data States
    const [users, setUsers] = useState([]);
    const [logs, setLogs] = useState([]); // Current month logs

    // Yearly Data
    const [yearlyData, setYearlyData] = useState({ labels: [], datasets: [] });

    // User Data
    const [selectedUserId, setSelectedUserId] = useState('');
    const [userStats, setUserStats] = useState(null);

    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    // INITIAL LOAD
    useEffect(() => {
        loadData();
    }, [range]);

    // LOAD SELECTED USER STATS
    useEffect(() => {
        if (selectedUserId && logs.length > 0) {
            calculateUserStats();
        }
    }, [selectedUserId, logs]);

    const loadData = async () => {
        setLoading(true);
        if (!window.api) return;

        // 1. Users
        const u = await window.api.getUsersList();
        setUsers(u);

        // 2. Current Month Logs
        const startDate = new Date(range.year, range.month, 1).toISOString().split('T')[0];
        const lastDay = new Date(range.year, range.month + 1, 0).getDate();
        const endDate = new Date(range.year, range.month, lastDay).toISOString().split('T')[0];
        const l = await window.api.getAttendanceLogs({ startDate, endDate });
        setLogs(l);

        // 3. Yearly Data (Only if needed or pre-fetch)
        if (view === 'yearly') {
            await loadYearlyData();
        }

        setLoading(false);
    };

    const loadYearlyData = async () => {
        const start = `${range.year}-01-01`;
        const end = `${range.year}-12-31`;
        const yLogs = await window.api.getAttendanceLogs({ startDate: start, endDate: end });

        const monthlyCounts = new Array(12).fill(0);
        yLogs.forEach(log => {
            const m = parseInt(log.timestamp.split('T')[0].split('-')[1]) - 1;
            if (m >= 0 && m < 12) monthlyCounts[m]++;
        });

        setYearlyData({
            labels: months.map(m => m.substring(0, 3)),
            datasets: [{
                label: 'Total Attendance',
                data: monthlyCounts,
                backgroundColor: 'rgba(147, 51, 234, 0.6)',
                borderRadius: 4
            }]
        });
    };

    // Calculate specific user stats for the selected MONTH
    const calculateUserStats = () => {
        const user = users.find(u => u.id.toString() === selectedUserId);
        if (!user) return;

        const userLogs = logs.filter(l => l.name === user.name);
        const daysInMonth = new Date(range.year, range.month + 1, 0).getDate();

        // Generate Calendar Grid
        const grid = Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const dateStr = `${range.year}-${(range.month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
            const present = userLogs.some(l => l.timestamp.startsWith(dateStr));
            return { day, present };
        });

        setUserStats({
            user,
            present: userLogs.length,
            absent: daysInMonth - userLogs.length,
            rate: Math.round((userLogs.length / daysInMonth) * 100),
            grid
        });
    };

    // --- NEW METRICS PROCESSING ---
    const [insights, setInsights] = useState({
        arrivalDistribution: { labels: [], datasets: [] },
        lateComers: [],
        designationStats: { labels: [], datasets: [] }
    });

    useEffect(() => {
        if (logs.length > 0 && users.length > 0) {
            processDeepInsights();
        }
    }, [logs, users]);

    const processDeepInsights = () => {
        // 1. Arrival Distribution (By Hour)
        const hours = new Array(24).fill(0);
        logs.forEach(l => {
            const date = new Date(l.timestamp);
            const h = date.getHours();
            hours[h]++;
        });

        // Filter to business hours (e.g., 6 AM - 6 PM) to keep chart clean
        const businessHours = hours.slice(6, 19);
        const hourLabels = Array.from({ length: 13 }, (_, i) => `${i + 6}:00`);

        // 2. Late Comers (After 9:30 AM)
        const lateThresholdHour = 9;
        const lateThresholdMin = 30;

        const lateCounts = {}; // { name: count }
        logs.forEach(l => {
            const date = new Date(l.timestamp);
            const h = date.getHours();
            const m = date.getMinutes();
            if (h > lateThresholdHour || (h === lateThresholdHour && m >= lateThresholdMin)) {
                lateCounts[l.name] = (lateCounts[l.name] || 0) + 1;
            }
        });

        const sortedLate = Object.entries(lateCounts)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5); // Top 5

        // 3. Designation Stats
        const desMap = {}; // { Role: { present: 0, total: 0 } }
        users.forEach(u => {
            if (!desMap[u.designation]) desMap[u.designation] = { present: 0, total: 0 };
            desMap[u.designation].total++;
        });
        logs.forEach(l => {
            const u = users.find(user => user.name === l.name);
            if (u && desMap[u.designation]) {
                desMap[u.designation].present++;
            }
        });

        const desLabels = Object.keys(desMap);
        const desData = desLabels.map(d => desMap[d].present);

        setInsights({
            arrivalDistribution: {
                labels: hourLabels,
                datasets: [{
                    label: 'Check-ins',
                    data: businessHours,
                    borderColor: 'rgba(34, 197, 94, 0.8)',
                    backgroundColor: 'rgba(34, 197, 94, 0.2)',
                    fill: true,
                    tension: 0.4
                }]
            },
            lateComers: sortedLate,
            designationStats: {
                labels: desLabels,
                datasets: [{
                    data: desData,
                    backgroundColor: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'],
                    borderWidth: 0
                }]
            }
        });
    };

    // --- SUB-COMPONENTS ---

    const OverviewView = () => {
        const daysInMonth = new Date(range.year, range.month + 1, 0).getDate();
        const dailyCounts = new Array(daysInMonth).fill(0);
        logs.forEach(l => {
            const day = parseInt(l.timestamp.split('T')[0].split('-')[2]) - 1;
            if (day >= 0 && day < daysInMonth) dailyCounts[day]++;
        });

        const chartData = {
            labels: Array.from({ length: daysInMonth }, (_, i) => i + 1),
            datasets: [{
                label: 'Present',
                data: dailyCounts,
                backgroundColor: 'rgba(59, 130, 246, 0.8)',
                borderRadius: 4
            }]
        };

        const totalPotential = users.length * daysInMonth;
        const efficiency = Math.round((logs.length / (totalPotential || 1)) * 100);

        return (
            <div className="animate-in slide-in-from-right duration-500 space-y-6">
                {/* Top KPI */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card icon={<Users className="text-blue-400" />} title="Total Users" value={users.length} />
                    <Card icon={<Calendar className="text-green-400" />} title="Month Logs" value={logs.length} />
                    <Card icon={<Activity className="text-purple-400" />} title="Efficiency" value={efficiency + '%'} />
                </div>

                {/* Main: Daily Trend & Designation */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-white/5 border border-white/10 p-6 rounded-3xl h-[350px]">
                        <h3 className="text-lg font-bold mb-4">Daily Attendance</h3>
                        <Bar data={chartData} options={{ maintainAspectRatio: false, scales: { x: { grid: { display: false } } } }} />
                    </div>
                    <div className="bg-white/5 border border-white/10 p-6 rounded-3xl h-[350px] relative">
                        <h3 className="text-lg font-bold mb-2">Role Distribution</h3>
                        <div className="h-[250px] flex items-center justify-center">
                            <Doughnut
                                data={insights.designationStats}
                                options={{
                                    cutout: '60%',
                                    plugins: { legend: { position: 'bottom', labels: { color: 'white', font: { size: 10 } } } }
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Bottom: Arrival Time & Late Comers */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-white/5 border border-white/10 p-6 rounded-3xl h-[350px]">
                        <h3 className="text-lg font-bold mb-4">Peak Arrival Times (6AM - 6PM)</h3>
                        <Line data={insights.arrivalDistribution} options={{ maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }} />
                    </div>
                    <div className="bg-white/5 border border-white/10 p-6 rounded-3xl h-[350px] overflow-y-auto">
                        <h3 className="text-lg font-bold mb-4 text-red-300">Frequent Late Comers (&gt;9:30)</h3>
                        {insights.lateComers.length > 0 ? (
                            <div className="space-y-3">
                                {insights.lateComers.map((l, i) => (
                                    <div key={i} className="flex justify-between items-center bg-black/20 p-3 rounded-xl border border-white/5">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center text-xs font-bold">{i + 1}</div>
                                            <div className="font-semibold">{l.name}</div>
                                        </div>
                                        <div className="text-sm text-gray-400">{l.count} Days</div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-gray-500 text-sm text-center mt-10">No late arrivals this month! 🎉</div>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    const YearlyView = () => {
        // Trigger load if empty
        useEffect(() => { if (yearlyData.labels.length === 0) loadYearlyData(); }, []);

        return (
            <div className="animate-in slide-in-from-right duration-500 bg-white/5 border border-white/10 p-8 rounded-3xl h-[500px]">
                <h3 className="text-2xl font-bold mb-6">Yearly Overview ({range.year})</h3>
                <Bar data={yearlyData} options={{ maintainAspectRatio: false }} />
            </div>
        );
    };

    const UserReportView = () => {
        return (
            <div className="animate-in slide-in-from-right duration-500">
                <div className="mb-8">
                    <label className="block text-sm text-gray-400 mb-2">Select Employee</label>
                    <select
                        className="w-full md:w-1/3 bg-black/50 border border-white/20 p-3 rounded-xl outline-none focus:border-blue-500 text-white"
                        value={selectedUserId}
                        onChange={e => setSelectedUserId(e.target.value)}
                    >
                        <option value="">-- Choose User --</option>
                        {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.designation})</option>)}
                    </select>
                </div>

                {userStats ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Profile Card */}
                        <div className="bg-white/5 border border-white/10 p-6 rounded-3xl text-center">
                            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl font-bold">
                                {userStats.user.name.charAt(0)}
                            </div>
                            <h2 className="text-2xl font-bold">{userStats.user.name}</h2>
                            <p className="text-blue-400 mb-6">{userStats.user.designation}</p>

                            <div className="grid grid-cols-2 gap-4 text-left">
                                <div className="bg-black/30 p-3 rounded-xl">
                                    <div className="text-xs text-gray-400">Present</div>
                                    <div className="text-xl font-bold text-green-400">{userStats.present}</div>
                                </div>
                                <div className="bg-black/30 p-3 rounded-xl">
                                    <div className="text-xs text-gray-400">Absent</div>
                                    <div className="text-xl font-bold text-red-400">{userStats.absent}</div>
                                </div>
                            </div>

                            <div className="mt-6">
                                <div className="text-xs text-gray-400 mb-1">Attendance Rate</div>
                                <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden">
                                    <div className="bg-blue-500 h-full" style={{ width: `${userStats.rate}%` }} />
                                </div>
                                <div className="text-right text-xs mt-1 text-white">{userStats.rate}%</div>
                            </div>
                        </div>

                        {/* Calendar Heatmap */}
                        <div className="lg:col-span-2 bg-white/5 border border-white/10 p-6 rounded-3xl">
                            <h3 className="text-xl font-bold mb-6">Attendance Calendar ({months[range.month]})</h3>
                            <div className="grid grid-cols-7 gap-2">
                                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                                    <div key={i} className="text-center text-xs font-bold text-gray-500 mb-2">{d}</div>
                                ))}
                                {userStats.grid.map((day) => (
                                    <div
                                        key={day.day}
                                        className={`h-10 rounded-lg flex items-center justify-center text-sm font-bold transition-all hover:scale-105 cursor-default ${day.present
                                            ? 'bg-green-500/20 text-green-400 border border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.1)]'
                                            : 'bg-red-500/10 text-red-400/50 border border-white/5'
                                            }`}
                                    >
                                        {day.day}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center p-20 text-gray-500 bg-white/5 rounded-3xl border border-white/10 border-dashed">
                        Select a user to view detailed report
                    </div>
                )}
            </div>
        );
    };


    return (
        <div className="h-full w-full p-8 fade-in overflow-y-auto">
            <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
                        Analytics
                    </h1>
                    <p className="text-sm text-gray-400">Deep Dive Data Insights</p>
                </div>

                {/* Controls */}
                <div className="flex gap-4 items-center bg-black/40 p-2 rounded-2xl border border-white/10 backdrop-blur-md sticky top-0 z-10">
                    {/* View Switcher */}
                    <div className="flex bg-white/10 rounded-xl p-1">
                        <button onClick={() => setView('overview')} className={`p-2 rounded-lg transition-all ${view === 'overview' ? 'bg-blue-600 shadow-lg' : 'hover:bg-white/5'}`} title="Overview"><PieChart className="w-5 h-5" /></button>
                        <button onClick={() => setView('yearly')} className={`p-2 rounded-lg transition-all ${view === 'yearly' ? 'bg-purple-600 shadow-lg' : 'hover:bg-white/5'}`} title="Yearly"><BarChart3 className="w-5 h-5" /></button>
                        <button onClick={() => setView('user')} className={`p-2 rounded-lg transition-all ${view === 'user' ? 'bg-green-600 shadow-lg' : 'hover:bg-white/5'}`} title="User Report"><User className="w-5 h-5" /></button>
                    </div>

                    <div className="w-px h-8 bg-white/20" />

                    {/* Date Pickers */}
                    <select
                        className="bg-transparent text-white outline-none text-sm font-bold cursor-pointer"
                        value={range.month}
                        onChange={e => setRange({ ...range, month: parseInt(e.target.value) })}
                    >
                        {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
                    </select>
                    <select
                        className="bg-transparent text-white outline-none text-sm font-bold cursor-pointer"
                        value={range.year}
                        onChange={e => setRange({ ...range, year: parseInt(e.target.value) })}
                    >
                        <option value={2024}>2024</option>
                        <option value={2025}>2025</option>
                    </select>
                </div>
            </header>

            {/* View Content */}
            {view === 'overview' && <OverviewView />}
            {view === 'yearly' && <YearlyView />}
            {view === 'user' && <UserReportView />}

        </div>
    );
}

function Card({ icon, title, value }) {
    return (
        <div className="bg-white/5 border border-white/10 p-5 rounded-3xl flex items-center gap-4 hover:scale-[1.02] transition-transform shadow-lg cursor-default">
            <div className="p-3 bg-black/30 rounded-2xl">
                {icon}
            </div>
            <div>
                <div className="text-gray-400 text-xs font-bold uppercase tracking-wider">{title}</div>
                <div className="text-2xl font-bold text-white mt-1">{value}</div>
            </div>
        </div>
    );
}
