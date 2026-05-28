import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Message from '../models/Message.js';
import Chat from '../models/Chat.js';
import { areFriends } from '../utils/friends.js';

const onlineUsers = new Map();

export const initSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Auth required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    onlineUsers.set(userId, socket.id);

    User.findByIdAndUpdate(userId, { status: 'online', lastSeen: new Date() }).exec();
    socket.join(`user:${userId}`);
    io.emit('user:status', { userId, status: 'online' });

    socket.on('chat:join', (chatId) => {
      socket.join(`chat:${chatId}`);
    });

    socket.on('chat:leave', (chatId) => {
      socket.leave(`chat:${chatId}`);
    });

    socket.on('typing:start', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('typing:start', {
        chatId,
        userId,
        name: socket.user.name,
      });
    });

    socket.on('typing:stop', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('typing:stop', { chatId, userId });
    });

    socket.on('message:send', async (payload, callback) => {
      try {
        const { chatId, content, type, mediaUrl, mediaName, replyTo, forwarded } = payload;
        const chat = await Chat.findById(chatId);
        if (!chat?.participants.some((p) => String(p) === userId)) {
          return callback?.({ error: 'Access denied' });
        }

        const message = await Message.create({
          chat: chatId,
          sender: socket.user._id,
          content: content || '',
          type: type || 'text',
          mediaUrl: mediaUrl || '',
          mediaName: mediaName || '',
          replyTo,
          forwarded: !!forwarded,
          readBy: [{ user: socket.user._id, at: new Date() }],
        });

        chat.lastMessage = message._id;
        await chat.save();

        const populated = await message.populate([
          { path: 'sender', select: 'name avatar' },
          { path: 'replyTo' },
        ]);

        io.to(`chat:${chatId}`).emit('message:new', populated);
        chat.participants.forEach((p) => {
          if (String(p) !== userId) {
            io.to(`user:${p}`).emit('chat:update', { chatId });
          }
        });
        callback?.({ message: populated });
      } catch (err) {
        callback?.({ error: err.message });
      }
    });

    socket.on('message:read', async ({ messageId, chatId }) => {
      const message = await Message.findById(messageId);
      if (!message) return;
      if (!message.readBy.some((r) => String(r.user) === userId)) {
        message.readBy.push({ user: socket.user._id, at: new Date() });
        await message.save();
      }
      io.to(`chat:${chatId}`).emit('message:read', {
        messageId,
        userId,
        chatId,
      });
    });

    socket.on('message:delete', async ({ messageId, chatId, forEveryone }) => {
      const message = await Message.findById(messageId);
      if (!message) return;
      if (forEveryone && String(message.sender) === userId) {
        message.deletedForEveryone = true;
        message.content = 'This message was deleted';
        message.mediaUrl = '';
      } else {
        message.deletedFor.push(socket.user._id);
      }
      await message.save();
      io.to(`chat:${chatId}`).emit('message:deleted', { messageId, forEveryone });
    });

    // WebRTC signaling
    socket.on('call:offer', async ({ to, chatId, offer, callType }, callback) => {
      const friends = await areFriends(userId, to);
      if (!friends) {
        callback?.({ error: 'You can only call friends' });
        return;
      }
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit('call:offer', {
          from: userId,
          fromName: socket.user.name,
          fromAvatar: socket.user.avatar,
          chatId,
          offer,
          callType,
        });
        callback?.({ ok: true });
      } else {
        callback?.({ error: 'User is offline' });
      }
    });

    socket.on('call:answer', ({ to, answer }) => {
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit('call:answer', { from: userId, answer });
      }
    });

    socket.on('call:ice-candidate', ({ to, candidate }) => {
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit('call:ice-candidate', { from: userId, candidate });
      }
    });

    socket.on('call:end', ({ to }) => {
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit('call:end', { from: userId });
      }
    });

    socket.on('call:reject', ({ to }) => {
      const targetSocket = onlineUsers.get(to);
      if (targetSocket) {
        io.to(targetSocket).emit('call:reject', { from: userId });
      }
    });

    socket.on('disconnect', async () => {
      onlineUsers.delete(userId);
      await User.findByIdAndUpdate(userId, {
        status: 'offline',
        lastSeen: new Date(),
      });
      io.emit('user:status', { userId, status: 'offline', lastSeen: new Date() });
    });
  });
};

export const getOnlineUsers = () => onlineUsers;
