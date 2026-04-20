import { Schema, model } from 'mongoose';

const UserSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
  password: { type: String, required: true }, // hashed
  role: { type: String, enum: ['admin', 'student'], default: 'student', index: true },
  profilePicture: { type: String },
  phone: { type: String },
  dateOfBirth: { type: Date },
  isActive: { type: Boolean, default: true, index: true },
  emailVerified: { type: Boolean, default: false },
  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },
  lastLogin: { type: Date },
  refreshToken: { type: String, default: null },

}, {
  timestamps: true // createdAt, updatedAt
});

// compound index example (frequent lookups)
UserSchema.index({ email: 1, isActive: 1 });
const UserModel = model('User', UserSchema);
export default UserModel