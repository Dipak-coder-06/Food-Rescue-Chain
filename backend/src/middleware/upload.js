import multer from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';

const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },
    filename: (req, file, cb) => {
        const extension = file.mimetype === 'image/jpeg' ? '.jpg' : `.${file.mimetype.split('/')[1]}`;
        cb(null, `food-${randomUUID()}${extension}`);
    },
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = new Map([
        ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
        ['.png', 'image/png'], ['.webp', 'image/webp'],
    ]);
    const extension = path.extname(file.originalname).toLowerCase();
    const isValid = allowedTypes.get(extension) === file.mimetype;

    if (isValid) cb(null, true);
    else cb(Object.assign(new Error('Only JPEG, PNG, and WEBP images are allowed.'), { status: 400 }));
};

export const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});
