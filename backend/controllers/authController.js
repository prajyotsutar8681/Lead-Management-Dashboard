const jwt = require('jsonwebtoken');
const User = require('../models/User');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });


const formatUser = (user) => {
  const stagePerms =
    user.stagePermissions instanceof Map
      ? Object.fromEntries(user.stagePermissions)
      : user.stagePermissions || {};

  return {
    id: user._id,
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
    pagePermissions:
      Array.isArray(user.pagePermissions) && user.pagePermissions.length > 0
        ? user.pagePermissions
        : null,
    stagePermissions: stagePerms,
  };
};


const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }

    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ message: 'A valid email is required' });
    }

    if (!password || typeof password !== 'string' || password.length < 6) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      ...(role && typeof role === 'string' && role.trim() ? { role: role.trim() } : {}),
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};


const loginUser = async (req, res, next) => {
  try {
    const { email, phone, identifier, password, portalType } = req.body;
    const loginId = String(identifier || email || phone || '').trim();

    if (!loginId || !password) {
      return res
        .status(400)
        .json({ message: 'Phone or email and password are required' });
    }

    const normalized = loginId.toLowerCase();
    const user = await User.findOne({
      $or: [{ email: normalized }, { phone: loginId }],
    });

    if (!user || !(await user.matchPassword(String(password)))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.status === 'Inactive') {
      return res
        .status(403)
        .json({ message: 'Your account is inactive. Contact Admin.' });
    }

    const roleLower = String(user.role || '').trim().toLowerCase();
    const isAdminAccount = roleLower === 'owner' || roleLower === 'admin';

    if (portalType === 'Admin' && !isAdminAccount) {
      return res.status(403).json({
        message: 'This account is not an Admin. Please select the Employee tab to sign in.',
      });
    }

    if (portalType === 'Employee' && isAdminAccount) {
      return res.status(403).json({
        message: 'Admin/Owner accounts must sign in using the Admin tab.',
      });
    }

    res.status(200).json({
      token: generateToken(user._id),
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};


const logoutUser = (req, res) => {
  res.status(200).json({ message: 'Logged out successfully' });
};


const getMe = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: 'Not authorized, invalid token' });
    }

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ user: formatUser(user) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
};
