module.exports = {
  Firm: require('./Firm'),
  User: require('./User'),
  CustomFieldDefinition: require('./CustomFieldDefinition'),
  Lead: require('./Lead'),
  Client: require('./Client'),
  Matter: require('./Matter'),
  MatterTimelineEntry: require('./MatterTimelineEntry'),
  ...require('./IntakeForm'), // IntakeFormConfig, IntakeSubmission
  ...require('./CalendarEvent'), // CalendarEvent, DeadlineReminder
  Note: require('./Note'),
  ...require('./Document'), // Document, DocumentVersion
  BillingRate: require('./BillingRate'),
  TimeEntry: require('./TimeEntry'),
  Timer: require('./Timer'),
  FixedCharge: require('./FixedCharge'),
  Invoice: require('./Invoice'),
  ...require('./Message'), // MessageThread, Message
  Payment: require('./Payment'),
  ESignatureRequest: require('./ESignatureRequest'),
  AuditLogEntry: require('./AuditLogEntry'),
};
