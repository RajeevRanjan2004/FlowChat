import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';

import dotenv from 'dotenv';
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const allowed = /jpeg|jpg|png|gif|webp|mp4|webm|mp3|wav|ogg|pdf|doc|docx|txt|zip/;

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'chatflow_uploads',
    resource_type: (req, file) => {
      // Set resource_type to 'auto' for all file types
      return 'auto';
    },
    format: async (req, file) => {
      // Keep original file extension
      return file.originalname.split('.').pop();
    },
    public_id: (req, file) => {
      // Unique file name
      return `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    },
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = allowed.test(file.originalname.split('.').pop().toLowerCase());
  const mime = allowed.test(file.mimetype.split('/')[1] || file.mimetype);
  if (ext || mime) cb(null, true);
  else cb(new Error('File type not allowed'), false);
};

export const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter,
});

export const getUploadedUrl = (file) => file?.secure_url || file?.path || '';
