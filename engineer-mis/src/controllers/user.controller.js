import User    from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// POST /api/users — admin creates a user directly (pre-verified, no email needed)
export const createUser = asyncHandler(async (req, res) => {
  const { email, password, role = 'viewer' } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }
  if (!['admin', 'viewer', 'contributor'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'An account with that email already exists' });
  }

  const user = await User.create({
    email:      email.toLowerCase().trim(),
    password,                  // pre-save hook hashes it
    role,
    isVerified: true,          // admin-created accounts are pre-verified
  });

  res.status(201).json({
    success: true,
    data: {
      _id:        user._id,
      email:      user.email,
      role:       user.role,
      isVerified: user.isVerified,
      createdAt:  user.createdAt,
    },
  });
});

// GET /api/users — list all users (admin only)
export const getUsers = asyncHandler(async (_req, res) => {
  const users = await User.find({})
    .select('email role isVerified createdAt')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: users });
});

// PATCH /api/users/:id/role — change a user's role (admin only)
export const updateUserRole = asyncHandler(async (req, res) => {
  const { id }   = req.params;
  const { role } = req.body;

  if (!['admin', 'viewer', 'contributor'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }
  if (String(id) === String(req.user.id)) {
    return res.status(400).json({ message: 'You cannot change your own role' });
  }

  const user = await User.findByIdAndUpdate(
    id,
    { role },
    { new: true, runValidators: true }
  ).select('email role isVerified createdAt').lean();

  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ success: true, data: user });
});

// DELETE /api/users/:id — remove a user (admin only)
export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (String(id) === String(req.user.id)) {
    return res.status(400).json({ message: 'You cannot delete your own account' });
  }
  const target = await User.findById(id).lean();
  if (!target) return res.status(404).json({ message: 'User not found' });
  if (target.role === 'admin') {
    return res.status(403).json({ message: 'Admin accounts cannot be deleted. Change their role first.' });
  }
  await User.findByIdAndDelete(id);
  res.json({ success: true, message: 'User deleted' });
});
