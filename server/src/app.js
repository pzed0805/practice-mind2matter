const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const leadRoutes = require('./routes/leadRoutes');
const clientRoutes = require('./routes/clientRoutes');
const matterRoutes = require('./routes/matterRoutes');
const noteRoutes = require('./routes/noteRoutes');
const documentRoutes = require('./routes/documentRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const billingRoutes = require('./routes/billingRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const eSignatureRoutes = require('./routes/eSignatureRoutes');
const portalRoutes = require('./routes/portalRoutes');
const auditLogRoutes = require('./routes/auditLogRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const intakeRoutes = require('./routes/intakeRoutes');
const publicIntakeRoutes = require('./routes/publicIntakeRoutes');
const customFieldRoutes = require('./routes/customFieldRoutes');
const { userRouter, firmRouter } = require('./routes/userFirmRoutes');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'practice365-api' }));

// Staff-authenticated resource routes (Sections 1-6, 9-11)
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/matters', matterRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/calendar-events', calendarRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/esignature', eSignatureRoutes); // mixed public/staff, see file
app.use('/api/audit-log', auditLogRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/intake', intakeRoutes);
app.use('/api/custom-fields', customFieldRoutes);
app.use('/api/users', userRouter);
app.use('/api/firm', firmRouter);

// Client portal routes (Section 7)
app.use('/api/portal', portalRoutes);

// Public, unauthenticated routes (Section 2.1 embeddable intake form)
app.use('/api/public/intake-forms', publicIntakeRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
