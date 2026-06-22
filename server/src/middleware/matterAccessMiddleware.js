const asyncHandler = require('express-async-handler');
const { Matter } = require('../models');

/**
 * Matter access guard - Section 9.1: "Matter-level access can be restricted to specific
 * users beyond the base role (e.g., a sensitive matter visible only to the responsible
 * attorney)." Loads the matter, checks firm tenancy, and - if restrictedAccessUserIds is
 * non-empty - requires the requesting user to be the responsible attorney or explicitly
 * listed. Attaches req.matter for downstream handlers.
 */
const requireMatterAccess = asyncHandler(async (req, res, next) => {
  const matterId = req.params.matterId || req.params.id || req.body.matter;
  const matter = await Matter.findById(matterId);
  if (!matter) {
    res.status(404);
    throw new Error('Matter not found.');
  }
  if (String(matter.firm) !== String(req.firmId)) {
    res.status(403);
    throw new Error('Matter does not belong to your firm.');
  }

  const isResponsibleAttorney = String(matter.responsibleAttorney) === String(req.user._id);
  const isExplicitlyGranted = matter.restrictedAccessUserIds.some((id) => String(id) === String(req.user._id));

  if (matter.restrictedAccessUserIds.length > 0 && !isResponsibleAttorney && !isExplicitlyGranted) {
    res.status(403);
    throw new Error('This matter has restricted access. You do not have permission to view it.');
  }

  req.matter = matter;
  next();
});

module.exports = { requireMatterAccess };
