const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');
const auth = require('../middleware/auth');

// @route   POST /api/assignments
// @desc    Create a new assignment
// @access  Private (Teachers only)
router.post('/', auth, async (req, res) => {
  try {
    // Check if user is a teacher
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Access denied. Teachers only.' });
    }

    const {
      title,
      description,
      course,
      dueDate,
      points,
      type,
      allowLateSubmissions,
      visibleToStudents
    } = req.body;

    // Validate required fields
    if (!title || !description || !course || !dueDate || !points) {
      return res.status(400).json({ 
        message: 'Please provide all required fields: title, description, course, dueDate, points' 
      });
    }

    // Validate points is a positive number
    if (points <= 0) {
      return res.status(400).json({ 
        message: 'Points must be a positive number' 
      });
    }

    // Validate due date is in the future
    const dueDateObj = new Date(dueDate);
    if (dueDateObj <= new Date()) {
      return res.status(400).json({ 
        message: 'Due date must be in the future' 
      });
    }

    // Create new assignment
    const assignment = new Assignment({
      title: title.trim(),
      description: description.trim(),
      course,
      dueDate: dueDateObj,
      points: Number(points),
      type: type || 'assignment',
      allowLateSubmissions: allowLateSubmissions !== undefined ? allowLateSubmissions : true,
      visibleToStudents: visibleToStudents !== undefined ? visibleToStudents : true,
      createdBy: req.user.id
    });

    const savedAssignment = await assignment.save();
    
    // Populate the createdBy field for response
    await savedAssignment.populate('createdBy', 'email role');

    res.status(201).json({
      success: true,
      message: 'Assignment created successfully',
      assignment: savedAssignment
    });

  } catch (error) {
    console.error('Create assignment error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while creating assignment',
      error: error.message 
    });
  }
});

// @route   GET /api/assignments
// @desc    Get all assignments for a teacher or student
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let assignments;

    if (req.user.role === 'teacher') {
      // Teachers see all assignments they created
      assignments = await Assignment.find({ createdBy: req.user.id })
        .populate('createdBy', 'email role')
        .sort({ createdAt: -1 });
    } else if (req.user.role === 'student') {
      // Students see only visible assignments
      assignments = await Assignment.find({ visibleToStudents: true })
        .populate('createdBy', 'email role')
        .sort({ dueDate: 1 });
    } else {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      success: true,
      count: assignments.length,
      assignments
    });

  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching assignments',
      error: error.message 
    });
  }
});

// @route   GET /api/assignments/:id
// @desc    Get a specific assignment by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('createdBy', 'email role');

    if (!assignment) {
      return res.status(404).json({ 
        success: false,
        message: 'Assignment not found' 
      });
    }

    // Check permissions
    if (req.user.role === 'teacher' && assignment.createdBy._id.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. You can only view your own assignments.' 
      });
    }

    if (req.user.role === 'student' && !assignment.visibleToStudents) {
      return res.status(403).json({ 
        success: false,
        message: 'This assignment is not visible to students.' 
      });
    }

    res.json({
      success: true,
      assignment
    });

  } catch (error) {
    console.error('Get assignment error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid assignment ID' 
      });
    }
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching assignment',
      error: error.message 
    });
  }
});

// @route   PUT /api/assignments/:id
// @desc    Update an assignment
// @access  Private (Teachers only, own assignments)
router.put('/:id', auth, async (req, res) => {
  try {
    // Check if user is a teacher
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Access denied. Teachers only.' });
    }

    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ 
        success: false,
        message: 'Assignment not found' 
      });
    }

    // Check if teacher owns this assignment
    if (assignment.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. You can only update your own assignments.' 
      });
    }

    const {
      title,
      description,
      course,
      dueDate,
      points,
      type,
      allowLateSubmissions,
      visibleToStudents
    } = req.body;

    // Update fields if provided
    if (title) assignment.title = title.trim();
    if (description) assignment.description = description.trim();
    if (course) assignment.course = course;
    if (dueDate) {
      const dueDateObj = new Date(dueDate);
      if (dueDateObj <= new Date()) {
        return res.status(400).json({ 
          message: 'Due date must be in the future' 
        });
      }
      assignment.dueDate = dueDateObj;
    }
    if (points) {
      if (points <= 0) {
        return res.status(400).json({ 
          message: 'Points must be a positive number' 
        });
      }
      assignment.points = Number(points);
    }
    if (type) assignment.type = type;
    if (allowLateSubmissions !== undefined) assignment.allowLateSubmissions = allowLateSubmissions;
    if (visibleToStudents !== undefined) assignment.visibleToStudents = visibleToStudents;

    const updatedAssignment = await assignment.save();
    await updatedAssignment.populate('createdBy', 'email role');

    res.json({
      success: true,
      message: 'Assignment updated successfully',
      assignment: updatedAssignment
    });

  } catch (error) {
    console.error('Update assignment error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid assignment ID' 
      });
    }
    res.status(500).json({ 
      success: false,
      message: 'Server error while updating assignment',
      error: error.message 
    });
  }
});

// @route   DELETE /api/assignments/:id
// @desc    Delete an assignment
// @access  Private (Teachers only, own assignments)
router.delete('/:id', auth, async (req, res) => {
  try {
    // Check if user is a teacher
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Access denied. Teachers only.' });
    }

    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ 
        success: false,
        message: 'Assignment not found' 
      });
    }

    // Check if teacher owns this assignment
    if (assignment.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false,
        message: 'Access denied. You can only delete your own assignments.' 
      });
    }

    await Assignment.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Assignment deleted successfully'
    });

  } catch (error) {
    console.error('Delete assignment error:', error);
    if (error.name === 'CastError') {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid assignment ID' 
      });
    }
    res.status(500).json({ 
      success: false,
      message: 'Server error while deleting assignment',
      error: error.message 
    });
  }
});

module.exports = router;
