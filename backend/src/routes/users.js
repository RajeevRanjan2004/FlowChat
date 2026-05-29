import express from 'express';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { getUploadedUrl, upload } from '../middleware/upload.js';

const router = express.Router();

const canSee = (viewer, target, field) => {
  const privacy = target.privacy?.[field] || 'everyone';
  if (privacy === 'everyone') return true;
  if (privacy === 'nobody') return false;
  return true;
};

router.get('/list', protect, async (req, res) => {
  const users = await User.find({
    _id: { $ne: req.user._id, $nin: req.user.blockedUsers || [] },
  })
    .select('name avatar phone status')
    .sort({ name: 1 })
    .limit(100);
  res.json({ users });
});

router.get('/search', protect, async (req, res) => {
  const q = req.query.q?.trim();
  if (!q) return res.json({ users: [] });
  const users = await User.find({
    _id: { $ne: req.user._id, $nin: req.user.blockedUsers },
    $or: [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }, { phone: new RegExp(q, 'i') }],
  })
    .select('-password')
    .limit(20);
  res.json({ users });
});

router.get('/:id', protect, async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return res.status(404).json({ message: 'User not found' });
  const pub = user.toPublic();
  if (!canSee(req.user, user, 'about')) pub.about = '';
  if (!canSee(req.user, user, 'profilePhoto')) pub.avatar = '';
  if (user.privacy?.lastSeen === 'nobody' && String(user._id) !== String(req.user._id)) {
    pub.lastSeen = null;
    pub.status = 'offline';
  }
  res.json({ user: pub });
});

router.put('/profile', protect, upload.single('avatar'), async (req, res) => {
  const { name, about, phone } = req.body;
  if (name) req.user.name = name;
  if (about !== undefined) req.user.about = about;
  if (phone !== undefined) req.user.phone = phone;
  if (req.file) req.user.avatar = getUploadedUrl(req.file);
  await req.user.save();
  res.json({ user: req.user.toPublic() });
});

router.put('/privacy', protect, async (req, res) => {
  const { lastSeen, profilePhoto, about, readReceipts, groups } = req.body;
  if (lastSeen) req.user.privacy.lastSeen = lastSeen;
  if (profilePhoto) req.user.privacy.profilePhoto = profilePhoto;
  if (about) req.user.privacy.about = about;
  if (readReceipts !== undefined) req.user.privacy.readReceipts = readReceipts;
  if (groups) req.user.privacy.groups = groups;
  await req.user.save();
  res.json({ user: req.user.toPublic() });
});

router.post('/block/:id', protect, async (req, res) => {
  const id = req.params.id;
  if (!req.user.blockedUsers.includes(id)) {
    req.user.blockedUsers.push(id);
    await req.user.save();
  }
  res.json({ message: 'User blocked' });
});

router.delete('/block/:id', protect, async (req, res) => {
  req.user.blockedUsers = req.user.blockedUsers.filter((u) => String(u) !== req.params.id);
  await req.user.save();
  res.json({ message: 'User unblocked' });
});

router.get('/blocked/list', protect, async (req, res) => {
  const users = await User.find({ _id: { $in: req.user.blockedUsers } }).select('-password');
  res.json({ users });
});

export default router;
