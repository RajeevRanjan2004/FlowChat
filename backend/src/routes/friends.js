import express from 'express';
import FriendRequest from '../models/FriendRequest.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { areFriends, getFriendIds } from '../utils/friends.js';
import { pushNotification } from '../utils/notify.js';

const router = express.Router();

router.get('/', protect, async (req, res) => {
  const friendIds = await getFriendIds(req.user._id);
  const friends = await User.find({ _id: { $in: friendIds } }).select('name avatar phone status');
  res.json({ friends });
});

router.get('/requests', protect, async (req, res) => {
  const incoming = await FriendRequest.find({ to: req.user._id, status: 'pending' })
    .populate('from', 'name avatar')
    .sort({ createdAt: -1 });
  const outgoing = await FriendRequest.find({ from: req.user._id, status: 'pending' })
    .populate('to', 'name avatar')
    .sort({ createdAt: -1 });
  res.json({ incoming, outgoing });
});

router.get('/status/:userId', protect, async (req, res) => {
  const targetId = req.params.userId;
  const friends = await areFriends(req.user._id, targetId);
  if (friends) return res.json({ status: 'friends' });

  const sent = await FriendRequest.findOne({ from: req.user._id, to: targetId, status: 'pending' });
  if (sent) return res.json({ status: 'pending_sent', requestId: sent._id });

  const received = await FriendRequest.findOne({ from: targetId, to: req.user._id, status: 'pending' });
  if (received) return res.json({ status: 'pending_received', requestId: received._id });

  res.json({ status: 'none' });
});

router.post('/request/:userId', protect, async (req, res) => {
  const toId = req.params.userId;
  if (String(toId) === String(req.user._id)) {
    return res.status(400).json({ message: 'Cannot add yourself' });
  }
  const target = await User.findById(toId);
  if (!target) return res.status(404).json({ message: 'User not found' });

  if (await areFriends(req.user._id, toId)) {
    return res.status(400).json({ message: 'Already friends' });
  }

  let fr = await FriendRequest.findOne({
    $or: [
      { from: req.user._id, to: toId },
      { from: toId, to: req.user._id },
    ],
  });

  if (fr?.status === 'pending') {
    return res.status(400).json({ message: 'Friend request already pending' });
  }
  if (fr?.status === 'accepted') {
    return res.status(400).json({ message: 'Already friends' });
  }

  if (fr) {
    fr.from = req.user._id;
    fr.to = toId;
    fr.status = 'pending';
    await fr.save();
  } else {
    fr = await FriendRequest.create({ from: req.user._id, to: toId });
  }

  const notification = await Notification.create({
    user: toId,
    type: 'friend_request',
    title: 'New friend request',
    body: `${req.user.name} sent you a friend request`,
    fromUser: req.user._id,
    relatedId: fr._id,
  });
  const populated = await notification.populate('fromUser', 'name avatar');

  const io = req.app.get('io');
  pushNotification(io, toId, populated);

  res.status(201).json({ request: fr, notification: populated });
});

router.put('/accept/:requestId', protect, async (req, res) => {
  const fr = await FriendRequest.findById(req.params.requestId);
  if (!fr || String(fr.to) !== String(req.user._id) || fr.status !== 'pending') {
    return res.status(404).json({ message: 'Request not found' });
  }
  fr.status = 'accepted';
  await fr.save();

  await Notification.updateMany(
    { user: req.user._id, relatedId: fr._id, type: 'friend_request' },
    { read: true }
  );

  const notification = await Notification.create({
    user: fr.from,
    type: 'friend_accepted',
    title: 'Friend request accepted',
    body: `${req.user.name} accepted your friend request`,
    fromUser: req.user._id,
    relatedId: fr._id,
  });
  const populated = await notification.populate('fromUser', 'name avatar');

  const io = req.app.get('io');
  pushNotification(io, fr.from, populated);
  io?.to(`user:${fr.from}`).emit('friends:updated', {});
  io?.to(`user:${req.user._id}`).emit('friends:updated', {});

  res.json({ request: fr, notification: populated });
});

router.put('/reject/:requestId', protect, async (req, res) => {
  const fr = await FriendRequest.findById(req.params.requestId);
  if (!fr || String(fr.to) !== String(req.user._id) || fr.status !== 'pending') {
    return res.status(404).json({ message: 'Request not found' });
  }
  fr.status = 'rejected';
  await fr.save();
  await Notification.updateMany({ relatedId: fr._id }, { read: true });
  res.json({ request: fr });
});

router.delete('/request/:requestId', protect, async (req, res) => {
  const fr = await FriendRequest.findById(req.params.requestId);
  if (!fr || String(fr.from) !== String(req.user._id)) {
    return res.status(404).json({ message: 'Request not found' });
  }
  await fr.deleteOne();
  res.json({ message: 'Request cancelled' });
});

export default router;
