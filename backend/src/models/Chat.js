import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema(
  {
    isGroup: { type: Boolean, default: false },
    name: { type: String, default: '' },
    avatar: { type: String, default: '' },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
    pinnedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    mutedBy: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, until: Date }],
    archivedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    deletedFor: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, at: Date }],
  },
  { timestamps: true }
);

chatSchema.index({ participants: 1 });

export default mongoose.model('Chat', chatSchema);
