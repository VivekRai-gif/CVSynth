const fs = require('fs').promises;
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const compromise = require('compromise');
const natural = require('natural');

class ResumeAnalyzer {
    constructor() {
        this.tokenizer = new natural.WordTokenizer();
    }

    async parseResume(filePath) {
        const ext = path.extname(filePath).toLowerCase();

        try {
            if (ext === '.pdf') {
                return await this.parsePDF(filePath);
            } else if (ext === '.docx') {
                return await this.parseDOCX(filePath);
            } else if (ext === '.txt') {
                return await this.parseTXT(filePath);
            } else {
                throw new Error('Unsupported file format');
            }
        } catch (error) {
            throw new Error(`Failed to parse resume: ${error.message}`);
        }
    }

    async parsePDF(filePath) {
        const dataBuffer = await fs.readFile(filePath);
        const data = await pdfParse(dataBuffer);
        return data.text;
    }

    async parseDOCX(filePath) {
        const result = await mammoth.extractRawText({ path: filePath });
        return result.value;
    }

    async parseTXT(filePath) {
        return await fs.readFile(filePath, 'utf-8');
    }

    async extractResumeData(text) {
        const doc = compromise(text);

        return {
            rawText: text,
            name: this.extractName(text, doc),
            email: this.extractEmail(text),
            phone: this.extractPhone(text),
            skills: this.extractSkills(text),
            experience: this.extractExperience(text),
            education: this.extractEducation(text),
            summary: this.extractSummary(text),
            certifications: this.extractCertifications(text),
            projects: this.extractProjects(text)
        };
    }

    extractName(text, doc) {
        const lines = text.split('\n');
        
        // Try first few lines for name
        for (let i = 0; i < Math.min(5, lines.length); i++) {
            const line = lines[i].trim();
            // Name is typically in first lines, capitalized, 2-4 words
            if (line.length > 3 && line.length < 50) {
                const words = line.split(/\s+/);
                if (words.length >= 2 && words.length <= 4) {
                    const isAllCaps = words.every(w => /^[A-Z][a-z]*$/.test(w));
                    if (isAllCaps) {
                        return line;
                    }
                }
            }
        }

        // Fallback to NLP
        const people = doc.people().out('array');
        return people[0] || 'Candidate';
    }

    extractEmail(text) {
        const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
        const match = text.match(emailPattern);
        return match ? match[0] : '';
    }

    extractPhone(text) {
        const phonePattern = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;
        const match = text.match(phonePattern);
        return match ? match[0] : '';
    }

    extractSkills(text) {
        const skillsSection = text.match(
            /(?:skills?|technologies?|technical skills?|core competencies)[:\s]+([\s\S]*?)(?=\n\n|experience|education|$)/gi
        );

        const skills = new Set();

        if (skillsSection) {
            skillsSection.forEach(section => {
                // Extract bullet points
                const bullets = section.match(/[•\-\*]\s*(.+)/g);
                if (bullets) {
                    bullets.forEach(bullet => {
                        const items = bullet.replace(/^[•\-\*]\s*/, '')
                            .split(/[,;|]/)
                            .map(s => s.trim())
                            .filter(s => s.length > 2);
                        items.forEach(item => skills.add(item));
                    });
                }

                // Extract comma-separated lists
                const commaSeparated = section.match(/:\s*(.+?)(?=\n|$)/g);
                if (commaSeparated) {
                    commaSeparated.forEach(list => {
                        const items = list.replace(/^:\s*/, '')
                            .split(/[,;|]/)
                            .map(s => s.trim())
                            .filter(s => s.length > 2);
                        items.forEach(item => skills.add(item));
                    });
                }
            });
        }

        // Also look for common tech keywords throughout the document
        const techKeywords = [
            'JavaScript', 'Python', 'Java', 'React', 'Node.js', 'SQL',
            'AWS', 'Azure', 'Docker', 'Kubernetes', 'Git', 'Agile',
            'HTML', 'CSS', 'TypeScript', 'MongoDB', 'PostgreSQL'
        ];

        techKeywords.forEach(keyword => {
            if (new RegExp(`\\b${keyword}\\b`, 'i').test(text)) {
                skills.add(keyword);
            }
        });

        return Array.from(skills);
    }

    extractExperience(text) {
        const experienceSection = text.match(
            /(?:experience|work history|employment)[:\s]+([\s\S]*?)(?=\n\n(?:education|skills|projects|certifications)|$)/gi
        );

        if (!experienceSection) return [];

        const experiences = [];
        const entries = experienceSection[0].split(/\n(?=[A-Z])/);

        entries.forEach(entry => {
            if (entry.trim().length > 20) {
                experiences.push(entry.trim());
            }
        });

        return experiences;
    }

    extractEducation(text) {
        const educationSection = text.match(
            /(?:education|academic background)[:\s]+([\s\S]*?)(?=\n\n|experience|skills|$)/gi
        );

        if (!educationSection) return [];

        const education = [];
        const entries = educationSection[0].split(/\n(?=[A-Z])/);

        entries.forEach(entry => {
            if (entry.trim().length > 10) {
                education.push(entry.trim());
            }
        });

        return education;
    }

    extractSummary(text) {
        const summaryPatterns = [
            /(?:summary|profile|objective|about me)[:\s]+([\s\S]*?)(?=\n\n|experience|education|skills|$)/gi,
        ];

        for (const pattern of summaryPatterns) {
            const match = text.match(pattern);
            if (match && match[0]) {
                const summary = match[0]
                    .replace(/(?:summary|profile|objective|about me)[:\s]+/gi, '')
                    .trim();
                if (summary.length > 50) {
                    return summary;
                }
            }
        }

        // Fallback: use first paragraph
        const firstParagraph = text.split('\n\n')[1];
        return firstParagraph && firstParagraph.length > 50 ? firstParagraph.trim() : '';
    }

    extractCertifications(text) {
        const certSection = text.match(
            /(?:certifications?|licenses?)[:\s]+([\s\S]*?)(?=\n\n|experience|education|skills|$)/gi
        );

        if (!certSection) return [];

        const certs = [];
        const bullets = certSection[0].match(/[•\-\*]\s*(.+)/g);
        
        if (bullets) {
            bullets.forEach(bullet => {
                const cleaned = bullet.replace(/^[•\-\*]\s*/, '').trim();
                if (cleaned.length > 5) {
                    certs.push(cleaned);
                }
            });
        }

        return certs;
    }

    extractProjects(text) {
        const projectSection = text.match(
            /(?:projects?|portfolio)[:\s]+([\s\S]*?)(?=\n\n|experience|education|skills|$)/gi
        );

        if (!projectSection) return [];

        const projects = [];
        const entries = projectSection[0].split(/\n(?=[A-Z])/);

        entries.forEach(entry => {
            if (entry.trim().length > 20) {
                projects.push(entry.trim());
            }
        });

        return projects;
    }
}

module.exports = ResumeAnalyzer;
