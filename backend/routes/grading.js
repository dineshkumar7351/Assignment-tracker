const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Submission = require('../models/Submission');
const Assignment = require('../models/Assignment');
const auth = require('../middleware/auth');

// @route   POST /api/grading/:submissionId
// @desc    Grade a student submission
// @access  Private (Teachers only)
router.post('/:submissionId',
  auth,
  [
    body('points').isFloat({ min: 0 }).withMessage('Points must be a positive number'),
    body('comments').optional().isLength({ max: 2000 }).withMessage('Comments too long'),
    body('rubricScores').optional().isArray().withMessage('Rubric scores must be an array'),
    body('rubricScores.*.points').optional().isFloat({ min: 0 }).withMessage('Rubric points must be positive')
  ],
  async (req, res) => {
    try {
      if (req.user.role !== 'teacher') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Teachers only.'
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

      const { submissionId } = req.params;
      const { points, comments, rubricScores, annotations } = req.body;

      // Find the submission and verify teacher owns the assignment
      const submission = await Submission.findById(submissionId)
        .populate({
          path: 'assignment',
          populate: { path: 'createdBy', select: '_id' }
        })
        .populate('student', 'email');

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: 'Submission not found'
        });
      }

      // Verify teacher owns this assignment
      if (submission.assignment.createdBy._id.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only grade submissions for your assignments.'
        });
      }

      // Verify submission is in submitted status
      if (submission.status !== 'submitted') {
        return res.status(400).json({
          success: false,
          message: 'Can only grade submitted assignments'
        });
      }

      // Validate points don't exceed assignment maximum
      const maxPoints = submission.assignment.points;
      if (points > maxPoints) {
        return res.status(400).json({
          success: false,
          message: `Points cannot exceed assignment maximum of ${maxPoints}`
        });
      }

      // Calculate percentage
      const percentage = Math.round((points / maxPoints) * 100);

      // Determine letter grade
      const letterGrade = calculateLetterGrade(percentage);

      // Apply late penalty if applicable
      let finalPoints = points;
      if (submission.isLate && submission.latePenalty > 0) {
        const penaltyPoints = (points * submission.latePenalty) / 100;
        finalPoints = Math.max(0, points - penaltyPoints);
      }

      const finalPercentage = Math.round((finalPoints / maxPoints) * 100);
      const finalLetterGrade = calculateLetterGrade(finalPercentage);

      // Update submission with grade
      submission.grade = {
        points: finalPoints,
        percentage: finalPercentage,
        letterGrade: finalLetterGrade,
        originalPoints: points,
        originalPercentage: percentage,
        gradedAt: new Date(),
        gradedBy: req.user.id
      };

      submission.feedback = {
        comments: comments || '',
        rubricScores: rubricScores || [],
        annotations: annotations || []
      };

      submission.status = 'graded';
      await submission.save();

      await submission.populate([
        { path: 'assignment', select: 'title course points' },
        { path: 'student', select: 'email' },
        { path: 'grade.gradedBy', select: 'email' }
      ]);

      res.json({
        success: true,
        message: 'Submission graded successfully',
        submission
      });

    } catch (error) {
      console.error('Grade submission error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while grading submission',
        error: error.message
      });
    }
  }
);

// @route   PUT /api/grading/:submissionId
// @desc    Update a grade
// @access  Private (Teachers only)
router.put('/:submissionId',
  auth,
  [
    body('points').isFloat({ min: 0 }).withMessage('Points must be a positive number'),
    body('comments').optional().isLength({ max: 2000 }).withMessage('Comments too long')
  ],
  async (req, res) => {
    try {
      if (req.user.role !== 'teacher') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Teachers only.'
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

      const { submissionId } = req.params;
      const { points, comments, rubricScores, annotations } = req.body;

      const submission = await Submission.findById(submissionId)
        .populate({
          path: 'assignment',
          populate: { path: 'createdBy', select: '_id' }
        });

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: 'Submission not found'
        });
      }

      if (submission.assignment.createdBy._id.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      if (submission.status !== 'graded') {
        return res.status(400).json({
          success: false,
          message: 'Submission is not graded yet'
        });
      }

      // Update grade
      const maxPoints = submission.assignment.points;
      const percentage = Math.round((points / maxPoints) * 100);
      const letterGrade = calculateLetterGrade(percentage);

      let finalPoints = points;
      if (submission.isLate && submission.latePenalty > 0) {
        const penaltyPoints = (points * submission.latePenalty) / 100;
        finalPoints = Math.max(0, points - penaltyPoints);
      }

      const finalPercentage = Math.round((finalPoints / maxPoints) * 100);
      const finalLetterGrade = calculateLetterGrade(finalPercentage);

      submission.grade.points = finalPoints;
      submission.grade.percentage = finalPercentage;
      submission.grade.letterGrade = finalLetterGrade;
      submission.grade.originalPoints = points;
      submission.grade.originalPercentage = percentage;
      submission.grade.gradedAt = new Date();

      if (comments !== undefined) {
        submission.feedback.comments = comments;
      }
      if (rubricScores) {
        submission.feedback.rubricScores = rubricScores;
      }
      if (annotations) {
        submission.feedback.annotations = annotations;
      }

      await submission.save();

      res.json({
        success: true,
        message: 'Grade updated successfully',
        submission
      });

    } catch (error) {
      console.error('Update grade error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while updating grade'
      });
    }
  }
);

// @route   GET /api/grading/assignment/:assignmentId/stats
// @desc    Get grading statistics for an assignment
// @access  Private (Teachers only)
router.get('/assignment/:assignmentId/stats', auth, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Teachers only.'
      });
    }

    const { assignmentId } = req.params;

    // Verify teacher owns this assignment
    const assignment = await Assignment.findOne({
      _id: assignmentId,
      createdBy: req.user.id
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found'
      });
    }

    const submissions = await Submission.find({
      assignment: assignmentId,
      status: 'graded'
    });

    if (submissions.length === 0) {
      return res.json({
        success: true,
        stats: {
          totalGraded: 0,
          averageScore: 0,
          averagePercentage: 0,
          highestScore: 0,
          lowestScore: 0,
          gradeDistribution: {},
          submissionTrends: []
        }
      });
    }

    // Calculate statistics
    const scores = submissions.map(s => s.grade.points);
    const percentages = submissions.map(s => s.grade.percentage);
    
    const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    const averagePercentage = percentages.reduce((a, b) => a + b, 0) / percentages.length;
    const highestScore = Math.max(...scores);
    const lowestScore = Math.min(...scores);

    // Grade distribution
    const gradeDistribution = {};
    submissions.forEach(submission => {
      const grade = submission.grade.letterGrade;
      gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
    });

    // Submission trends (by day)
    const submissionTrends = {};
    submissions.forEach(submission => {
      const date = submission.grade.gradedAt.toISOString().split('T')[0];
      submissionTrends[date] = (submissionTrends[date] || 0) + 1;
    });

    res.json({
      success: true,
      stats: {
        totalGraded: submissions.length,
        averageScore: Math.round(averageScore * 100) / 100,
        averagePercentage: Math.round(averagePercentage * 100) / 100,
        highestScore,
        lowestScore,
        gradeDistribution,
        submissionTrends: Object.entries(submissionTrends).map(([date, count]) => ({
          date,
          count
        }))
      }
    });

  } catch (error) {
    console.error('Get grading stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching statistics'
    });
  }
});

// @route   POST /api/grading/bulk-grade
// @desc    Grade multiple submissions at once
// @access  Private (Teachers only)
router.post('/bulk-grade',
  auth,
  [
    body('grades').isArray().withMessage('Grades must be an array'),
    body('grades.*.submissionId').notEmpty().withMessage('Submission ID required'),
    body('grades.*.points').isFloat({ min: 0 }).withMessage('Points must be positive')
  ],
  async (req, res) => {
    try {
      if (req.user.role !== 'teacher') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Teachers only.'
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

      const { grades } = req.body;
      const results = [];
      const errors_list = [];

      for (const gradeData of grades) {
        try {
          const { submissionId, points, comments } = gradeData;
          
          const submission = await Submission.findById(submissionId)
            .populate({
              path: 'assignment',
              populate: { path: 'createdBy', select: '_id' }
            });

          if (!submission) {
            errors_list.push({ submissionId, error: 'Submission not found' });
            continue;
          }

          if (submission.assignment.createdBy._id.toString() !== req.user.id) {
            errors_list.push({ submissionId, error: 'Access denied' });
            continue;
          }

          if (submission.status !== 'submitted') {
            errors_list.push({ submissionId, error: 'Submission not in submitted status' });
            continue;
          }

          // Grade the submission
          const maxPoints = submission.assignment.points;
          const percentage = Math.round((points / maxPoints) * 100);
          const letterGrade = calculateLetterGrade(percentage);

          let finalPoints = points;
          if (submission.isLate && submission.latePenalty > 0) {
            const penaltyPoints = (points * submission.latePenalty) / 100;
            finalPoints = Math.max(0, points - penaltyPoints);
          }

          const finalPercentage = Math.round((finalPoints / maxPoints) * 100);
          const finalLetterGrade = calculateLetterGrade(finalPercentage);

          submission.grade = {
            points: finalPoints,
            percentage: finalPercentage,
            letterGrade: finalLetterGrade,
            originalPoints: points,
            originalPercentage: percentage,
            gradedAt: new Date(),
            gradedBy: req.user.id
          };

          submission.feedback = {
            comments: comments || '',
            rubricScores: [],
            annotations: []
          };

          submission.status = 'graded';
          await submission.save();

          results.push({ submissionId, success: true });

        } catch (error) {
          errors_list.push({ submissionId: gradeData.submissionId, error: error.message });
        }
      }

      res.json({
        success: true,
        message: `Graded ${results.length} submissions`,
        results,
        errors: errors_list
      });

    } catch (error) {
      console.error('Bulk grade error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error during bulk grading'
      });
    }
  }
);

// Helper function to calculate letter grade
function calculateLetterGrade(percentage) {
  if (percentage >= 97) return 'A+';
  if (percentage >= 93) return 'A';
  if (percentage >= 90) return 'A-';
  if (percentage >= 87) return 'B+';
  if (percentage >= 83) return 'B';
  if (percentage >= 80) return 'B-';
  if (percentage >= 77) return 'C+';
  if (percentage >= 73) return 'C';
  if (percentage >= 70) return 'C-';
  if (percentage >= 67) return 'D+';
  if (percentage >= 63) return 'D';
  if (percentage >= 60) return 'D-';
  return 'F';
}

module.exports = router;
