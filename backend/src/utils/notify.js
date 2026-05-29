export function pushNotification(io, userId, notification) {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit('notification:new', notification);
}
