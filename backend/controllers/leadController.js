const mongoose = require('mongoose');
const Lead = require('../models/Lead');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


const isValidObjectId = (id, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ message: 'Invalid lead ID' });
    return false;
  }
  return true;
};

/**
 * @desc    Get all leads (supports optional search, status, and source filters)
 * @route   GET /api/leads
 */
const getLeads = async (req, res, next) => {
  try {
    const { search, status, source } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      filter.status = status;
    }

    if (source && source !== 'All') {
      filter.source = source;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { fullName: searchRegex },
        { company: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
      ];
    }

    const leads = await Lead.find(filter).sort({ createdAt: -1 });
    res.status(200).json(leads);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single lead by ID
 * @route   GET /api/leads/:id
 */
const getLeadById = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id, res)) return;

    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    res.status(200).json(lead);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new lead
 * @route   POST /api/leads
 */
const createLead = async (req, res, next) => {
  try {
    const { fullName, email } = req.body;

    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
      return res.status(400).json({ message: 'Full name is required' });
    }

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ message: 'A valid email address is required' });
    }

    const lead = await Lead.create(req.body);
    res.status(201).json(lead);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a lead by ID
 * @route   PUT /api/leads/:id
 */
const updateLead = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id, res)) return;

    const updatedLead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedLead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    res.status(200).json(updatedLead);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a lead by ID
 * @route   DELETE /api/leads/:id
 */
const deleteLead = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id, res)) return;

    const deletedLead = await Lead.findByIdAndDelete(req.params.id);
    if (!deletedLead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    res.status(200).json({ message: 'Lead deleted successfully', id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead,
};

