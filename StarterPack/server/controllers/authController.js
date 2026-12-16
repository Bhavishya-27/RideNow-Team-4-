import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

const PUBLIC_ROLES = ['user', 'driver', 'bus_operator'];

const formatAuthUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  role: user.role,
  isActive: user.isActive,
  emergencyContact: user.emergencyContact || { name: '', phone: '' },
  createdAt: user.createdAt
});

// @desc    Register a new user (rider, driver, or bus_operator; admin is blocked)
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  const { name, email, password, phone, role } = req.body;

  try {
    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Name, email, and password are required');
    }

    // Never allow public admin registration
    if (role === 'admin') {
      res.status(403);
      throw new Error('Admin accounts cannot be self-registered');
    }

    const assignedRole = role && PUBLIC_ROLES.includes(role) ? role : 'user';
    if (role && !PUBLIC_ROLES.includes(role)) {
      res.status(400);
      throw new Error('Invalid role selected');
    }

    const userExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (userExists) {
      res.status(400);
      throw new Error('User already exists');
    }

    const user = await User.create({
      name,
      email,
      password,
      phone: phone || '',
      role: assignedRole
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        ...formatAuthUser(user),
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get JWT token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      res.status(400);
      throw new Error('Please provide email and password');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !(await user.comparePassword(password))) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    if (user.isActive === false) {
      res.status(403);
      throw new Error('Your account is deactivated. Please contact support.');
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        ...formatAuthUser(user),
        token: generateToken(user._id)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in user profile
// @route   GET /api/auth/me
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: req.user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update logged-in user profile (name, phone, emergencyContact, optional password)
// @route   PUT /api/auth/me
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const { name, phone, emergencyContact, password } = req.body;
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (emergencyContact !== undefined) {
      user.emergencyContact = {
        name: emergencyContact.name || '',
        phone: emergencyContact.phone || ''
      };
    }
    if (password) {
      if (password.length < 6) {
        res.status(400);
        throw new Error('Password must be at least 6 characters');
      }
      user.password = password;
    }

    const updated = await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: formatAuthUser(updated)
    });
  } catch (error) {
    next(error);
  }
};
