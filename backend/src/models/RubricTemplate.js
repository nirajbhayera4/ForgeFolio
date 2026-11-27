import mongoose from 'mongoose';

const rubricTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  course: { type: String, required: true, trim: true, index: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  criteria: [{
    name: { type: String, required: true, trim: true, maxlength: 100 },
    maxScore: { type: Number, required: true, min: 1, max: 100 }
  }]
}, { timestamps: true });

rubricTemplateSchema.index({ course: 1, name: 1 }, { unique: true });
export default mongoose.model('RubricTemplate', rubricTemplateSchema);
