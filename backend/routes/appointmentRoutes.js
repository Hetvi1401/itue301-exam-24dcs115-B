const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { validateAppointment } = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

/**
 * POST /api/v1/appointments
 * Patient only: Books an appointment with server-side fee calculation,
 * slot clash check, and async reminder event emission.
 */
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, timeSlot } = req.body;
      const normalizedDate = req.normalizedDate;
      const visitType = req.resolvedVisitType;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor does not exist or is currently unavailable.',
        });
      }

      const existing = await Appointment.findOne({
        doctorId,
        date: normalizedDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'This doctor is already booked for the selected date and time slot.',
        });
      }

      const computedFee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const appointment = await Appointment.create({
        appointmentNo: generateAppointmentNo(),
        patientId: req.user.id,
        doctorId: doctor._id,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee: computedFee,
        status: 'booked',
      });

      await appointment.populate('doctorId', 'name specialization');

      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
      });

      return res.status(201).json({
        success: true,
        appointment,
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/v1/appointments/my
 * Patient only: Lists the logged-in patient's appointments sorted newest first.
 */
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Owner only: Cancels an appointment if its status is currently 'booked'.
 */
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate(
      'doctorId',
      'name specialization'
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor only: Moves an appointment strictly one step forward:
 * booked -> checked-in -> in-consultation -> completed.
 */
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  async (req, res, next) => {
    try {
      const { status: targetStatus } = req.body || {};
      const appointment = await Appointment.findById(req.params.id).populate(
        'doctorId',
        'name specialization'
      );

      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Appointment not found.',
        });
      }

      const currentIndex = STATUS_FLOW.indexOf(appointment.status);
      if (currentIndex === -1 || currentIndex === STATUS_FLOW.length - 1) {
        return res.status(400).json({
          success: false,
          message: `Cannot advance appointment from status '${appointment.status}'.`,
        });
      }

      const expectedNextStatus = STATUS_FLOW[currentIndex + 1];
      if (targetStatus && targetStatus !== expectedNextStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${appointment.status}' to '${targetStatus}'. Next valid status is '${expectedNextStatus}'.`,
        });
      }

      appointment.status = expectedNextStatus;
      await appointment.save();

      return res.status(200).json({
        success: true,
        appointment,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
