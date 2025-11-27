const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Middleware to handle base64 file uploads
const handleBase64Upload = (req, res, next) => {
  try {
    // Check if files are provided in base64 format
    if (req.body.files && Array.isArray(req.body.files)) {
      const processedFiles = [];
      
      for (const file of req.body.files) {
        // Validate required fields
        if (!file.name || !file.data || !file.type) {
          return res.status(400).json({
            success: false,
            message: 'Each file must have name, data (base64), and type fields'
          });
        }

        // Validate file type
        const allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
          'image/jpeg',
          'image/png',
          'image/gif'
        ];

        if (!allowedTypes.includes(file.type)) {
          return res.status(400).json({
            success: false,
            message: `File type ${file.type} is not allowed`
          });
        }

        // Validate base64 format
        let base64Data;
        try {
          // Remove data URL prefix if present (data:application/pdf;base64,)
          base64Data = file.data.replace(/^data:[^;]+;base64,/, '');
          
          // Validate base64
          const buffer = Buffer.from(base64Data, 'base64');
          
          // Check file size (10MB limit)
          if (buffer.length > 10 * 1024 * 1024) {
            return res.status(400).json({
              success: false,
              message: `File ${file.name} is too large. Maximum size is 10MB.`
            });
          }

          // Generate unique file ID
          const fileId = crypto.randomBytes(16).toString('hex');
          
          // Process the file
          const processedFile = {
            id: fileId,
            originalName: file.name,
            mimetype: file.type,
            size: buffer.length,
            data: base64Data, // Store base64 data
            uploadedAt: new Date()
          };

          processedFiles.push(processedFile);

        } catch (error) {
          return res.status(400).json({
            success: false,
            message: `Invalid base64 data for file ${file.name}`
          });
        }
      }

      // Check total number of files
      if (processedFiles.length > 5) {
        return res.status(400).json({
          success: false,
          message: 'Maximum 5 files allowed per submission'
        });
      }

      // Attach processed files to request
      req.processedFiles = processedFiles;
    }

    next();
  } catch (error) {
    console.error('Base64 upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing file uploads'
    });
  }
};

// Utility function to get file info for base64 files
const getBase64FileInfo = (file) => {
  return {
    id: file.id,
    originalName: file.originalName,
    mimetype: file.mimetype,
    size: file.size,
    data: file.data,
    uploadedAt: file.uploadedAt
  };
};

// Utility function to convert base64 to downloadable format
const convertBase64ToBuffer = (base64Data) => {
  return Buffer.from(base64Data, 'base64');
};

module.exports = {
  handleBase64Upload,
  getBase64FileInfo,
  convertBase64ToBuffer
};