import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({ path: { type: String, required: true }, size: { type: Number, default: 0 } }, { _id: false });
const gradeSchema = new mongoose.Schema({
  score: { type: Number, min: 0, max: 100 }, feedback: { type: String, default: '' }, rubric: { type: mongoose.Schema.Types.Mixed, default: {} },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, gradedAt: Date
}, { _id: false });
const versionSchema = new mongoose.Schema({
  number: { type: Number, required: true }, storagePath: { type: String, required: true }, files: { type: [fileSchema], default: [] },
  repositoryUrl: { type: String, default: '' }, notes: { type: String, default: '', maxlength: 2000 },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, submittedAt: { type: Date, default: Date.now },
  grade: { type: mongoose.Schema.Types.Mixed, default: null }
}, { _id: false });
const reportSourceSchema = new mongoose.Schema({ path: String, startLine: Number, endLine: Number }, { _id: false });
const reportNodeSchema = new mongoose.Schema({ id: String, label: String, kind: String, path: String, layer: Number }, { _id: false });
const reportEdgeSchema = new mongoose.Schema({ from: String, to: String, label: String }, { _id: false });
const reportSchema = new mongoose.Schema({
  summary: String,
  components: [{ name: String, path: String, role: String }],
  flow: [String],
  reviewFocus: [String],
  architecture: { nodes: [reportNodeSchema], edges: [reportEdgeSchema] },
  sources: [reportSourceSchema],
  generatedAt: Date,
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { _id: false });

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 3000 },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  repositoryUrl: { type: String, default: '' },
  storagePath: { type: String, required: true },
  files: { type: [fileSchema], default: [] },
  status: { type: String, enum: ['submitted', 'in-review', 'graded'], default: 'submitted' },
  report: { type: reportSchema, default: null },
  grade: { type: gradeSchema, default: null },
  course: { type: String, required: true, trim: true, index: true },
  versions: { type: [versionSchema], default: [] },
  dueDate: { type: Date, default: null }
}, { timestamps: true });

export default mongoose.model('Project', projectSchema);
