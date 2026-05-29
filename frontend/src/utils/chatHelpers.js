/** Other participant in a 1:1 chat (never the logged-in user). */
export function getOtherParticipant(chat, currentUserId) {
  if (!chat || chat.isGroup) return null;
  const id = String(currentUserId);
  if (chat.otherUser && String(chat.otherUser._id) !== id) return chat.otherUser;
  return chat.participants?.find((p) => String(p._id) !== id) || null;
}

export function getChatDisplayName(chat, currentUserId) {
  if (chat?.isGroup) return chat.name || 'Group';
  return getOtherParticipant(chat, currentUserId)?.name || 'Unknown';
}

export function getChatAvatar(chat, currentUserId) {
  if (chat?.isGroup) return chat.avatar;
  return getOtherParticipant(chat, currentUserId)?.avatar;
}

/** Chats the current user can use (1:1 must be with someone else). */
export function filterChatsForUser(chats, currentUserId) {
  const id = String(currentUserId);
  return (chats || []).filter(
    (c) => c.isGroup || (getOtherParticipant(c, id) && String(getOtherParticipant(c, id)._id) !== id)
  );
}

/** Registered users except the logged-in account. */
export function filterUsersForChat(users, currentUserId) {
  const id = String(currentUserId);
  return (users || []).filter((u) => String(u._id) !== id);
}

export function statusLabel(user) {
  if (!user) return 'offline';
  if (user.status === 'online') return 'online';
  return 'offline';
}
