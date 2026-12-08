const express = require('express');
const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

const DOCTOR_CACHE_KEY = 'doctors:all';
const doctorCache = new NodeCache({ stdTTL: 60 });

/**
 * GET /api/v1/doctors
 * Public: Returns all doctors with fees, cached for 60s with X-Cache header.
 */
router.get('/', async (_req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get(DOCTOR_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    doctorCache.set(DOCTOR_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/doctors/:id
 * Doctor only: Toggles (or sets) doctor availability and invalidates cache.
 */
router.patch('/:id', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    if (typeof req.body?.isAvailable === 'boolean') {
      doctor.isAvailable = req.body.isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();
    doctorCache.del(DOCTOR_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Doctor availability updated to ${doctor.isAvailable}.`,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
