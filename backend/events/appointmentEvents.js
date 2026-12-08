const EventEmitter = require('events');

/**
 * Custom EventEmitter for MediSlot appointment lifecycle events.
 */
class AppointmentEmitter extends EventEmitter {}

module.exports = new AppointmentEmitter();
