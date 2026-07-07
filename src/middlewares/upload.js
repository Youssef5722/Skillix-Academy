import multer from "multer";
import path from "path";
import fs from "fs";

// 🟢 تأكد أن مجلد uploads موجود، ولو مش موجود أنشئه
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 🧩 إعداد التخزين
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir); // المسار الكامل للمجلد
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

// ✅ السماح فقط بالصور
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed."), false);
  }
};

// ⚙️ إنشاء instance من multer
const maxSize = parseInt(process.env.MAX_FILE_SIZE_MB || '5') * 1024 * 1024;

const upload = multer({ storage, fileFilter, limits: { fileSize: maxSize } });

export default upload;
