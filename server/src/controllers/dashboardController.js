const asyncHandler = require('express-async-handler');
const { Firm } = require('../models');
const dashboardService = require('../services/dashboardService');

/** GET /api/dashboard?scope=firm|mine */
const getDashboard = asyncHandler(async (req, res) => {
  const { scope } = req.query;
  const firm = await Firm.findById(req.firmId);
  const attorneyId = scope === 'mine' ? req.user._id : null;

  const data = await dashboardService.getFirmDashboard({
    firmId: req.firmId,
    attorneyId,
    thresholdDays: firm?.inactivityThresholdDays || 14,
  });

  res.json(data);
});

module.exports = { getDashboard };
