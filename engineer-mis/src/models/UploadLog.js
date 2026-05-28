import mongoose from 'mongoose';

const uploadLogSchema = new mongoose.Schema({
  fileName:   { type: String, required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  total:      { type: Number, default: 0 },
  inserted:   { type: Number, default: 0 },
  updated:    { type: Number, default: 0 },
  skipped:    { type: Number, default: 0 },
  errors:     [{ row: Number, message: String }],
  dryRun:     { type: Boolean, default: false },
  dataType:   { type: String, default: 'engineer' },
}, { timestamps: true, suppressReservedKeysWarning: true });

export default mongoose.model('UploadLog', uploadLogSchema);
