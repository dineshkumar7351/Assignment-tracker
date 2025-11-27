const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Submission = require('../models/Submission');
const Assignment = require('../models/Assignment');
const auth = require('../middleware/auth');
const { upload, handleMulterError, deleteFiles, getFileInfo } = require('../middleware/upload');

// @route   POST /api/submissions/:assignmentId
// @desc    Create or update a submission (draft)
// @access  Private (Students only)
router.post('/:assignmentId', 
  auth,
  upload.array('files', 5),
  handleMulterError,
  [
    body('textSubmission').optional().isLength({ max: 10000 }).withMessage('Text submission too long')
  ],
  async (req, res) => {
    try {
      // Check if user is a student
      if (req.user.role !== 'student') {
        return res.status(403).json({ 
          success: false,
          message: 'Access denied. Students only.' 
        });
      }

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        // Clean up uploaded files if validation fails
        if (req.files) {
          deleteFiles(req.files.map(file => file.path));
        }
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: errors.array()
        });
      }

      const { assignmentId } = req.params;
      const { textSubmission } = req.body;

      // Check if assignment exists and is visible
      const assignment = await Assignment.findById(assignmentId);
      if (!assignment) {
        if (req.files) deleteFiles(req.files.map(file => file.path));
        return res.status(404).json({
          success: false,
          message: 'Assignment not found'
        });
      }

      if (!assignment.visibleToStudents) {
        if (req.files) deleteFiles(req.files.map(file => file.path));
        return res.status(403).json({
          success: false,
          message: 'Assignment is not visible to students'
        });
      }

      // Find existing submission or create new one
      let submission = await Submission.findOne({
        assignment: assignmentId,
        student: req.user.id
      });

      if (submission) {
        // Check if assignment is already submitted and graded
        if (submission.status === 'graded') {
          if (req.files) deleteFiles(req.files.map(file => file.path));
          return res.status(400).json({
            success: false,
            message: 'Cannot modify a graded submission'
          });
        }

        // Store previous version if this is an update to a submitted assignment
        if (submission.status === 'submitted') {
          submission.previousVersions.push({
            versionNumber: submission.version,
            files: submission.files,
            textSubmission: submission.textSubmission,
            submittedAt: submission.submittedAt
          });
          submission.version += 1;
        }

        // Delete old files if new files are uploaded
        if (req.files && req.files.length > 0) {
          deleteFiles(submission.files.map(file => file.path));
          submission.files = req.files.map(getFileInfo);
        }

        // Update text submission
        if (textSubmission !== undefined) {
          submission.textSubmission = textSubmission;
        }

        submission.status = 'draft';
        submission.submittedAt = null;
        submission.isLate = false;
        submission.latePenalty = 0;
      } else {
        // Create new submission
        submission = new Submission({
          assignment: assignmentId,
          student: req.user.id,
          files: req.files ? req.files.map(getFileInfo) : [],
          textSubmission: textSubmission || '',
          status: 'draft'
        });
      }

      await submission.save();
      await submission.populate(['assignment', 'student'], 'title course email');

      res.status(201).json({
        success: true,
        message: 'Submission saved as draft',
        submission
      });

    } catch (error) {
      // Clean up uploaded files on error
      if (req.files) {
        deleteFiles(req.files.map(file => file.path));
      }
      console.error('Create submission error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while saving submission',
        error: error.message
      });
    }
  }
);

// @route   POST /api/submissions/:assignmentId/submit
// @desc    Submit a draft submission
// @access  Private (Students only)
router.post('/:assignmentId/submit', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Students only.' 
      });
    }

    const { assignmentId } = req.params;
    
    // Find the submission
    const submission = await Submission.findOne({
      assignment: assignmentId,
      student: req.user.id
    }).populate('assignment');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found. Please create a draft first.'
      });
    }

    if (submission.status === 'submitted') {
      return res.status(400).json({
        success: false,
        message: 'Submission is already submitted'
      });
    }

    if (submission.status === 'graded') {
      return res.status(400).json({
        success: false,
        message: 'Cannot submit a graded assignment'
      });
    }

    // Check if assignment allows late submissions
    const now = new Date();
    const isLate = now > submission.assignment.dueDate;
    
    if (isLate && !submission.assignment.allowLateSubmissions) {
      return res.status(400).json({
        success: false,
        message: 'Late submissions are not allowed for this assignment'
      });
    }

    // Validate submission has content
    if (submission.files.length === 0 && !submission.textSubmission.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Submission must contain either files or text content'
      });
    }

    // Update submission status
    submission.status = 'submitted';
    submission.submittedAt = now;
    
    await submission.save(); // This will trigger the pre-save hook to calculate late penalty

    await submission.populate(['assignment', 'student'], 'title course email');

    res.json({
      success: true,
      message: isLate ? 'Submission submitted late' : 'Submission submitted successfully',
      submission
    });

  } catch (error) {
    console.error('Submit submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting',
      error: error.message
    });
  }
});

// @route   GET /api/submissions/student
// @desc    Get all submissions for the current student
// @access  Private (Students only)
router.get('/student', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Students only.' 
      });
    }

    const { status, course } = req.query;
    const filter = { student: req.user.id };
    
    if (status) filter.status = status;
    
    const submissions = await Submission.find(filter)
      .populate({
        path: 'assignment',
        select: 'title course dueDate points type',
        match: course ? { course } : {}
      })
      .sort({ 'assignment.dueDate': -1 });

    // Filter out submissions where assignment didn't match the course filter
    const filteredSubmissions = submissions.filter(sub => sub.assignment !== null);

    res.json({
      success: true,
      submissions: filteredSubmissions
    });

  } catch (error) {
    console.error('Get student submissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching submissions'
    });
  }
});

// @route   GET /api/submissions/:assignmentId
// @desc    Get submission for specific assignment (student view)
// @access  Private (Students only)
router.get('/:assignmentId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Students only.' 
      });
    }

    const submission = await Submission.findOne({
      assignment: req.params.assignmentId,
      student: req.user.id
    }).populate('assignment', 'title course dueDate points allowLateSubmissions');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    res.json({
      success: true,
      submission
    });

  } catch (error) {
    console.error('Get submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching submission'
    });
  }
});

// @route   GET /api/submissions/assignment/:assignmentId/all
// @desc    Get all submissions for an assignment (teacher view)
// @access  Private (Teachers only)
router.get('/assignment/:assignmentId/all', auth, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Teachers only.' 
      });
    }

    // Verify teacher owns this assignment
    const assignment = await Assignment.findOne({
      _id: req.params.assignmentId,
      createdBy: req.user.id
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found or access denied'
      });
    }

    const submissions = await Submission.find({
      assignment: req.params.assignmentId
    })
    .populate('student', 'email')
    .populate('assignment', 'title course points')
    .sort({ submittedAt: -1 });

    // Add statistics
    const stats = {
      total: submissions.length,
      submitted: submissions.filter(s => s.status === 'submitted' || s.status === 'graded').length,
      graded: submissions.filter(s => s.status === 'graded').length,
      late: submissions.filter(s => s.isLate).length
    };

    res.json({
      success: true,
      submissions,
      stats
    });

  } catch (error) {
    console.error('Get assignment submissions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching submissions'
    });
  }
});

// @route   DELETE /api/submissions/:assignmentId
// @desc    Delete a draft submission
// @access  Private (Students only)
router.delete('/:assignmentId', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. Students only.' 
      });
    }

    const submission = await Submission.findOne({
      assignment: req.params.assignmentId,
      student: req.user.id
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    if (submission.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete a submitted or graded assignment'
      });
    }

    // Delete associated files
    deleteFiles(submission.files.map(file => file.path));

    await Submission.findByIdAndDelete(submission._id);

    res.json({
      success: true,
      message: 'Submission deleted successfully'
    });

  } catch (error) {
    console.error('Delete submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting submission'
    });
  }
});

// @route   GET /api/submissions/file/:submissionId/:fileIndex
// @desc    Download/view a file from a submission
// @access  Private (Teachers and submission owner)
router.get('/file/:submissionId/:fileIndex', auth, async (req, res) => {
  try {
    const { submissionId, fileIndex } = req.params;
    
    // Find the submission
    const submission = await Submission.findById(submissionId)
      .populate('assignment', 'createdBy')
      .populate('student', 'email');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    // Check authorization - either the student who submitted or the teacher who created the assignment
    const isTeacher = req.user.role === 'teacher' && submission.assignment.createdBy.toString() === req.user.id;
    const isStudent = req.user.role === 'student' && submission.student._id.toString() === req.user.id;
    
    if (!isTeacher && !isStudent) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get the file
    const index = parseInt(fileIndex);
    if (index < 0 || index >= submission.files.length) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    const file = submission.files[index];

    // Handle base64 storage
    if (file.storageType === 'base64' && file.data) {
      return res.json({
        success: true,
        storageType: 'base64',
        data: file.data,
        filename: file.originalName,
        mimetype: file.mimetype,
        size: file.size
      });
    }

    // Handle filesystem storage (fallback)
    if (file.path) {
      const fs = require('fs');
      
      // Check if file exists
      if (!fs.existsSync(file.path)) {
        return res.status(404).json({
          success: false,
          message: 'File not found on server'
        });
      }

      // Set appropriate headers
      res.setHeader('Content-Type', file.mimetype);
      res.setHeader('Content-Disposition', `inline; filename="${file.originalName}"`);
      
      // Stream the file
      const fileStream = fs.createReadStream(file.path);
      fileStream.pipe(res);
      return;
    }

    // No file data available
    return res.status(404).json({
      success: false,
      message: 'File data not found'
    });

  } catch (error) {
    console.error('File serve error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while serving file'
    });
  }
});

module.exports = router;
