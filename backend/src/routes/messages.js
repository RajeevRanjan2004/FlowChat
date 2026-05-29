import express from 'express';
import Message from '../models/Message.js';
import Chat from '../models/Chat.js';
import { protect } from '../middleware/auth.js';
import { getUploadedUrl, upload } from '../middleware/upload.js';

const router = express.Router();

const getMediaType = (mimetype) => {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('audio/')) return 'audio';
  return 'document';
};

router.get('/:chatId', protect, async (req, res) => {
  const chat = await Chat.findById(req.params.chatId);
  if (!chat?.participants.some((p) => String(p) === String(req.user._id))) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const messages = await Message.find({
    chat: req.params.chatId,
    deletedFor: { $ne: req.user._id },
    $or: [{ deletedForEveryone: false }, { deletedForEveryone: { $exists: false } }],
  })
    .populate('sender', 'name avatar')
    .populate('replyTo')
    .sort({ createdAt: 1 })
    .limit(100);

  res.json({ messages });
});

router.post('/:chatId', protect, upload.single('media'), async (req, res) => {
  const chat = await Chat.findById(req.params.chatId);
  if (!chat?.participants.some((p) => String(p) === String(req.user._id))) {
    return res.status(403).json({ message: 'Access denied' });
  }

  const { content, replyTo, forwarded } = req.body;
  let type = 'text';
  let mediaUrl = '';
  let mediaName = '';

  if (req.file) {
    type = req.body.type || getMediaType(req.file.mimetype);
    mediaUrl = getUploadedUrl(req.file);
    mediaName = req.file.originalname;
  }

  const message = await Message.create({
    chat: chat._id,
    sender: req.user._id,
    content: content || '',
    type,
    mediaUrl,
    mediaName,
    replyTo: replyTo || undefined,
    forwarded: forwarded === 'true' || forwarded === true,
    readBy: [{ user: req.user._id, at: new Date() }],
  });

  chat.lastMessage = message._id;
  await chat.save();

  const populated = await message.populate([
    { path: 'sender', select: 'name avatar' },
    { path: 'replyTo' },
  ]);

  const io = req.app.get('io');
  if (io) {
    io.to(`chat:${chat._id}`).emit('message:new', populated);
    chat.participants.forEach((p) => {
      io.to(`user:${p}`).emit('chat:update', { chatId: chat._id });
    });
  }

  res.status(201).json({ message: populated });
});

router.put('/:id/read', protect, async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ message: 'Not found' });
  if (!message.readBy.some((r) => String(r.user) === String(req.user._id))) {
    message.readBy.push({ user: req.user._id, at: new Date() });
    await message.save();
  }
  res.json({ message });
});

router.put('/:id/star', protect, async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ message: 'Not found' });
  const idx = message.starredBy.findIndex((id) => String(id) === String(req.user._id));
  if (idx >= 0) message.starredBy.splice(idx, 1);
  else message.starredBy.push(req.user._id);
  await message.save();
  res.json({ message });
});

router.delete('/:id', protect, async (req, res) => {
  const { forEveryone } = req.query;
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ message: 'Not found' });

  if (forEveryone === 'true' && String(message.sender) === String(req.user._id)) {
    message.deletedForEveryone = true;
    message.content = 'This message was deleted';
    message.mediaUrl = '';
  } else {
    if (!message.deletedFor.includes(req.user._id)) {
      message.deletedFor.push(req.user._id);
    }
  }
  await message.save();
  res.json({ message });
});

router.get('/starred/all', protect, async (req, res) => {
  const messages = await Message.find({ starredBy: req.user._id })
    .populate('sender', 'name avatar')
    .populate('chat')
    .sort({ updatedAt: -1 });
  res.json({ messages });
});

export default router;
