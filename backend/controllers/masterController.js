const mongoose = require('mongoose');
const MasterTemplate = require('../models/MasterTemplate');

const isValidObjectId = (id, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ message: 'Invalid template ID' });
    return false;
  }
  return true;
};

const normalizeStages = (stages = []) =>
  stages
    .map((stage) =>
      typeof stage === 'string'
        ? { title: stage.trim() }
        : { title: String(stage?.title || '').trim() }
    )
    .filter((stage) => stage.title.length > 0);

/**
 * @desc    Get all Master project stage templates
 * @route   GET /api/master
 */
const getMasterTemplates = async (req, res, next) => {
  try {
    const templates = await MasterTemplate.find({}).sort({ createdAt: 1 });
    res.status(200).json(templates);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new Master project stage template
 * @route   POST /api/master
 */
const createMasterTemplate = async (req, res, next) => {
  try {
    const { projectType, description, stages } = req.body;

    if (!projectType || !String(projectType).trim()) {
      return res.status(400).json({ message: 'Project type is required' });
    }

    const cleanedStages = normalizeStages(stages);
    if (cleanedStages.length === 0) {
      return res
        .status(400)
        .json({ message: 'At least one predefined stage is required' });
    }

    const existing = await MasterTemplate.findOne({
      projectType: String(projectType).trim(),
    });
    if (existing) {
      return res
        .status(400)
        .json({ message: 'A template for this project type already exists' });
    }

    const template = await MasterTemplate.create({
      projectType: String(projectType).trim(),
      description: String(description || '').trim(),
      stages: cleanedStages,
    });

    res.status(201).json(template);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a Master project stage template
 * @route   PUT /api/master/:id
 */
const updateMasterTemplate = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id, res)) return;

    const { projectType, description, stages } = req.body;
    const updateData = {};

    if (projectType !== undefined) {
      if (!String(projectType).trim()) {
        return res.status(400).json({ message: 'Project type cannot be empty' });
      }
      updateData.projectType = String(projectType).trim();
    }

    if (description !== undefined) {
      updateData.description = String(description).trim();
    }

    if (stages !== undefined) {
      const cleanedStages = normalizeStages(stages);
      if (cleanedStages.length === 0) {
        return res
          .status(400)
          .json({ message: 'At least one predefined stage is required' });
      }
      updateData.stages = cleanedStages;
    }

    const updated = await MasterTemplate.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Master template not found' });
    }

    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a Master project stage template
 * @route   DELETE /api/master/:id
 */
const deleteMasterTemplate = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id, res)) return;

    const deleted = await MasterTemplate.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Master template not found' });
    }

    res.status(200).json({ message: 'Master template deleted', id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMasterTemplates,
  createMasterTemplate,
  updateMasterTemplate,
  deleteMasterTemplate,
};
