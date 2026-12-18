import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `food-${uniqueSuffix}${path.extname(file.originalname)}`);
    },
});

const fileFilter = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedTypes = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
    };
    const isValid = allowedTypes[extension] === file.mimetype;

    if (isValid) cb(null, true);
    else cb(Object.assign(new Error('Only JPEG, PNG, and WEBP image files are allowed.'), { status: 400 }));
};

export const validateImageContent = (req, res, next) => {
    if (!req.file) return next();

    fs.readFile(req.file.path, (error, contents) => {
        if (error) {
            return fs.unlink(req.file.path, () => next(error));
        }
        const isJpeg = contents[0] === 0xff && contents[1] === 0xd8 && contents[2] === 0xff;
        const isPng = contents.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        const isWebp = contents.toString('ascii', 0, 4) === 'RIFF' && contents.toString('ascii', 8, 12) === 'WEBP';
        if (isJpeg || isPng || isWebp) return next();

        fs.unlink(req.file.path, () => {
            next(Object.assign(new Error('Uploaded file contents are not a supported image.'), { status: 400 }));
        });
    });
};

export const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});
