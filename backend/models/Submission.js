const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  assignment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assignment',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'graded', 'returned'],
    default: 'draft'
  },
  submittedAt: {
    type: Date,
    default: null
  },
  isLate: {
    type: Boolean,
    default: false
  },
  latePenalty: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  files: [{
    // Traditional file storage (keep for backward compatibility)
    filename: String,
    originalName: {
      type: String,
      required: true
    },
    mimetype: {
      type: String,
      required: true
    },
    size: {
      type: Number,
      required: true
    },
    path: String, // For traditional file uploads
    
    // Base64 file storage
    id: String, // Unique file identifier
    data: String, // Base64 encoded file data
    
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    
    // Storage type indicator
    storageType: {
      type: String,
      enum: ['filesystem', 'base64'],
      default: 'filesystem'
    }
  }],
  textSubmission: {
    type: String,
    default: ''
  },
  grade: {
    points: {
      type: Number,
      min: 0
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100
    },
    letterGrade: {
      type: String,
      enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F']
    },
    gradedAt: Date,
    gradedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  feedback: {
    comments: {
      type: String,
      default: ''
    },
    rubricScores: [{
      criterion: String,
      points: Number,
      maxPoints: Number,
      feedback: String
    }],
    annotations: [{
      fileId: String,
      page: Number,
      x: Number,
      y: Number,
      comment: String,
      createdAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  version: {
    type: Number,
    default: 1
  },
  previousVersions: [{
    versionNumber: Number,
    files: [mongoose.Schema.Types.Mixed],
    textSubmission: String,
    submittedAt: Date
  }]
}, {
  timestamps: true
});

// Indexes for performance
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });
submissionSchema.index({ student: 1, status: 1 });
submissionSchema.index({ assignment: 1, status: 1 });

// Calculate if submission is late
submissionSchema.pre('save', async function(next) {
  if (this.isModified('submittedAt') && this.submittedAt) {
    const assignment = await mongoose.model('Assignment').findById(this.assignment);
    if (assignment && this.submittedAt > assignment.dueDate) {
      this.isLate = true;
      // Calculate penalty based on assignment settings
      if (assignment.latePenaltyPerDay > 0) {
        const daysLate = Math.ceil((this.submittedAt - assignment.dueDate) / (1000 * 60 * 60 * 24));
        this.latePenalty = Math.min(daysLate * assignment.latePenaltyPerDay, assignment.maxLatePenalty || 100);
      }
    }
  }
  next();
});

module.exports = mongoose.model('Submission', submissionSchema);
;