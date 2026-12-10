const mongoose = require('mongoose');
const { normalizeRole } = require('../middleware/authMiddleware');
const User = require('../models/User');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const formatTeamMember = (user) => {
  const stagePerms =
    user.stagePermissions instanceof Map
      ? Object.fromEntries(user.stagePermissions)
      : user.stagePermissions || {};

  return {
    id: user._id,
    _id: user._id,
    employeeId: user.employeeId || '',
    name: user.name,
    firstName: user.firstName || user.name?.split(' ')[0] || '',
    lastName: user.lastName || user.name?.split(' ').slice(1).join(' ') || '',
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    designation: user.designation || user.role,
    department: user.department || 'Sales',
    status: user.status || 'Active',
    pagePermissions: Array.isArray(user.pagePermissions)
      ? user.pagePermissions
      : ['overview', 'leads', 'clients', 'followups'],
    stagePermissions: stagePerms,
    createdAt: user.createdAt,
  };
};

/**
 * @desc    Get all team members
 * @route   GET /api/team
 */
const getTeamMembers = async (req, res, next) => {
  try {
    const members = await User.find({})
      .select('-password')
      .sort({ createdAt: -1 });
    res.status(200).json(members.map(formatTeamMember));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a new team member
 * @route   POST /api/team
 */
const createTeamMember = async (req, res, next) => {
  try {
    const {
      employeeId,
      firstName,
      lastName,
      name,
      email,
      phone,
      password,
      role,
      designation,
      department,
      status,
      pagePermissions,
      stagePermissions,
    } = req.body;

    const fName = String(firstName || '').trim();
    const lName = String(lastName || '').trim();
    const fullName = String(name || `${fName} ${lName}`).trim();

    if (!fullName) {
      return res.status(400).json({ message: 'First name is required' });
    }

    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
      return res.status(400).json({ message: 'A valid email is required' });
    }

    if (!password || String(password).length < 6) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(400)
        .json({ message: 'A team member with this email already exists' });
    }

    const actorRole = normalizeRole(req.user?.role);
    const requestedRole = String(role || 'Employee').trim();
    if (actorRole !== 'Owner' && normalizeRole(requestedRole) !== 'Employee') {
      return res.status(403).json({
        message: 'Only Admin / Owner can assign elevated access roles.',
      });
    }
    if (
      requestedRole.toLowerCase() === 'owner' ||
      requestedRole.toLowerCase() === 'admin'
    ) {
      const existingAdmin = await User.findOne({
        role: { $in: ['Owner', 'Admin', 'owner', 'admin'] },
      });
      if (existingAdmin) {
        return res.status(400).json({
          message: 'Only one Admin / Owner account is allowed.',
        });
      }
    }

    let finalEmpId = String(employeeId || '').trim();
    if (!finalEmpId) {
      const count = await User.countDocuments();
      finalEmpId = `EMP-${101 + count}`;
    }

    const member = await User.create({
      employeeId: finalEmpId,
      name: fullName,
      firstName: fName || fullName.split(' ')[0],
      lastName: lName || fullName.split(' ').slice(1).join(' '),
      email: normalizedEmail,
      phone: String(phone || '').trim(),
      password: String(password),
      role: role || 'Employee',
      designation: String(designation || role || 'Team Member').trim(),
      department: String(department || 'Sales').trim(),
      status: status === 'Inactive' ? 'Inactive' : 'Active',
      pagePermissions: Array.isArray(pagePermissions)
        ? pagePermissions
        : ['overview', 'leads', 'clients', 'followups'],
      stagePermissions:
        stagePermissions && typeof stagePermissions === 'object'
          ? stagePermissions
          : {},
    });

    res.status(201).json(formatTeamMember(member));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a team member (including optional password change)
 * @route   PUT /api/team/:id
 */
const updateTeamMember = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid team member ID' });
    }

    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Team member not found' });
    }

    const {
      employeeId,
      firstName,
      lastName,
      name,
      email,
      phone,
      password,
      role,
      designation,
      department,
      status,
      pagePermissions,
      stagePermissions,
    } = req.body;

    if (firstName !== undefined) member.firstName = String(firstName).trim();
    if (lastName !== undefined) member.lastName = String(lastName).trim();
    if (name !== undefined || firstName !== undefined || lastName !== undefined) {
      const combined = String(
        name || `${member.firstName} ${member.lastName}`
      ).trim();
      if (!combined) {
        return res.status(400).json({ message: 'First name is required' });
      }
      member.name = combined;
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ message: 'A valid email is required' });
      }
      member.email = normalizedEmail;
    }

    if (employeeId !== undefined) member.employeeId = String(employeeId).trim();
    if (phone !== undefined) member.phone = String(phone).trim();
    const actorRole = normalizeRole(req.user?.role);
    if (role !== undefined && String(role).trim() !== member.role) {
      if (actorRole !== 'Owner') {
        return res.status(403).json({
          message: 'Only Admin / Owner can change access roles.',
        });
      }
      const nextRole = String(role).trim();
      if (
        nextRole.toLowerCase() === 'owner' ||
        nextRole.toLowerCase() === 'admin'
      ) {
        const existingAdmin = await User.findOne({
          _id: { $ne: member._id },
          role: { $in: ['Owner', 'Admin', 'owner', 'admin'] },
        });
        if (existingAdmin) {
          return res.status(400).json({
            message: 'Only one Admin / Owner account is allowed.',
          });
        }
      }
      member.role = nextRole;
    }
    if (designation !== undefined)
      member.designation = String(designation).trim();
    if (department !== undefined)
      member.department = String(department).trim();
    if (status !== undefined) member.status = status;
    if (Array.isArray(pagePermissions)) {
      member.pagePermissions = pagePermissions;
    }
    if (stagePermissions && typeof stagePermissions === 'object') {
      member.stagePermissions = stagePermissions;
    }

    // Only update password if a non-empty value is provided
    if (password && String(password).trim()) {
      if (String(password).length < 6) {
        return res
          .status(400)
          .json({ message: 'Password must be at least 6 characters' });
      }
      member.password = String(password);
    }

    await member.save();
    res.status(200).json(formatTeamMember(member));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a team member
 * @route   DELETE /api/team/:id
 */
const deleteTeamMember = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid team member ID' });
    }

    if (String(req.user._id) === String(req.params.id)) {
      return res
        .status(400)
        .json({ message: 'You cannot delete your own active account' });
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Team member not found' });
    }

    res
      .status(200)
      .json({ message: 'Team member deleted', id: req.params.id });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
};
