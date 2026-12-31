import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
const schema = new mongoose.Schema({
 name: { type: String, required: [true, 'Name is required.'], trim: true, minlength: [2, 'Name must contain at least 2 characters.'], maxlength: [80, 'Name cannot exceed 80 characters.'] },
 email: { type: String, required: [true, 'Email is required.'], unique: true, lowercase: true, trim: true, maxlength: [254, 'Email cannot exceed 254 characters.'], validate: { validator: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), message: 'Enter a valid email address.' } },
 password: { type: String, required: [true, 'Password is required.'], minlength: [8, 'Password must contain at least 8 characters.'], select: false },
}, { timestamps: { createdAt: true, updatedAt: false }, versionKey: false })
schema.pre('save', async function hashPassword() { if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12) })
schema.methods.comparePassword = function comparePassword(candidate) { return bcrypt.compare(candidate, this.password) }
export const User = mongoose.model('User', schema)
