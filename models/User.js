const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'Name is required'],
    trim: true
  },
  email: { 
    type: String, 
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email address']
  },
  password: { 
    type: String, 
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters']
  },
  role: { 
    type: String, 
    enum: ['user', 'admin'], 
    default: 'user' 
  },
  profilePicture: {
    type: String,
    default: 'default-avatar.png'
  },
  department: {
    type: String,
    trim: true
  },
  position: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  lastLogin: {
    type: Date
  },
  preferences: {
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true }
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light'
    }
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Virtual for user's full task count
userSchema.virtual('taskCount', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'assignedTo',
  count: true
});

// Virtual for tasks due soon (within 24 hours)
userSchema.virtual('tasksDueSoon', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'assignedTo',
  match: {
    dueDate: {
      $gte: new Date(),
      $lte: new Date(Date.now() + 24 * 60 * 60 * 1000)
    }
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(password) {
  return bcrypt.compare(password, this.password);
};

// Method to check if user is active
userSchema.methods.isActive = function() {
  return this.status === 'active';
};

// Method to update last login
userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  await this.save();
};

// Instance method to get user's tasks
userSchema.methods.getTasks = async function(filter = {}) {
  return await mongoose.model('Task').find({
    assignedTo: this._id,
    ...filter
  }).sort({ dueDate: 1 });
};

// Static method to find active users
userSchema.statics.findActive = function() {
  return this.find({ status: 'active' });
};

module.exports = mongoose.model('User', userSchema);