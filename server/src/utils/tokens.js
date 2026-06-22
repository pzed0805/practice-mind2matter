const jwt = require('jsonwebtoken');

function signStaffToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), firm: user.firm.toString(), role: user.role, kind: 'staff' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

function verifyStaffToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function signPortalToken(client) {
  return jwt.sign(
    { sub: client._id.toString(), firm: client.firm.toString(), kind: 'portal' },
    process.env.PORTAL_JWT_SECRET,
    { expiresIn: process.env.PORTAL_JWT_EXPIRES_IN || '8h' }
  );
}

function verifyPortalToken(token) {
  return jwt.verify(token, process.env.PORTAL_JWT_SECRET);
}

module.exports = { signStaffToken, verifyStaffToken, signPortalToken, verifyPortalToken };
