import FriendRequest from '../models/FriendRequest.js';

export async function areFriends(userIdA, userIdB) {
  if (!userIdA || !userIdB || String(userIdA) === String(userIdB)) return false;
  const fr = await FriendRequest.findOne({
    status: 'accepted',
    $or: [
      { from: userIdA, to: userIdB },
      { from: userIdB, to: userIdA },
    ],
  });
  return !!fr;
}

export async function getFriendIds(userId) {
  const accepted = await FriendRequest.find({
    status: 'accepted',
    $or: [{ from: userId }, { to: userId }],
  });
  return accepted.map((fr) =>
    String(fr.from) === String(userId) ? fr.to : fr.from
  );
}
