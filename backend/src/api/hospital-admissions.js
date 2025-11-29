const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

/**
 * @swagger
 * /api/hospital-admissions:
 *   get:
 *     summary: Get hospital admission data
 *     description: Retrieve malaria case admissions data with optional filtering
 *     tags: [Hospital Admissions]
 *     parameters:
 *       - in: query
 *         name: ward_id
 *         schema:
 *           type: string
 *         description: Filter by ward ID
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter from start date (YYYY-MM-DD)
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter to end date (YYYY-MM-DD)
 *       - in: query
 *         name: severity
 *         schema:
 *           type: string
 *           enum: [mild, moderate, severe]
 *         description: Filter by case severity
 *     responses:
 *       200:
 *         description: Hospital admission data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/HospitalAdmission'
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     total_records:
 *                       type: integer
 *                     filters_applied:
 *                       type: object
 *                     date_range:
 *                       type: object
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/', async (req, res) => {
    try {
        const { ward_id, start_date, end_date, severity } = req.query;

        let admissionsData = await getHospitalAdmissionsData();

        // Apply filters
        const filters = {};

        if (ward_id) {
            admissionsData = admissionsData.filter(record => record.ward_id === ward_id);
            filters.ward_id = ward_id;
        }

        if (severity) {
            admissionsData = admissionsData.filter(record => record.severity === severity);
            filters.severity = severity;
        }

        if (start_date) {
            const startDate = new Date(start_date);
            admissionsData = admissionsData.filter(record => new Date(record.date) >= startDate);
            filters.start_date = start_date;
        }

        if (end_date) {
            const endDate = new Date(end_date);
            admissionsData = admissionsData.filter(record => new Date(record.date) <= endDate);
            filters.end_date = end_date;
        }

        // Calculate date range
        const dates = admissionsData.map(record => new Date(record.date));
        const dateRange = dates.length > 0 ? {
            min: new Date(Math.min(...dates)).toISOString().split('T')[0],
            max: new Date(Math.max(...dates)).toISOString().split('T')[0]
        } : null;

        res.json({
            success: true,
            data: admissionsData,
            metadata: {
                total_records: admissionsData.length,
                filters_applied: filters,
                date_range: dateRange
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error retrieving hospital admissions:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve hospital admissions',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/hospital-admissions/summary:
 *   get:
 *     summary: Get admissions summary statistics
 *     description: Retrieve aggregated statistics about malaria hospital admissions
 *     tags: [Hospital Admissions]
 *     parameters:
 *       - in: query
 *         name: group_by
 *         schema:
 *           type: string
 *           enum: [ward, month, severity, hospital]
 *           default: ward
 *         description: How to group the summary statistics
 *     responses:
 *       200:
 *         description: Admissions summary retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       group:
 *                         type: string
 *                       total_cases:
 *                         type: integer
 *                       avg_daily_cases:
 *                         type: number
 *                       peak_day:
 *                         type: object
 *                         properties:
 *                           date:
 *                             type: string
 *                             format: date
 *                           cases:
 *                             type: integer
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     group_by:
 *                       type: string
 *                     total_cases_overall:
 *                       type: integer
 *                     date_range:
 *                       type: object
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get('/summary', async (req, res) => {
    try {
        const { group_by = 'ward' } = req.query;

        const admissionsData = await getHospitalAdmissionsData();

        // Group and aggregate data
        const summary = {};

        admissionsData.forEach(record => {
            const groupKey = record[group_by] || 'unknown';
            if (!summary[groupKey]) {
                summary[groupKey] = {
                    group: groupKey,
                    total_cases: 0,
                    daily_counts: {},
                    records: []
                };
            }

            summary[groupKey].total_cases += record.cases;
            summary[groupKey].records.push(record);

            // Track daily counts for peak calculation
            if (!summary[groupKey].daily_counts[record.date]) {
                summary[groupKey].daily_counts[record.date] = 0;
            }
            summary[groupKey].daily_counts[record.date] += record.cases;
        });

        // Calculate additional metrics for each group
        const summaryArray = Object.values(summary).map(groupData => {
            const dates = Object.keys(groupData.daily_counts);
            const totalDays = dates.length;
            const avgDaily = totalDays > 0 ? groupData.total_cases / totalDays : 0;

            // Find peak day
            let peakDay = null;
            let peakCases = 0;
            dates.forEach(date => {
                if (groupData.daily_counts[date] > peakCases) {
                    peakCases = groupData.daily_counts[date];
                    peakDay = date;
                }
            });

            return {
                group: groupData.group,
                total_cases: groupData.total_cases,
                avg_daily_cases: Math.round(avgDaily * 100) / 100,
                peak_day: peakDay ? { date: peakDay, cases: peakCases } : null,
                record_count: groupData.records.length
            };
        });

        // Sort by total cases descending
        summaryArray.sort((a, b) => b.total_cases - a.total_cases);

        // Calculate overall statistics
        const totalCasesOverall = summaryArray.reduce((sum, group) => sum + group.total_cases, 0);
        const allDates = [...new Set(admissionsData.map(r => r.date))];
        const dateRange = allDates.length > 0 ? {
            min: allDates.sort()[0],
            max: allDates.sort()[allDates.length - 1]
        } : null;

        res.json({
            success: true,
            data: summaryArray,
            metadata: {
                group_by: group_by,
                total_cases_overall: totalCasesOverall,
                date_range: dateRange,
                groups_count: summaryArray.length
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error retrieving admissions summary:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve admissions summary',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/hospital-admissions:
 *   post:
 *     summary: Submit new hospital admission data
 *     description: Add new malaria case admission records to the system
 *     tags: [Hospital Admissions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *               - ward_id
 *               - cases
 *               - severity
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *                 description: Date of admission
 *               ward_id:
 *                 type: string
 *                 description: Ward identifier
 *               cases:
 *                 type: integer
 *                 minimum: 0
 *                 description: Number of cases
 *               severity:
 *                 type: string
 *                 enum: [mild, moderate, severe]
 *                 description: Case severity level
 *               hospital_name:
 *                 type: string
 *                 description: Name of the hospital
 *     responses:
 *       201:
 *         description: Hospital admission data submitted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/HospitalAdmission'
 *                 message:
 *                   type: string
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: Invalid input data
 */
router.post('/', async (req, res) => {
    try {
        const { date, ward_id, cases, severity, hospital_name } = req.body;

        // Validate required fields
        if (!date || !ward_id || cases === undefined || !severity) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                message: 'date, ward_id, cases, and severity are required',
                timestamp: new Date().toISOString()
            });
        }

        // Validate data types and ranges
        if (typeof cases !== 'number' || cases < 0) {
            return res.status(400).json({
                success: false,
                error: 'Invalid cases value',
                message: 'cases must be a non-negative number',
                timestamp: new Date().toISOString()
            });
        }

        if (!['mild', 'moderate', 'severe'].includes(severity)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid severity level',
                message: 'severity must be one of: mild, moderate, severe',
                timestamp: new Date().toISOString()
            });
        }

        // Validate date format
        const admissionDate = new Date(date);
        if (isNaN(admissionDate.getTime())) {
            return res.status(400).json({
                success: false,
                error: 'Invalid date format',
                message: 'date must be in YYYY-MM-DD format',
                timestamp: new Date().toISOString()
            });
        }

        // Create new admission record
        const newAdmission = {
            date: date,
            ward_id: ward_id,
            cases: cases,
            severity: severity,
            hospital_name: hospital_name || 'Unknown Hospital',
            submitted_at: new Date().toISOString(),
            id: generateAdmissionId()
        };

        // In production, this would be saved to a database
        // For now, we'll just return the validated data
        console.log('📝 New hospital admission submitted:', newAdmission);

        res.status(201).json({
            success: true,
            data: newAdmission,
            message: 'Hospital admission data submitted successfully',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('❌ Error submitting hospital admission:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit hospital admission',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * Helper function to get hospital admissions data
 */
async function getHospitalAdmissionsData() {
    try {
        const csvPath = path.join(__dirname, '../../../data/hospital/malaria_cases_mock.csv');
        const csvContent = await fs.readFile(csvPath, 'utf8');

        // Parse CSV (simple implementation)
        const lines = csvContent.trim().split('\n');
        const headers = lines[0].split(',').map(h => h.trim());

        const data = [];
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            if (values.length === headers.length) {
                const record = {};
                headers.forEach((header, index) => {
                    const value = values[index];
                    // Convert numeric fields
                    if (header === 'cases') {
                        record[header] = parseInt(value) || 0;
                    } else {
                        record[header] = value;
                    }
                });
                data.push(record);
            }
        }

        return data;
    } catch (error) {
        console.error('Error loading hospital admissions data:', error);
        return [];
    }
}

/**
 * Generate a unique admission ID
 */
function generateAdmissionId() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `ADM_${timestamp}_${random}`;
}

module.exports = router;
