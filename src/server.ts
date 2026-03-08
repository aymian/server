import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import imagekit from "./lib/imagekit";
import { collection, addDoc, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db } from "./lib/firebase";

dotenv.config();

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Request Log
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

app.get("/", (req, res) => {
  res.json({ message: "Vella API is online" });
});

// --- MOVIE PUBLISHING ---
app.post("/movies", upload.fields([{ name: 'image', maxCount: 1 }, { name: 'video', maxCount: 1 }]), async (req, res) => {
  console.log("Processing Movie Upload...");
  try {
    const { title, genres, year, description, duration, age } = req.body;
    
    // Type casting because upload.fields uses a different dictionary format
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (!files?.image?.[0] || !title) {
      return res.status(400).json({ error: "Missing Title or Poster Image" });
    }

    // 1. ImageKit Upload (Poster)
    console.log("- Sending Poster to ImageKit...");
    const uploadPoster = await imagekit.upload({
      file: files.image[0].buffer,
      fileName: `poster-${Date.now()}`,
      folder: "/posters",
    });

    // 1.5 ImageKit Upload (Video) - Optional
    let uploadVideo: any = null;
    if (files?.video?.[0]) {
      console.log("- Sending Video to ImageKit...");
      uploadVideo = await imagekit.upload({
        file: files.video[0].buffer,
        fileName: `video-${Date.now()}`,
        folder: "/videos",
      });
    }

    // 2. Firestore Storage
    console.log("- Saving to Firestore...");
    const movieData = {
      title,
      genres: Array.isArray(genres) ? genres : (genres ? [genres] : []),
      year: year || "2026",
      description: description || "",
      duration: duration || "Unknown",
      age: age || "13+", // Age rating
      posterUrl: uploadPoster.url,
      posterId: uploadPoster.fileId,
      videoUrl: uploadVideo?.url || "", // Store the video URL
      videoId: uploadVideo?.fileId || "",
      createdAt: new Date().toISOString(),
    };

    const docRef = await addDoc(collection(db, "movies"), movieData);
    console.log(`✅ EXCELLENT: Published with ID ${docRef.id}`);

    // SEND RESPONSE IMMEDIATELY
    return res.status(200).json({
      success: true,
      id: docRef.id,
      message: "Published successfully!"
    });

  } catch (error: any) {
    console.error("CRITICAL SERVER ERROR:", error.message);
    return res.status(500).json({ error: error.message });
  }
});

// --- ASSET MANAGEMENT ---
app.post("/upload-video", upload.single("video"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No video" });
    const response = await imagekit.upload({
      file: req.file.buffer,
      fileName: req.file.originalname,
      folder: "/videos",
    });
    res.status(200).json({ data: response });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/videos", async (req, res) => {
  try {
    const list = await imagekit.listFiles({ path: "/videos", fileType: "non-image" });
    res.status(200).json({ data: list });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/videos/:fileId", async (req, res) => {
  try {
    await imagekit.deleteFile(req.params.fileId);
    res.status(200).json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/movies", async (req, res) => {
  try {
    const snap = await getDocs(collection(db, "movies"));
    const movies = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    res.json({ data: movies });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`SYSTEM LIVE ON PORT ${PORT}`));
