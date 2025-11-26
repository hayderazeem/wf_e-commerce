import multer from 'multer';

export const errorHandler = (err, req, res, next) => {
  // Multer size error
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Max size is 2MB.' });
    }
    return res.status(400).json({ error: err.message });
  }

  // Custom file type error
  if (err.message && err.message.includes('Invalid file type')) {
    return res.status(400).json({ error: 'Invalid file type. Only JPG, JPEG, PNG allowed.' });
  }

  if (err.message && err.message.includes('Missing productId')) {
    return res.status(400).json({ error: 'productId is required for uploads.' });
  }

  // Fallback
  return res.status(500).json({ error: 'Internal Server Error', details: err.message });
};
