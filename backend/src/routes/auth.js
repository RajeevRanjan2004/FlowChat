import express from 'express';
import User from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password required' });
    }
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const user = await User.create({ name, email, password, phone: phone || '' });
    const token = signToken(user._id);
    res.status(201).json({ user: user.toPublic(), token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    user.status = 'online';
    user.lastSeen = new Date();
    await user.save();
    const token = signToken(user._id);
    res.json({ user: user.toPublic(), token });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user.toPublic() });
});

router.post('/logout', protect, async (req, res) => {
  req.user.status = 'offline';
  req.user.lastSeen = new Date();
  await req.user.save();
  res.json({ message: 'Logged out' });
});

export default router;
