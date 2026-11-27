import mongoose from 'mongoose';

const replySchema = new mongoose.Schema({
  body: { type: String, required: true, maxlength: 2000 },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

const reviewCommentSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  versionNumber: { type: Number, required: true },
  filePath: { type: String, required: true },
  startLine: { type: Number, required: true, min: 1 },
  endLine: { type: Number, required: true, min: 1 },
  body: { type: String, required: true, maxlength: 4000 },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  resolved: { type: Boolean, default: false },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  replies: { type: [replySchema], default: [] }
}, { timestamps: true });

reviewCommentSchema.index({ project: 1, versionNumber: 1, filePath: 1, startLine: 1 });
export default mongoose.model('ReviewComment', reviewCommentSchema);
