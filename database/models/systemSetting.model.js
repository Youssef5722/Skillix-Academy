import { Schema, model } from 'mongoose';

const SystemSettingSchema = new Schema({
  key: { type: String, required: true, unique: true, index: true },
  value: Schema.Types.Mixed,
  description: String,
  category: { type: String, enum: ['general','payment','email','security','other'], default: 'general' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true
});
const SystemSettingModel =model('SystemSetting', SystemSettingSchema);
export default SystemSettingModel