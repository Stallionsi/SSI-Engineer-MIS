import mongoose from 'mongoose';

// ── Embedded skill entry ──────────────────────────────────────────────────────
const skillSchema = new mongoose.Schema({
  category: { type: String, required: true, trim: true }, // ← Technology column
  vendor:   { type: String, required: true, trim: true }, // ← Vendor column
  product:  { type: String, trim: true, default: null  }, // ← Sub Technology (optional)
}, { _id: false });

// ── Engineer document ─────────────────────────────────────────────────────────
const engineerSchema = new mongoose.Schema({
  // Engineer type — 'IN' (Indian) or 'US'. Null/missing is treated as 'IN'.
  engineerType: { type: String, trim: true, default: 'IN', enum: ['IN', 'US'] },

  // Identity
  name: { type: String, required: true, trim: true },

  // Compensation & evaluation
  rate:          { type: Number, required: true, min: 0 },
  communication: { type: String, trim: true, default: null },
  attitude:      { type: String, trim: true, default: null },

  // Availability
  availability: {
    type:    String,
    trim:    true,
    default: 'Available',
    enum:    ['Available', 'On Project', 'In Notice Period', 'On Bench', 'On Leave',
              'Resigned', 'Notice Period', 'Other'],
  },

  // Experience
  experienceYears: { type: Number, required: true, min: 0 },

  // Skills — at least one entry is mandatory
  skills: {
    type: [skillSchema],
    validate: {
      validator: v => Array.isArray(v) && v.length > 0,
      message:   'At least one skill entry is required',
    },
  },

  // Contact
  contact: { type: String, trim: true, default: null },

  // OEM Experience (stored as 'Yes'/'No' string)
  oemExperienceYears: { type: String, trim: true, default: null }, // Indian (legacy field name)
  oemExperience:      { type: String, trim: true, default: null }, // US

  // Custom fields
  customFields: [{
    key:   { type: String, trim: true },
    value: { type: String, trim: true },
    _id:   false,
  }],

  // Profile
  linkedin: { type: String, trim: true, default: null },

  // ── US-specific fields ────────────────────────────────────────────────────
  email:      { type: String, trim: true, default: null },
  location:   { type: String, trim: true, default: null },
  timezone:   { type: String, trim: true, default: null },
  visaStatus: { type: String, trim: true, default: null },
  rateType:   { type: String, trim: true, default: null }, // C2C / W2 / 1099

  // Notes / metadata
  notes:       { type: String, trim: true, default: null },
  sourceSheet: { type: String, trim: true, default: null },

  // Ownership — set automatically on manual create; null for bulk-imported records
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },

  // Soft delete
  deleted:   { type: Boolean, default: false, index: true },
  deletedAt: { type: Date,    default: null },
}, { timestamps: true });

// ── Indexes for fast filtering ────────────────────────────────────────────────
engineerSchema.index({ 'skills.category': 1 });
engineerSchema.index({ 'skills.vendor':   1 });
engineerSchema.index({ 'skills.product':  1 });
engineerSchema.index({ availability:      1 });
engineerSchema.index({ experienceYears:   1 });
engineerSchema.index({ rate:              1 });

// Full-text index for global search bar
engineerSchema.index({
  name:               'text',
  'skills.vendor':    'text',
  'skills.product':   'text',
  'skills.category':  'text',
  notes:              'text',
}, { name: 'engineer_text_search' });

export default mongoose.model('Engineer', engineerSchema);
