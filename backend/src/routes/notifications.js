import express from 'express';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/', protect, async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .populate('fromUser', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ notifications });
});

router.get('/unread-count', protect, async (req, res) => {
  const count = await Notification.countDocuments({ user: req.user._id, read: false });
  const friendRequestCount = await Notification.countDocuments({
    user: req.user._id,
    read: false,
    type: 'friend_request',
  });
  res.json({ count, friendRequestCount });
});

router.put('/read-all', protect, async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: 'All marked as read' });
});

router.put('/:id/read', protect, async (req, res) => {
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { new: true }
  ).populate('fromUser', 'name avatar');
  if (!n) return res.status(404).json({ message: 'Not found' });
  res.json({ notification: n });
});

export default router;
