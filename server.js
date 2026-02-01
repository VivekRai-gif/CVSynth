const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const ResumeAnalyzer = require('./src/resumeAnalyzer');
const JobDescriptionAnalyzer = require('./src/jobDescriptionAnalyzer');
const ResumeTailoring = require('./src/resumeTailoring');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadsDir = path.join(__dirname, 'uploads');
        try {
            await fs.mkdir(uploadsDir, { recursive: true });
        } catch (err) {
            console.error('Error creating uploads directory:', err);
        }
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ 
    storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only PDF, DOCX, and TXT files are allowed.'));
        }
    }
});

const resumeAnalyzer = new ResumeAnalyzer();
const jobAnalyzer = new JobDescriptionAnalyzer();
const tailoring = new ResumeTailoring();

// Routes
app.post('/api/tailor-resume', upload.single('resume'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No resume file uploaded' });
        }

        const { jobDescription } = req.body;
        if (!jobDescription) {
            return res.status(400).json({ error: 'No job description provided' });
        }

        console.log('Processing resume:', req.file.path);
        console.log('Job description length:', jobDescription.length);

        // Parse resume
        const resumeText = await resumeAnalyzer.parseResume(req.file.path);
        const resumeData = await resumeAnalyzer.extractResumeData(resumeText);

        // Analyze job description
        const jobData = await jobAnalyzer.analyzeJobDescription(jobDescription);

        // Tailor resume
        const tailoredResume = await tailoring.tailorResume(resumeData, jobData);

        // Calculate match score
        const matchScore = tailoring.calculateMatchScore(resumeData, jobData);

        // Clean up uploaded file
        await fs.unlink(req.file.path);

        res.json({
            success: true,
            originalResume: resumeData,
            jobAnalysis: jobData,
            tailoredResume,
            matchScore,
            atsScore: tailoredResume.atsScore,
            suggestions: tailoredResume.suggestions
        });

    } catch (error) {
        console.error('Error processing resume:', error);
        res.status(500).json({ 
            error: 'Failed to process resume', 
            details: error.message 
        });
    }
});

app.post('/api/analyze-job', async (req, res) => {
    try {
        const { jobDescription } = req.body;
        if (!jobDescription) {
            return res.status(400).json({ error: 'No job description provided' });
        }

        const jobData = await jobAnalyzer.analyzeJobDescription(jobDescription);
        res.json({ success: true, data: jobData });

    } catch (error) {
        console.error('Error analyzing job:', error);
        res.status(500).json({ 
            error: 'Failed to analyze job description', 
            details: error.message 
        });
    }
});

app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'CVSynth is running' });
});

app.listen(PORT, () => {
    console.log(`CVSynth server running on http://localhost:${PORT}`);
    console.log('Upload your resume and paste a job description to get started!');
});
