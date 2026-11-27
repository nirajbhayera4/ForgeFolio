import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
  role: { type: String, enum: ['student', 'teacher'], required: true },
  studentId: { type: String, trim: true, sparse: true },
  department: { type: String, trim: true },
  courses: { type: [String], default: [] }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
