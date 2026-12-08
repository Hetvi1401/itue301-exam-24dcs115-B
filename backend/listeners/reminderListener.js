const appointmentEvents = require('../events/appointmentEvents');

/**
 * Registers the asynchronous SMS reminder listener once at server startup.
 */
appointmentEvents.on('appointment-booked', (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const formattedDate = date ? new Date(date).toISOString().slice(0, 10) : '';
    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | Sending SMS for ${appointmentNo} (${doctorName} on ${formattedDate} at ${timeSlot})`
    );

    setTimeout(() => {
      try {
        console.log(
          `[REMINDER] done  | ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
        );
      } catch (innerErr) {
        console.error('[REMINDER] error in timer callback:', innerErr.message);
      }
    }, 2000);
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});
