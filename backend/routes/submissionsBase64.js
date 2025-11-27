const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Submission = require('../models/Submission');
const Assignment = require('../models/Assignment');
const auth = require('../middleware/auth');
const { handleBase64Upload, getBase64FileInfo } = require('../middleware/base64Upload');

// @route   POST /api/submissions/:assignmentId/base64
// @desc    Create or update a submission with base64 files
// @access  Private (Students only)
router.post('/:assignmentId/base64', 
  auth,
  handleBase64Upload,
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
        return res.status(404).json({
          success: false,
          message: 'Assignment not found'
        });
      }

      if (!assignment.visibleToStudents) {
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

        // Update files if new ones are provided
        if (req.processedFiles && req.processedFiles.length > 0) {
          submission.files = req.processedFiles.map(file => ({
            ...getBase64FileInfo(file),
            storageType: 'base64'
          }));
        }

        // Update text submission
        if (textSubmission !== undefined) {
          submission.textSubmission = textSubmission;
        }

        submission.lastModified = new Date();
        
      } else {
        // Create new submission
        const newSubmissionData = {
          assignment: assignmentId,
          student: req.user.id,
          textSubmission: textSubmission || '',
          files: req.processedFiles ? req.processedFiles.map(file => ({
            ...getBase64FileInfo(file),
            storageType: 'base64'
          })) : [],
          status: 'draft',
          version: 1,
          createdAt: new Date(),
          lastModified: new Date()
        };

        submission = new Submission(newSubmissionData);
      }

      await submission.save();

      // Populate assignment and student info for response
      await submission.populate(['assignment', 'student'], 'title course name email');

      res.status(submission.isNew ? 201 : 200).json({
        success: true,
        message: submission.isNew ? 'Submission created successfully' : 'Submission updated successfully',
        submission: {
          ...submission.toObject(),
          // Don't send base64 data in response to keep it lightweight
          files: submission.files.map(file => ({
            id: file.id,
            originalName: file.originalName,
            mimetype: file.mimetype,
            size: file.size,
            uploadedAt: file.uploadedAt,
            storageType: file.storageType
          }))
        }
      });

    } catch (error) {
      console.error('Submission error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while saving submission',
        error: error.message
      });
    }
  }
);

// @route   GET /api/submissions/:assignmentId/files/:fileId
// @desc    Download a base64 stored file
// @access  Private
router.get('/:assignmentId/files/:fileId', auth, async (req, res) => {
  try {
    const { assignmentId, fileId } = req.params;

    // Find the submission
    const submission = await Submission.findOne({
      assignment: assignmentId,
      $or: [
        { student: req.user.id }, // Student can access their own files
        { 'assignment.createdBy': req.user.id } // Teacher can access files for their assignments
      ]
    }).populate('assignment');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found'
      });
    }

    // Find the specific file
    const file = submission.files.find(f => f.id === fileId);
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if it's a base64 stored file
    if (file.storageType !== 'base64' || !file.data) {
      return res.status(400).json({
        success: false,
        message: 'File is not stored in base64 format'
      });
    }

    // Convert base64 to buffer
    const buffer = Buffer.from(file.data, 'base64');

    // Set appropriate headers
    res.set({
      'Content-Type': file.mimetype,
      'Content-Length': buffer.length,
      'Content-Disposition': `attachment; filename="${file.originalName}"`
    });

    // Send the file
    res.send(buffer);

  } catch (error) {
    console.error('File download error:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading file',
      error: error.message
    });
  }
});

module.exports = router;