const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  course: {
    type: String,
    required: true
  },
  dueDate: {
    type: Date,
    required: true
  },
  points: {
    type: Number,
    required: true,
    min: 0
  },
  type: {
    type: String,
    required: true,
    enum: ['assignment', 'quiz', 'exam', 'project', 'lab'],
    default: 'assignment'
  },
  allowLateSubmissions: {
    type: Boolean,
    default: true
  },
  latePenaltyPerDay: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  maxLatePenalty: {
    type: Number,
    default: 100,
    min: 0,
    max: 100
  },
  submissionTypes: {
    allowFileUpload: {
      type: Boolean,
      default: true
    },
    allowTextSubmission: {
      type: Boolean,
      default: true
    },
    maxFiles: {
      type: Number,
      default: 5,
      min: 1,
      max: 20
    },
    maxFileSize: {
      type: Number,
      default: 10 * 1024 * 1024, // 10MB in bytes
      min: 1024 * 1024, // 1MB minimum
      max: 100 * 1024 * 1024 // 100MB maximum
    },
    allowedFileTypes: [{
      type: String,
      enum: ['pdf', 'doc', 'docx', 'txt', 'jpg', 'jpeg', 'png', 'gif', 'zip', 'rar']
    }]
  },
  rubric: [{
    criterion: {
      type: String,
      required: true
    },
    description: String,
    maxPoints: {
      type: Number,
      required: true,
      min: 0
    },
    levels: [{
      name: String,
      description: String,
      points: Number
    }]
  }],
  visibleToStudents: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
assignmentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Assignment', assignmentSchema);
