const { GetObjectCommand } = require("@aws-sdk/client-s3");

const {
    getSignedUrl
} = require("@aws-sdk/s3-request-presigner");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const {
    PutObjectCommand
} = require("@aws-sdk/client-s3");

const s3 = require("./s3");

require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5
    }
});

app.get("/", (req, res) => {
    res.send("S3 File Management Backend is Running!");
});

app.post("/upload", upload.array("files", 5), async (req, res) => {
    try {
        const username = req.body.username;

        if (!username || !/^[a-zA-Z0-9_-]{1,50}$/.test(username)) {
            return res.status(400).json({
                message: "Enter a valid username"
            });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                message: "Select at least one file"
            });
        }

        const uploadedFiles = [];

        for (const file of req.files) {
            const key = `${username}/${file.originalname}`;

            await s3.send(new PutObjectCommand({
                Bucket: process.env.S3_BUCKET_NAME,
                Key: key,
                Body: file.buffer,
                ContentType: file.mimetype
            }));

            uploadedFiles.push(key);
        }

        res.json({
            message: "Files uploaded successfully!",
            files: uploadedFiles
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Upload failed"
        });
    }
});
// Generate Pre-Signed URL
app.post("/presigned-url", async (req, res) => {
    try {
        const { username, filename, expiryMinutes } = req.body;

        if (!username || !filename) {
            return res.status(400).json({
                message: "Username and filename are required"
            });
        }

        if (!/^[a-zA-Z0-9_-]{1,50}$/.test(username)) {
            return res.status(400).json({
                message: "Invalid username"
            });
        }

        const allowedExpiry = [1, 5, 10, 30];

        if (!allowedExpiry.includes(Number(expiryMinutes))) {
            return res.status(400).json({
                message: "Invalid expiry duration"
            });
        }

        const key = `${username}/${filename}`;

        const command = new GetObjectCommand({
            Bucket: process.env.S3_BUCKET_NAME,
            Key: key
        });

        const url = await getSignedUrl(s3, command, {
            expiresIn: Number(expiryMinutes) * 60
        });

        res.json({
            message: "Pre-signed URL generated successfully!",
            filename: filename,
            expiryMinutes: Number(expiryMinutes),
            url: url
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "URL generation failed"
        });
    }
});
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});