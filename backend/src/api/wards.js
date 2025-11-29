const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

/**
 * @swagger
 * /api/wards:
 *   get:
 *     summary: Get all wards
 *     description: Retrieve information about all Bengaluru wards
 *     tags: [Wards]
 *     responses:
 *       200:
 *         description: Wards retrieved successfully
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
 *                     $ref: '#/components/schemas/Ward'
 *                 metadata:
 *                   type: object
 *                   properties:
 *                     total_wards:
 *                       type: integer
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 */
router.get('/', async (req, res) => {
    try {
        const wards = await getWardData();

        res.json({
            success: true,
            data: wards,
            metadata: {
                total_wards: wards.length,
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('❌ Error retrieving wards:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve wards',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @swagger
 * /api/wards/{wardId}:
 *   get:
 *     summary: Get specific ward information
 *     description: Retrieve detailed information about a specific ward
 *     tags: [Wards]
 *     parameters:
 *       - in: path
 *         name: wardId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ward identifier
 *     responses:
 *       200:
 *         description: Ward information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Ward'
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       404:
 *         description: Ward not found
 */
router.get('/:wardId', async (req, res) => {
    try {
        const { wardId } = req.params;
        const wards = await getWardData();
        const ward = wards.find(w => w.ward_id === wardId);

        if (!ward) {
            return res.status(404).json({
                success: false,
                error: 'Ward not found',
                message: `Ward with ID ${wardId} not found`,
                timestamp: new Date().toISOString()
            });
        }

        res.json({
            success: true,
            data: ward,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error(`❌ Error retrieving ward ${req.params.wardId}:`, error);
        res.status(500).json({
            success: false,
            error: 'Failed to retrieve ward',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * Helper function to get ward data
 */
async function getWardData() {
    try {
        const geojsonPath = path.join(__dirname, '../../../data/geospatial/bengaluru_wards_mock.geojson');
        const geojsonContent = await fs.readFile(geojsonPath, 'utf8');
        const geojsonData = JSON.parse(geojsonContent);

        return geojsonData.features.map(feature => ({
            ward_id: feature.properties.ward_id,
            ward_name: feature.properties.ward_name,
            properties: feature.properties,
            geometry: feature.geometry
        }));
    } catch (error) {
        console.error('Error loading ward data:', error);
        throw error;
    }
}

module.exports = router;
