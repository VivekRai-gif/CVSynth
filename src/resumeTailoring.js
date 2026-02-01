const natural = require('natural');

class ResumeTailoring {
    constructor() {
        this.tokenizer = new natural.WordTokenizer();
    }

    async tailorResume(resumeData, jobData) {
        // Generate tailored sections
        const tailoredSummary = this.tailorSummary(resumeData.summary, jobData);
        const tailoredSkills = this.tailorSkills(resumeData.skills, jobData);
        const tailoredExperience = this.tailorExperience(resumeData.experience, jobData);
        const optimizedKeywords = this.optimizeKeywords(resumeData, jobData);
        
        // Calculate ATS score
        const atsScore = this.calculateATSScore(resumeData, jobData);
        
        // Generate suggestions
        const suggestions = this.generateSuggestions(resumeData, jobData, atsScore);

        return {
            name: resumeData.name,
            email: resumeData.email,
            phone: resumeData.phone,
            summary: tailoredSummary,
            skills: tailoredSkills,
            experience: tailoredExperience,
            education: resumeData.education,
            certifications: resumeData.certifications,
            projects: resumeData.projects,
            optimizedKeywords,
            atsScore,
            suggestions
        };
    }

    tailorSummary(originalSummary, jobData) {
        if (!originalSummary) {
            return this.generateSummary(jobData);
        }

        let tailored = originalSummary;

        // Add job-specific keywords to summary
        const importantSkills = jobData.skills.slice(0, 5);
        const missingSkills = importantSkills.filter(skill => 
            !originalSummary.toLowerCase().includes(skill.toLowerCase())
        );

        if (missingSkills.length > 0 && tailored.length < 500) {
            tailored += ` Proficient in ${missingSkills.slice(0, 3).join(', ')}.`;
        }

        // Add experience level mention if missing
        if (jobData.experienceLevel !== 'Not Specified' && 
            !tailored.toLowerCase().includes(jobData.experienceLevel.toLowerCase())) {
            tailored = tailored.replace(/\.$/, '') + 
                ` with ${jobData.experienceLevel.toLowerCase()} level expertise.`;
        }

        return tailored;
    }

    generateSummary(jobData) {
        const skillsList = jobData.skills.slice(0, 5).join(', ');
        const level = jobData.experienceLevel !== 'Not Specified' ? 
            jobData.experienceLevel.toLowerCase() : 'experienced';
        
        return `${level.charAt(0).toUpperCase() + level.slice(1)} professional with expertise in ${skillsList}. ` +
               `Proven track record in delivering high-quality solutions and collaborating effectively with cross-functional teams. ` +
               `Passionate about leveraging technology to solve complex business challenges.`;
    }

    tailorSkills(resumeSkills, jobData) {
        const tailoredSkills = new Set(resumeSkills);

        // Prioritize job-required skills
        const jobSkills = [...jobData.skills, ...jobData.technologies];
        const prioritizedSkills = [];

        // First, add matching skills
        jobSkills.forEach(jobSkill => {
            const matching = resumeSkills.find(skill => 
                skill.toLowerCase().includes(jobSkill.toLowerCase()) ||
                jobSkill.toLowerCase().includes(skill.toLowerCase())
            );
            if (matching && !prioritizedSkills.includes(matching)) {
                prioritizedSkills.push(matching);
            }
        });

        // Then add remaining resume skills
        resumeSkills.forEach(skill => {
            if (!prioritizedSkills.includes(skill)) {
                prioritizedSkills.push(skill);
            }
        });

        // Add missing critical skills with a note
        const missingCriticalSkills = jobSkills.slice(0, 10).filter(jobSkill => 
            !resumeSkills.some(skill => 
                skill.toLowerCase().includes(jobSkill.toLowerCase())
            )
        );

        return {
            listed: prioritizedSkills,
            missing: missingCriticalSkills,
            matched: prioritizedSkills.filter(skill =>
                jobSkills.some(js => 
                    skill.toLowerCase().includes(js.toLowerCase()) ||
                    js.toLowerCase().includes(skill.toLowerCase())
                )
            )
        };
    }

    tailorExperience(experience, jobData) {
        if (!experience || experience.length === 0) return experience;

        return experience.map(exp => {
            let tailored = exp;
            let modified = false;

            // Add relevant keywords from job description
            const relevantKeywords = jobData.keywords.slice(0, 10);
            
            relevantKeywords.forEach(keyword => {
                if (!exp.toLowerCase().includes(keyword.toLowerCase())) {
                    // Don't modify, just flag for suggestion
                    modified = true;
                }
            });

            return {
                original: exp,
                text: tailored,
                relevantKeywords: relevantKeywords.filter(kw => 
                    exp.toLowerCase().includes(kw.toLowerCase())
                )
            };
        });
    }

    optimizeKeywords(resumeData, jobData) {
        const resumeText = [
            resumeData.summary,
            resumeData.skills.join(' '),
            resumeData.experience.join(' ')
        ].join(' ').toLowerCase();

        const jobKeywords = [
            ...jobData.keywords,
            ...jobData.skills,
            ...jobData.technologies
        ];

        const present = [];
        const missing = [];

        jobKeywords.forEach(keyword => {
            if (resumeText.includes(keyword.toLowerCase())) {
                present.push(keyword);
            } else {
                missing.push(keyword);
            }
        });

        return {
            present: [...new Set(present)],
            missing: [...new Set(missing)].slice(0, 15),
            coverage: (present.length / jobKeywords.length * 100).toFixed(1)
        };
    }

    calculateMatchScore(resumeData, jobData) {
        let totalScore = 0;
        let maxScore = 100;

        // Skills matching (40 points)
        const skillsMatch = this.calculateSkillsMatch(resumeData.skills, jobData.skills);
        totalScore += skillsMatch * 40;

        // Keywords presence (30 points)
        const keywordMatch = this.calculateKeywordMatch(resumeData, jobData.keywords);
        totalScore += keywordMatch * 30;

        // Experience relevance (20 points)
        const experienceMatch = this.calculateExperienceMatch(resumeData, jobData);
        totalScore += experienceMatch * 20;

        // Education match (10 points)
        const educationMatch = this.calculateEducationMatch(resumeData.education, jobData.qualifications.education);
        totalScore += educationMatch * 10;

        return {
            overall: Math.round(totalScore),
            breakdown: {
                skills: Math.round(skillsMatch * 100),
                keywords: Math.round(keywordMatch * 100),
                experience: Math.round(experienceMatch * 100),
                education: Math.round(educationMatch * 100)
            }
        };
    }

    calculateSkillsMatch(resumeSkills, jobSkills) {
        if (!jobSkills || jobSkills.length === 0) return 0.5;

        let matches = 0;
        jobSkills.forEach(jobSkill => {
            const found = resumeSkills.some(resumeSkill =>
                resumeSkill.toLowerCase().includes(jobSkill.toLowerCase()) ||
                jobSkill.toLowerCase().includes(resumeSkill.toLowerCase())
            );
            if (found) matches++;
        });

        return Math.min(matches / jobSkills.length, 1);
    }

    calculateKeywordMatch(resumeData, keywords) {
        const resumeText = [
            resumeData.summary,
            resumeData.skills.join(' '),
            resumeData.experience.join(' ')
        ].join(' ').toLowerCase();

        let matches = 0;
        keywords.forEach(keyword => {
            if (resumeText.includes(keyword.toLowerCase())) {
                matches++;
            }
        });

        return keywords.length > 0 ? Math.min(matches / keywords.length, 1) : 0.5;
    }

    calculateExperienceMatch(resumeData, jobData) {
        const experienceText = resumeData.experience.join(' ').toLowerCase();
        const jobText = jobData.fullText.toLowerCase();

        // Check for industry terms
        let relevanceScore = 0;
        const sampleTerms = jobData.industryTerms.slice(0, 10);
        
        sampleTerms.forEach(term => {
            if (experienceText.includes(term.toLowerCase())) {
                relevanceScore += 1;
            }
        });

        return Math.min(relevanceScore / Math.max(sampleTerms.length, 1), 1);
    }

    calculateEducationMatch(resumeEducation, jobEducation) {
        if (!jobEducation || jobEducation.length === 0) return 0.8;
        if (!resumeEducation || resumeEducation.length === 0) return 0.3;

        const resumeText = resumeEducation.join(' ').toLowerCase();
        let matches = 0;

        jobEducation.forEach(requirement => {
            if (resumeText.includes(requirement.toLowerCase())) {
                matches++;
            }
        });

        return Math.min(matches / jobEducation.length + 0.3, 1);
    }

    calculateATSScore(resumeData, jobData) {
        let score = 0;
        const checks = [];

        // Check 1: Keywords density (20 points)
        const keywordCoverage = this.optimizeKeywords(resumeData, jobData).coverage;
        const keywordScore = Math.min(parseFloat(keywordCoverage) / 100 * 20, 20);
        score += keywordScore;
        checks.push({
            name: 'Keyword Coverage',
            score: Math.round(keywordScore),
            max: 20,
            passed: keywordScore >= 12
        });

        // Check 2: Skills matching (25 points)
        const skillsScore = this.calculateSkillsMatch(resumeData.skills, jobData.skills) * 25;
        score += skillsScore;
        checks.push({
            name: 'Skills Match',
            score: Math.round(skillsScore),
            max: 25,
            passed: skillsScore >= 15
        });

        // Check 3: Format compatibility (15 points)
        const formatScore = this.checkATSFormat(resumeData);
        score += formatScore;
        checks.push({
            name: 'ATS-Friendly Format',
            score: Math.round(formatScore),
            max: 15,
            passed: formatScore >= 10
        });

        // Check 4: Standard sections present (15 points)
        const sectionsScore = this.checkStandardSections(resumeData);
        score += sectionsScore;
        checks.push({
            name: 'Standard Sections',
            score: Math.round(sectionsScore),
            max: 15,
            passed: sectionsScore >= 10
        });

        // Check 5: Action verbs and quantifiable achievements (15 points)
        const contentScore = this.checkContentQuality(resumeData);
        score += contentScore;
        checks.push({
            name: 'Content Quality',
            score: Math.round(contentScore),
            max: 15,
            passed: contentScore >= 8
        });

        // Check 6: Length appropriateness (10 points)
        const lengthScore = this.checkLength(resumeData);
        score += lengthScore;
        checks.push({
            name: 'Resume Length',
            score: Math.round(lengthScore),
            max: 10,
            passed: lengthScore >= 6
        });

        return {
            overall: Math.round(score),
            checks,
            grade: this.getGrade(score)
        };
    }

    checkATSFormat(resumeData) {
        let score = 15;

        // Basic format checks
        const hasContact = resumeData.email && resumeData.phone;
        if (!hasContact) score -= 5;

        const hasName = resumeData.name && resumeData.name !== 'Candidate';
        if (!hasName) score -= 3;

        return Math.max(score, 0);
    }

    checkStandardSections(resumeData) {
        let score = 0;
        const sections = [
            { name: 'Contact Info', present: resumeData.email || resumeData.phone, points: 2 },
            { name: 'Summary', present: resumeData.summary, points: 3 },
            { name: 'Skills', present: resumeData.skills.length > 0, points: 4 },
            { name: 'Experience', present: resumeData.experience.length > 0, points: 4 },
            { name: 'Education', present: resumeData.education.length > 0, points: 2 }
        ];

        sections.forEach(section => {
            if (section.present) score += section.points;
        });

        return score;
    }

    checkContentQuality(resumeData) {
        let score = 0;
        const experienceText = resumeData.experience.join(' ');

        // Check for action verbs
        const actionVerbs = [
            'developed', 'created', 'managed', 'led', 'implemented',
            'designed', 'built', 'improved', 'increased', 'reduced',
            'achieved', 'delivered', 'launched', 'optimized', 'coordinated'
        ];

        let verbCount = 0;
        actionVerbs.forEach(verb => {
            if (experienceText.toLowerCase().includes(verb)) verbCount++;
        });

        score += Math.min(verbCount * 2, 8);

        // Check for quantifiable achievements
        const hasNumbers = /\d+%|\d+\+|(\$\d+)|(\d+ (users|customers|projects|team))/.test(experienceText);
        if (hasNumbers) score += 7;

        return Math.min(score, 15);
    }

    checkLength(resumeData) {
        const totalLength = [
            resumeData.summary,
            resumeData.skills.join(' '),
            resumeData.experience.join(' '),
            resumeData.education.join(' ')
        ].join(' ').length;

        // Ideal: 3000-6000 characters
        if (totalLength >= 3000 && totalLength <= 6000) return 10;
        if (totalLength >= 2000 && totalLength <= 8000) return 7;
        if (totalLength >= 1000) return 5;
        return 2;
    }

    getGrade(score) {
        if (score >= 90) return 'A';
        if (score >= 80) return 'B';
        if (score >= 70) return 'C';
        if (score >= 60) return 'D';
        return 'F';
    }

    generateSuggestions(resumeData, jobData, atsScore) {
        const suggestions = [];

        // Keyword suggestions
        const keywordOpt = this.optimizeKeywords(resumeData, jobData);
        if (parseFloat(keywordOpt.coverage) < 60) {
            suggestions.push({
                type: 'critical',
                category: 'Keywords',
                message: `Your resume only covers ${keywordOpt.coverage}% of job keywords. Add these missing keywords: ${keywordOpt.missing.slice(0, 5).join(', ')}`
            });
        }

        // Skills suggestions
        const tailoredSkills = this.tailorSkills(resumeData.skills, jobData);
        if (tailoredSkills.missing.length > 0) {
            suggestions.push({
                type: 'high',
                category: 'Skills',
                message: `Consider adding these relevant skills if you have them: ${tailoredSkills.missing.slice(0, 5).join(', ')}`
            });
        }

        // ATS format suggestions
        atsScore.checks.forEach(check => {
            if (!check.passed) {
                suggestions.push({
                    type: 'medium',
                    category: 'ATS Optimization',
                    message: `Improve ${check.name}: Currently scored ${check.score}/${check.max}`
                });
            }
        });

        // Summary suggestions
        if (!resumeData.summary || resumeData.summary.length < 100) {
            suggestions.push({
                type: 'high',
                category: 'Summary',
                message: 'Add a compelling professional summary that highlights your match for this role'
            });
        }

        // Quantifiable achievements
        const experienceText = resumeData.experience.join(' ');
        const hasMetrics = /\d+%|\d+\+|(\$\d+)/.test(experienceText);
        if (!hasMetrics) {
            suggestions.push({
                type: 'medium',
                category: 'Experience',
                message: 'Add quantifiable achievements (numbers, percentages, metrics) to demonstrate impact'
            });
        }

        return suggestions;
    }
}

module.exports = ResumeTailoring;
