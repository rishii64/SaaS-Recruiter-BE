const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const config = require('./index');

const uploadRoot = path.resolve(process.cwd(), config.upload.dir);

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

ensureDir(uploadRoot);
ensureDir(path.join(uploadRoot, 'resumes'));
ensureDir(path.join(uploadRoot, 'photos'));
ensureDir(path.join(uploadRoot, 'documents'));

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let subFolder = 'documents';
    if (file.fieldname === 'resume' || req.body?.document_type === 'resume') {
      subFolder = 'resumes';
    } else if (file.fieldname === 'photo' || req.body?.document_type === 'photo') {
      subFolder = 'photos';
    }
    const targetDir = path.join(uploadRoot, subFolder);
    ensureDir(targetDir);
    cb(null, targetDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${uuidv4()}${ext}`;
    cb(null, safeName);
  },
});

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new Error('Invalid file type. Allowed types: PDF, DOC, DOCX, JPG, PNG, WEBP.'),
      false
    );
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.upload.maxFileSizeBytes,
  },
});

module.exports = {
  upload,
  uploadRoot,
};
