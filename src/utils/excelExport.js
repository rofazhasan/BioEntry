import * as XLSX from 'xlsx';

/**
 * Utility to export attendance logs and user list to a styled Excel spreadsheet (.xlsx).
 */
export function exportAttendanceToExcel({ logs = [], users = [], institute = 'BioEntry Pro', startDate = '', endDate = '' }) {
    try {
        const workbook = XLSX.utils.book_new();

        // 1. Attendance Sheet Data
        const attendanceData = logs.map((log, idx) => {
            const userMatch = users.find(u => u.name === log.name) || {};
            const dateObj = new Date(log.timestamp);
            return {
                '#': idx + 1,
                'Date': dateObj.toLocaleDateString(),
                'Time': dateObj.toLocaleTimeString(),
                'Employee Name': log.name,
                'Designation': userMatch.designation || 'Staff',
                'Status': log.status || 'Present',
                'Full Timestamp': log.timestamp
            };
        });

        const attendanceSheet = XLSX.utils.json_to_sheet(attendanceData.length > 0 ? attendanceData : [{
            '#': 1,
            'Date': 'N/A',
            'Time': 'N/A',
            'Employee Name': 'No logs in selected range',
            'Designation': '',
            'Status': '',
            'Full Timestamp': ''
        }]);

        // Auto-fit column widths
        attendanceSheet['!cols'] = [
            { wch: 5 },  // #
            { wch: 14 }, // Date
            { wch: 14 }, // Time
            { wch: 25 }, // Name
            { wch: 20 }, // Designation
            { wch: 12 }, // Status
            { wch: 28 }  // Timestamp
        ];

        XLSX.utils.book_append_sheet(workbook, attendanceSheet, 'Attendance Summary');

        // 2. User Directory Sheet Data
        const userData = users.map((user, idx) => ({
            '#': idx + 1,
            'User ID': user.id,
            'Full Name': user.name,
            'Designation': user.designation,
            'Registered Date': user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'
        }));

        const userSheet = XLSX.utils.json_to_sheet(userData.length > 0 ? userData : [{
            '#': 1,
            'User ID': '',
            'Full Name': 'No registered users',
            'Designation': '',
            'Registered Date': ''
        }]);

        userSheet['!cols'] = [
            { wch: 5 },  // #
            { wch: 16 }, // ID
            { wch: 25 }, // Name
            { wch: 20 }, // Designation
            { wch: 18 }  // Date
        ];

        XLSX.utils.book_append_sheet(workbook, userSheet, 'User Directory');

        // Download Excel File
        const fileName = `${institute.replace(/[^a-zA-Z0-9]/g, '_')}_Attendance_${startDate || 'start'}_to_${endDate || 'end'}.xlsx`;
        XLSX.writeFile(workbook, fileName);
        return { success: true, fileName };
    } catch (e) {
        console.error("Excel Export Error:", e);
        return { success: false, error: e.message };
    }
}
