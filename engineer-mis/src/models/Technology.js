import mongoose from 'mongoose';

const technologySchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  category: { type: String, trim: true },

  // Technology vendor (e.g. Cisco, Juniper). Null = no specific vendor.
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },

  // Parent technology for sub-technologies (e.g. "Umbrella" → parent: "Security").
  // Null = this is a top-level technology.
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Technology', default: null },
}, { timestamps: true });

// Name is unique within the same (vendor, parent) combination.
// NOTE: If upgrading from a version with a global `name_1` unique index,
// run: db.technologies.dropIndex("name_1") in your MongoDB shell first.
technologySchema.index({ name: 1, vendor: 1, parent: 1 }, { unique: true });
technologySchema.index({ vendor: 1, parent: 1 });
technologySchema.index({ parent: 1 });

export default mongoose.model('Technology', technologySchema);
