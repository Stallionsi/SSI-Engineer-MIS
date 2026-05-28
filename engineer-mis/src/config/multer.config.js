import multer from 'multer';
import path from 'path';

const ALLOWED_EXTENSIONS = ['.csv', '.xlsx'];

const ALLOWED_MIMETYPES = [
  'text/csv',
  'application/csv',
  'text/plain',                             // some OS report .csv as this
  'application/vnd.ms-excel',              // .xls
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
];

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB

  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowed = ALLOWED_MIMETYPES.includes(file.mimetype) || ALLOWED_EXTENSIONS.includes(ext);

    if (allowed) {
      cb(null, true);
    } else {
      cb(Object.assign(new Error('Only .csv and .xlsx files are allowed'), { status: 400 }), false);
    }
  },
}).single('file');  // field name must be "file" in multipart form
