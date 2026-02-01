const natural = require('natural');
const compromise = require('compromise');

class JobDescriptionAnalyzer {
    constructor() {
        this.tokenizer = new natural.WordTokenizer();
        this.TfIdf = natural.TfIdf;
    }

    async analyzeJobDescription(jobText) {
        const doc = compromise(jobText);
        
        // Extract key information
        const skills = this.extractSkills(jobText);
        const requirements = this.extractRequirements(jobText);
        const keywords = this.extractKeywords(jobText);
        const qualifications = this.extractQualifications(jobText);
        const experienceLevel = this.detectExperienceLevel(jobText);
        const jobTitle = this.extractJobTitle(jobText);
        const technologies = this.extractTechnologies(jobText);
        const softSkills = this.extractSoftSkills(jobText);
        const industryTerms = this.extractIndustryTerms(jobText);

        return {
            jobTitle,
            skills,
            requirements,
            keywords,
            qualifications,
            experienceLevel,
            technologies,
            softSkills,
            industryTerms,
            fullText: jobText
        };
    }

    extractSkills(text) {
        const skillPatterns = [
            // Programming languages
            /\b(JavaScript|TypeScript|Python|Java|C\+\+|C#|Ruby|PHP|Swift|Kotlin|Go|Rust|Scala|R|MATLAB|Perl)\b/gi,
            // Frameworks & Libraries
            /\b(React|Angular|Vue|Node\.js|Express|Django|Flask|Spring|Laravel|\.NET|ASP\.NET|jQuery|Bootstrap)\b/gi,
            // Databases
            /\b(MySQL|PostgreSQL|MongoDB|Oracle|SQL Server|Redis|Cassandra|DynamoDB|Firebase|SQLite)\b/gi,
            // Cloud & DevOps
            /\b(AWS|Azure|GCP|Docker|Kubernetes|Jenkins|CI\/CD|Terraform|Ansible|Git|GitHub|GitLab)\b/gi,
            // General skills
            /\b(SQL|REST|API|Agile|Scrum|Machine Learning|AI|Data Analysis|UI\/UX|Testing|QA)\b/gi,
        ];

        const skills = new Set();
        skillPatterns.forEach(pattern => {
            const matches = text.match(pattern);
            if (matches) {
                matches.forEach(match => skills.add(match));
            }
        });

        return Array.from(skills);
    }

    extractRequirements(text) {
        const requirementsSections = text.match(
            /(?:requirements?|qualifications?|what you['']ll need|must have)[:\s]+([\s\S]*?)(?=\n\n|responsibilities|duties|$)/gi
        );

        if (!requirementsSections) return [];

        const requirements = [];
        requirementsSections.forEach(section => {
            const bullets = section.match(/[•\-\*]\s*(.+)/g);
            if (bullets) {
                bullets.forEach(bullet => {
                    const cleaned = bullet.replace(/^[•\-\*]\s*/, '').trim();
                    if (cleaned.length > 10) {
                        requirements.push(cleaned);
                    }
                });
            }
        });

        return requirements;
    }

    extractKeywords(text) {
        const tfidf = new this.TfIdf();
        tfidf.addDocument(text.toLowerCase());

        const keywords = [];
        tfidf.listTerms(0).forEach(item => {
            if (item.term.length > 3 && item.tfidf > 0.5) {
                keywords.push(item.term);
            }
        });

        return keywords.slice(0, 30);
    }

    extractQualifications(text) {
        const qualifications = {
            education: [],
            certifications: [],
            experience: []
        };

        // Education
        const educationPatterns = [
            /\b(Bachelor|Master|PhD|Doctorate|Associate|Degree|BS|BA|MS|MA|MBA)\b/gi,
            /\b(Computer Science|Engineering|Information Technology|IT|Business)\b/gi
        ];

        educationPatterns.forEach(pattern => {
            const matches = text.match(pattern);
            if (matches) {
                matches.forEach(match => {
                    if (!qualifications.education.includes(match)) {
                        qualifications.education.push(match);
                    }
                });
            }
        });

        // Certifications
        const certPattern = /\b(AWS|Azure|Google|PMP|CISSP|CompTIA|Certified|Certification)\s+\w+/gi;
        const certMatches = text.match(certPattern);
        if (certMatches) {
            qualifications.certifications = certMatches;
        }

        // Experience
        const expPattern = /(\d+)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience/gi;
        const expMatches = text.match(expPattern);
        if (expMatches) {
            qualifications.experience = expMatches;
        }

        return qualifications;
    }

    detectExperienceLevel(text) {
        const textLower = text.toLowerCase();
        
        if (textLower.match(/\b(senior|lead|principal|architect|staff)\b/)) {
            return 'Senior';
        } else if (textLower.match(/\b(mid-level|intermediate|3-5 years)\b/)) {
            return 'Mid-Level';
        } else if (textLower.match(/\b(junior|entry-level|graduate|0-2 years)\b/)) {
            return 'Junior';
        }
        
        return 'Not Specified';
    }

    extractJobTitle(text) {
        const firstLine = text.split('\n')[0];
        if (firstLine.length < 100) {
            return firstLine.trim();
        }

        const titlePatterns = [
            /(?:position|role|title)[:\s]+([^\n]+)/i,
            /^([A-Z][A-Za-z\s]+(?:Engineer|Developer|Manager|Designer|Analyst|Specialist))/m
        ];

        for (const pattern of titlePatterns) {
            const match = text.match(pattern);
            if (match) {
                return match[1].trim();
            }
        }

        return 'Position';
    }

    extractTechnologies(text) {
        const techKeywords = [
            'microservices', 'REST', 'GraphQL', 'API', 'cloud', 'serverless',
            'containers', 'docker', 'kubernetes', 'CI/CD', 'devops',
            'machine learning', 'AI', 'data science', 'big data',
            'mobile', 'iOS', 'Android', 'web', 'frontend', 'backend',
            'full-stack', 'database', 'NoSQL', 'distributed systems'
        ];

        const found = [];
        const textLower = text.toLowerCase();
        
        techKeywords.forEach(tech => {
            if (textLower.includes(tech.toLowerCase())) {
                found.push(tech);
            }
        });

        return found;
    }

    extractSoftSkills(text) {
        const softSkillsKeywords = [
            'communication', 'leadership', 'teamwork', 'problem-solving',
            'analytical', 'creative', 'collaborative', 'adaptable',
            'self-motivated', 'detail-oriented', 'time management',
            'critical thinking', 'interpersonal', 'organizational'
        ];

        const found = [];
        const textLower = text.toLowerCase();
        
        softSkillsKeywords.forEach(skill => {
            if (textLower.includes(skill)) {
                found.push(skill);
            }
        });

        return found;
    }

    extractIndustryTerms(text) {
        const doc = compromise(text);
        const terms = new Set();

        // Extract noun phrases as potential industry terms
        doc.nouns().forEach(noun => {
            const term = noun.text();
            if (term.length > 3 && term.split(' ').length <= 3) {
                terms.add(term);
            }
        });

        return Array.from(terms).slice(0, 20);
    }
}

module.exports = JobDescriptionAnalyzer;
