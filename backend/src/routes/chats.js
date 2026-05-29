import express from 'express';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { getUploadedUrl, upload } from '../middleware/upload.js';
import { areFriends } from '../utils/friends.js';

const router = express.Router();

router.get('/', protect, async (req, res) => {
  const chats = await Chat.find({
    participants: req.user._id,
    deletedFor: { $not: { $elemMatch: { user: req.user._id } } },
  })
    .populate('participants', '-password')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'name avatar' },
    })
    .sort({ updatedAt: -1 });

  const enriched = chats.map((chat) => {
    const obj = chat.toObject();
    obj.isPinned = chat.pinnedBy?.some((id) => String(id) === String(req.user._id));
    obj.isMuted = chat.mutedBy?.some((m) => String(m.user) === String(req.user._id));
    obj.isArchived = chat.archivedBy?.some((id) => String(id) === String(req.user._id));
    if (!chat.isGroup) {
      const other = chat.participants.find((p) => String(p._id) !== String(req.user._id));
      obj.otherUser = other || null;
      if (!other) return null;
    }
    return obj;
  });

  const valid = enriched.filter(Boolean);

  valid.sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return new Date(b.updatedAt) - new Date(a.updatedAt);
  });

  res.json({ chats: valid });
});

router.post('/direct', protect, async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ message: 'userId required' });
  if (String(userId) === String(req.user._id)) {
    return res.status(400).json({ message: 'Cannot start a chat with yourself' });
  }

  if (!(await areFriends(req.user._id, userId))) {
    return res.status(403).json({ message: 'You can only chat with friends. Send a friend request first.' });
  }

  let chat = await Chat.findOne({
    isGroup: false,
    participants: { $all: [req.user._id, userId], $size: 2 },
  }).populate('participants', '-password');

  if (!chat) {
    chat = await Chat.create({
      isGroup: false,
      participants: [req.user._id, userId],
    });
    chat = await chat.populate('participants', '-password');
  }

  const obj = chat.toObject();
  obj.otherUser = chat.participants.find((p) => String(p._id) !== String(req.user._id));
  res.json({ chat: obj });
});

router.post('/group', protect, async (req, res) => {
  const { name, participantIds } = req.body;
  if (!name || !participantIds?.length) {
    return res.status(400).json({ message: 'Name and participants required' });
  }
  const participants = [...new Set([req.user._id.toString(), ...participantIds])];
  const chat = await Chat.create({
    isGroup: true,
    name,
    participants,
    admins: [req.user._id],
  });
  const populated = await chat.populate('participants', '-password');
  res.status(201).json({ chat: populated });
});

router.put('/:id/pin', protect, async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat?.participants.some((p) => String(p) === String(req.user._id))) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const idx = chat.pinnedBy.findIndex((id) => String(id) === String(req.user._id));
  if (idx >= 0) chat.pinnedBy.splice(idx, 1);
  else chat.pinnedBy.push(req.user._id);
  await chat.save();
  res.json({ chat });
});

router.put('/:id/mute', protect, async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) return res.status(404).json({ message: 'Chat not found' });
  const { hours } = req.body;
  const until = hours ? new Date(Date.now() + hours * 3600000) : null;
  chat.mutedBy = chat.mutedBy.filter((m) => String(m.user) !== String(req.user._id));
  if (until) chat.mutedBy.push({ user: req.user._id, until });
  await chat.save();
  res.json({ chat });
});

router.put('/:id/archive', protect, async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) return res.status(404).json({ message: 'Chat not found' });
  const idx = chat.archivedBy.findIndex((id) => String(id) === String(req.user._id));
  if (idx >= 0) chat.archivedBy.splice(idx, 1);
  else chat.archivedBy.push(req.user._id);
  await chat.save();
  res.json({ chat });
});

router.delete('/:id', protect, async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) return res.status(404).json({ message: 'Chat not found' });
  chat.deletedFor.push({ user: req.user._id, at: new Date() });
  await chat.save();
  res.json({ message: 'Chat deleted for you' });
});

router.post('/:id/avatar', protect, upload.single('avatar'), async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat?.isGroup) return res.status(400).json({ message: 'Groups only' });
  if (!chat.admins.some((a) => String(a) === String(req.user._id))) {
    return res.status(403).json({ message: 'Admin only' });
  }
  if (req.file) {
    chat.avatar = getUploadedUrl(req.file);
    await chat.save();
  }
  res.json({ chat });
});

export default router;
