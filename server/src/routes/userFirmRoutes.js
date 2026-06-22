const express = require('express');
const { createUser, listUsers, updatePermissions, updateFirmBranding, getFirm } = require('../controllers/userController');
const { requireStaffAuth, requireAttorney, requirePermission } = require('../middleware/authMiddleware');

const userRouter = express.Router();
userRouter.use(requireStaffAuth);
userRouter.post('/', requireAttorney, createUser);
userRouter.get('/', listUsers);
userRouter.patch('/:id/permissions', requireAttorney, updatePermissions);

const firmRouter = express.Router();
firmRouter.use(requireStaffAuth);
firmRouter.get('/', getFirm);
firmRouter.patch('/', requirePermission('manageFirmSettings'), updateFirmBranding);

module.exports = { userRouter, firmRouter };
