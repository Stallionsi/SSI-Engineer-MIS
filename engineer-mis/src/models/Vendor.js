import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema({
  name:     { type: String, required: true, unique: true, trim: true },
  location: { type: String, trim: true },
  contact:  { type: String, trim: true },
}, { timestamps: true });

export default mongoose.model('Vendor', vendorSchema);
