const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const MasterTemplate = require('../models/MasterTemplate');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const WEBSITE_DELIVERY_STEPS = [
  'Requirement & Content Collection',
  'Domain & Hosting Setup',
  'UI/UX Design Approval',
  'Development & Integration',
  'Testing & Final Launch',
];

const MOBILE_APP_DELIVERY_STEPS = [
  'Requirement & Feature Specification',
  'UI/UX Wireframes & Prototype Approval',
  'Frontend & API Integration',
  'Device Testing & QA',
  'App Store & Play Store Deployment',
];

const buildDefaultTasks = async (projectType = 'Website') => {
  if (!projectType || projectType === 'None') return [];

  const template = await MasterTemplate.findOne({ projectType });
  if (template && Array.isArray(template.stages) && template.stages.length > 0) {
    return template.stages.map((stage) => ({
      title: stage.title,
      completed: false,
    }));
  }

  const steps =
    projectType === 'Mobile Application'
      ? MOBILE_APP_DELIVERY_STEPS
      : WEBSITE_DELIVERY_STEPS;
  return steps.map((title) => ({ title, completed: false }));
};


const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


const isValidObjectId = (id, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ message: 'Invalid lead ID' });
    return false;
  }
  return true;
};

const buildUniqueClientCode = async () => {
  const count = await Lead.countDocuments({ status: 'Converted' });
  return `CL-${101 + count}`;
};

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

    const leads = await Lead.find(filter)
      .populate('assignedTo', 'name email employeeId designation')
      .sort({ createdAt: -1 });
    res.status(200).json(leads);
  } catch (error) {
    next(error);
  }
};


const getLeadById = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id, res)) return;

    const lead = await Lead.findById(req.params.id).populate(
      'assignedTo',
      'name email employeeId designation'
    );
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

    const payload = { ...req.body };
    const status = payload.status || 'New';
    const projectType = payload.projectType || 'Website';
    const hasTasks = Array.isArray(payload.tasks) && payload.tasks.length > 0;

    if (status === 'Converted' && !payload.clientCode) {
      payload.clientCode = await buildUniqueClientCode();
    }

    if (status === 'Converted' && projectType !== 'None' && !hasTasks) {
      payload.tasks = await buildDefaultTasks(projectType);
    }

    const lead = await Lead.create(payload);
    const populatedLead = await Lead.findById(lead._id).populate(
      'assignedTo',
      'name email employeeId designation'
    );
    res.status(201).json(populatedLead);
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

    const existingLead = await Lead.findById(req.params.id);
    if (!existingLead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    const updatePayload = { ...req.body };
    const nextStatus = updatePayload.status ?? existingLead.status;
    const nextProjectType =
      updatePayload.projectType ?? existingLead.projectType ?? 'Website';
    const currentTasks = Array.isArray(updatePayload.tasks)
      ? updatePayload.tasks
      : existingLead.tasks || [];

    if (nextStatus === 'Converted' && !existingLead.clientCode && !updatePayload.clientCode) {
      updatePayload.clientCode = await buildUniqueClientCode();
    }

    if (
      nextStatus === 'Converted' &&
      nextProjectType !== 'None' &&
      currentTasks.length === 0
    ) {
      updatePayload.tasks = await buildDefaultTasks(nextProjectType);
    }

    const updatedLead = await Lead.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      {
        new: true,
        runValidators: true,
      }
    ).populate('assignedTo', 'name email employeeId designation');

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

