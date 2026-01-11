const express = require('express');
const multer = require('multer');
const axios = require('axios');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const app = express();
const PORT = 3000;
const PYTHON_WORKER_URL = 'http://localhost:8000/convert';

// Middleware
app.use(cors());
app.use(express.json());

// Configure Multer for temp storage
const upload = multer({ dest: '/tmp/convertmydocs_uploads/' });

// Cleanup function
const deleteFile = (filePath) => {
    fs.unlink(filePath, (err) => {
        if (err) console.error(`Error deleting file ${filePath}:`, err);
        else console.log(`Deleted file ${filePath}`);
    });
};

// Use upload.array('files') to accept multiple files
app.post('/api/convert', upload.array('files'), async (req, res) => {
    const files = req.files;
    const conversionType = req.body.conversionType;

    if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files uploaded' });
    }
    if (!conversionType) {
        files.forEach(f => deleteFile(f.path));
        return res.status(400).json({ error: 'Conversion type is required' });
    }

    console.log(`Received ${files.length} files for ${conversionType}`);

    try {
        // Prepare form data for Python worker
        const form = new FormData();

        // Append all files with key 'files' matching FastAPI definition
        files.forEach(file => {
            form.append('files', fs.createReadStream(file.path), file.originalname);
        });

        form.append('conversionType', conversionType);
        form.append('conversion_type', conversionType);

        // Call Python Worker
        const response = await axios.post(PYTHON_WORKER_URL, form, {
            headers: {
                ...form.getHeaders(),
            },
            responseType: 'stream'
        });

        // Set headers for download
        res.setHeader('Content-Type', response.headers['content-type'] || 'application/octet-stream');
        res.setHeader('Content-Disposition', response.headers['content-disposition'] || `attachment; filename="converted_file"`);

        // Stream file back to client
        response.data.pipe(res);

        // Cleanup upload after stream starts
        files.forEach(f => deleteFile(f.path));

        response.data.on('error', (err) => {
            console.error('Error in response stream:', err);
            res.end();
        });

    } catch (error) {
        console.error('Conversion error:', error.message);
        files.forEach(f => deleteFile(f.path));
        if (!res.headersSent) {
            res.status(500).json({ error: 'Conversion process failed', details: error.message });
        }
    }
});

app.listen(PORT, () => {
    console.log(`Backend API running on http://localhost:${PORT}`);
});
