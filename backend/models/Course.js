const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    maxlength: 20
  },
  description: {
    type: String,
    required: true,
    maxlength: 500
  },
  instructor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  students: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  semester: {
    type: String,
    required: true,
    default: 'Fall 2025'
  },
  credits: {
    type: Number,
    required: true,
    min: 1,
    max: 6,
    default: 3
  },
  maxStudents: {
    type: Number,
    default: 50
  },
  isActive: {
    type: Boolean,
    default: true
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for efficient queries
courseSchema.index({ instructor: 1, isActive: 1 });
courseSchema.index({ students: 1 });

// Virtual for enrolled student count
courseSchema.virtual('enrolledCount').get(function() {
  return this.students.length;
});

// Method to check if course has space
courseSchema.methods.hasSpace = function() {
  return this.students.length < this.maxStudents;
};

// Method to check if student is enrolled
courseSchema.methods.isStudentEnrolled = function(studentId) {
  return this.students.some(student => student.toString() === studentId.toString());
};

module.exports = mongoose.model('Course', courseSchema);