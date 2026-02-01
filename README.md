# CVSynth - AI Resume Tailoring Tool

An intelligent tool that reads job descriptions and instantly tailors resumes to match them for better ATS (Applicant Tracking System) compatibility.

## Features

- 📄 **Resume Parsing**: Supports PDF, DOCX, and TXT formats
- 🎯 **Job Description Analysis**: Extracts key requirements, skills, and keywords
- 🤖 **AI-Powered Tailoring**: Automatically adjusts resume content to match job requirements
- ✅ **ATS Optimization**: Ensures resume format and content are ATS-friendly
- 📊 **Match Score**: Provides a compatibility score between resume and job description
- 💡 **Smart Suggestions**: Offers actionable recommendations for improvement

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd CVSynth
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

## Usage

1. **Upload Your Resume**: Click to upload your resume (PDF, DOCX, or TXT)
2. **Paste Job Description**: Copy and paste the job description you're applying for
3. **Click "Tailor Resume"**: Let the AI analyze and optimize your resume
4. **Review Results**: See your tailored resume with ATS score and suggestions
5. **Download**: Get your optimized resume ready for submission

## How It Works

1. **Parsing**: Extracts text from your resume and parses structure
2. **Analysis**: Identifies key skills, experience, and qualifications from the job description
3. **Matching**: Compares resume content with job requirements
4. **Optimization**: Adjusts phrasing, adds relevant keywords, and improves ATS compatibility
5. **Scoring**: Calculates match percentage and ATS optimization score

## Tech Stack

- **Backend**: Node.js + Express
- **Parsing**: pdf-parse, mammoth (DOCX)
- **NLP**: natural, compromise
- **Document Generation**: docx
- **Frontend**: HTML, CSS, JavaScript
