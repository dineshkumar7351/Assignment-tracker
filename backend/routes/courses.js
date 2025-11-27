const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const User = require('../models/User');
const auth = require('../middleware/auth');

// @route   POST /api/courses
// @desc    Create a new course
// @access  Private (Teachers only)
router.post('/',
  auth,
  [
    body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Course name is required (max 100 chars)'),
    body('code').trim().isLength({ min: 1, max: 20 }).withMessage('Course code is required (max 20 chars)'),
    body('description').trim().isLength({ min: 1, max: 500 }).withMessage('Description is required (max 500 chars)'),
    body('credits').optional().isInt({ min: 1, max: 6 }).withMessage('Credits must be between 1-6'),
    body('maxStudents').optional().isInt({ min: 1, max: 200 }).withMessage('Max students must be between 1-200'),
    body('semester').optional().trim().isLength({ max: 50 }),
    body('endDate').optional().isISO8601().withMessage('End date must be valid')
  ],
  async (req, res) => {
    try {
      // Check if user is a teacher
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

      const { name, code, description, credits, maxStudents, semester, endDate } = req.body;

      // Check if course code already exists
      const existingCourse = await Course.findOne({ code: code.toUpperCase() });
      if (existingCourse) {
        return res.status(400).json({
          success: false,
          message: 'Course code already exists'
        });
      }

      const course = new Course({
        name,
        code: code.toUpperCase(),
        description,
        instructor: req.user.id,
        credits: credits || 3,
        maxStudents: maxStudents || 50,
        semester: semester || 'Fall 2025',
        endDate: endDate ? new Date(endDate) : undefined
      });

      await course.save();
      await course.populate('instructor', 'name email');

      res.status(201).json({
        success: true,
        message: 'Course created successfully',
        course
      });

    } catch (error) {
      console.error('Create course error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while creating course'
      });
    }
  }
);

// @route   GET /api/courses
// @desc    Get courses (teacher: owned courses, student: enrolled courses)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let courses;

    if (req.user.role === 'teacher') {
      // Get courses created by the teacher
      courses = await Course.find({ 
        instructor: req.user.id,
        isActive: true 
      })
        .populate('instructor', 'name email')
        .populate('students', 'name email')
        .sort({ createdAt: -1 });

      // Add assignment count for each course
      for (let course of courses) {
        const assignmentCount = await Assignment.countDocuments({ 
          course: course.code,
          createdBy: req.user.id 
        });
        course._doc.assignmentCount = assignmentCount;
      }

    } else {
      // Get courses the student is enrolled in
      courses = await Course.find({ 
        students: req.user.id,
        isActive: true 
      })
        .populate('instructor', 'name email')
        .sort({ createdAt: -1 });

      // Add assignment count and student's progress for each course
      for (let course of courses) {
        const assignmentCount = await Assignment.countDocuments({ 
          course: course.code,
          visibleToStudents: true 
        });
        course._doc.assignmentCount = assignmentCount;
      }
    }

    res.json({
      success: true,
      courses
    });

  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching courses'
    });
  }
});

// @route   GET /api/courses/available
// @desc    Get available courses for enrollment (student only)
// @access  Private (Students only)
router.get('/available', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Students only.'
      });
    }

    // Get courses the student is NOT enrolled in
    const availableCourses = await Course.find({
      students: { $ne: req.user.id },
      isActive: true
    })
      .populate('instructor', 'name email')
      .sort({ createdAt: -1 });

    // Filter courses that have space
    const coursesWithSpace = availableCourses.filter(course => course.hasSpace());

    res.json({
      success: true,
      courses: coursesWithSpace
    });

  } catch (error) {
    console.error('Get available courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching available courses'
    });
  }
});

// @route   GET /api/courses/:id
// @desc    Get single course details
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name email')
      .populate('students', 'name email');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check authorization
    const isInstructor = course.instructor._id.toString() === req.user.id;
    const isEnrolledStudent = req.user.role === 'student' && course.isStudentEnrolled(req.user.id);

    if (!isInstructor && !isEnrolledStudent) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get assignments for this course
    let assignments = [];
    if (isInstructor) {
      assignments = await Assignment.find({ 
        course: course.code,
        createdBy: req.user.id 
      }).sort({ createdAt: -1 });
    } else {
      assignments = await Assignment.find({ 
        course: course.code,
        visibleToStudents: true 
      }).sort({ createdAt: -1 });
    }

    res.json({
      success: true,
      course: {
        ...course.toJSON(),
        assignmentCount: assignments.length,
        assignments
      }
    });

  } catch (error) {
    console.error('Get course details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching course details'
    });
  }
});

// @route   PUT /api/courses/:id
// @desc    Update course
// @access  Private (Course instructor only)
router.put('/:id',
  auth,
  [
    body('name').optional().trim().isLength({ min: 1, max: 100 }),
    body('code').optional().trim().isLength({ min: 1, max: 20 }),
    body('description').optional().trim().isLength({ min: 1, max: 500 }),
    body('credits').optional().isInt({ min: 1, max: 6 }),
    body('maxStudents').optional().isInt({ min: 1, max: 200 }),
    body('semester').optional().trim().isLength({ max: 50 }),
    body('endDate').optional().isISO8601()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: errors.array()
        });
      }

      const course = await Course.findById(req.params.id);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }

      // Check if user is the instructor
      if (course.instructor.toString() !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Only the course instructor can edit this course.'
        });
      }

      const { name, code, description, credits, maxStudents, semester, endDate } = req.body;

      // If updating course code, check if new code already exists
      if (code && code.toUpperCase() !== course.code) {
        const existingCourse = await Course.findOne({ 
          code: code.toUpperCase(),
          _id: { $ne: course._id }
        });
        if (existingCourse) {
          return res.status(400).json({
            success: false,
            message: 'Course code already exists'
          });
        }
      }

      // Update fields
      if (name) course.name = name;
      if (code) course.code = code.toUpperCase();
      if (description) course.description = description;
      if (credits) course.credits = credits;
      if (maxStudents) course.maxStudents = maxStudents;
      if (semester) course.semester = semester;
      if (endDate) course.endDate = new Date(endDate);

      await course.save();
      await course.populate('instructor', 'name email');
      await course.populate('students', 'name email');

      res.json({
        success: true,
        message: 'Course updated successfully',
        course
      });

    } catch (error) {
      console.error('Update course error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error while updating course'
      });
    }
  }
);

// @route   DELETE /api/courses/:id
// @desc    Delete course (soft delete)
// @access  Private (Course instructor only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if user is the instructor
    if (course.instructor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the course instructor can delete this course.'
      });
    }

    // Check if there are any assignments in this course
    const assignmentCount = await Assignment.countDocuments({ 
      course: course.code,
      createdBy: req.user.id 
    });

    if (assignmentCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete course. There are ${assignmentCount} assignments in this course. Please delete assignments first.`
      });
    }

    // Soft delete
    course.isActive = false;
    await course.save();

    res.json({
      success: true,
      message: 'Course deleted successfully'
    });

  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting course'
    });
  }
});

// @route   POST /api/courses/:id/enroll
// @desc    Enroll in a course
// @access  Private (Students only)
router.post('/:id/enroll', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Students only.'
      });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    if (!course.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Course is not active'
      });
    }

    // Check if already enrolled
    if (course.isStudentEnrolled(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
    }

    // Check if course has space
    if (!course.hasSpace()) {
      return res.status(400).json({
        success: false,
        message: 'Course is full'
      });
    }

    // Enroll student
    course.students.push(req.user.id);
    await course.save();

    res.json({
      success: true,
      message: 'Successfully enrolled in course'
    });

  } catch (error) {
    console.error('Course enrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while enrolling in course'
    });
  }
});

// @route   DELETE /api/courses/:id/unenroll
// @desc    Unenroll from a course
// @access  Private (Students only)
router.delete('/:id/unenroll', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Students only.'
      });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if enrolled
    if (!course.isStudentEnrolled(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'Not enrolled in this course'
      });
    }

    // Remove student from course
    course.students = course.students.filter(
      student => student.toString() !== req.user.id
    );
    await course.save();

    res.json({
      success: true,
      message: 'Successfully unenrolled from course'
    });

  } catch (error) {
    console.error('Course unenrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while unenrolling from course'
    });
  }
});

module.exports = router;