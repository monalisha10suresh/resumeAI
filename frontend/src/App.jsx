import React, { useState } from 'react';
import { FileText, Sparkles, Download, Upload, BarChart3, Settings, Plus, Trash2, Edit2, Save, X } from 'lucide-react';

const App = () => {
  const [activeTab, setActiveTab] = useState('create');
  const [loading, setLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [resumeData, setResumeData] = useState(null);
  const [atsScore, setAtsScore] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  
  // Manual form state
  const [manualData, setManualData] = useState({
    personal_info: {
      name: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      portfolio: ''
    },
    summary: '',
    experience: [],
    education: [],
    skills: [],
    certifications: [],
    projects: []
  });

  const API_BASE = 'http://localhost:5000/api';

  // AI-Powered Generation
  const generateResumeAI = async () => {
    if (!aiPrompt.trim()) {
      alert('Please enter a description for your resume');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/generate-resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt })
      });

      const data = await response.json();
      if (response.ok) {
        setResumeData(data.resume_data);
        setAtsScore(data.ats_score);
        setActiveTab('preview');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      alert('Failed to generate resume. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  // Manual Resume Creation
  const createResumeManual = async () => {
    if (!manualData.personal_info.name.trim()) {
      alert('Please enter at least your name');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/create-resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(manualData)
      });

      const data = await response.json();
      if (response.ok) {
        setResumeData(data.resume_data);
        setAtsScore(data.ats_score);
        setActiveTab('preview');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      alert('Failed to create resume. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  // Improve existing resume
  const improveResume = async () => {
    if (!resumeData) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/improve-resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume_data: resumeData })
      });

      const data = await response.json();
      if (response.ok) {
        setResumeData(data.resume_data);
        setAtsScore(data.ats_score);
        alert('Resume improved successfully!');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      alert('Failed to improve resume.');
    } finally {
      setLoading(false);
    }
  };

  // Analyze ATS
  const analyzeATS = async () => {
    if (!resumeData) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/analyze-ats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resumeData)
      });

      const data = await response.json();
      if (response.ok) {
        setAtsScore(data.ats_score);
        setActiveTab('analyze');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      alert('Failed to analyze resume.');
    } finally {
      setLoading(false);
    }
  };

  const downloadResume = () => {
    if (!resumeData) return;
    
    const dataStr = JSON.stringify(resumeData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = 'resume.json';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const downloadPdf = async () => {
    if (!resumeData) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/download-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resumeData),
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const contentDisposition = response.headers.get('content-disposition');
        let filename = 'resume.pdf';
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="(.+)"/);
            if (filenameMatch && filenameMatch.length > 1) {
                filename = filenameMatch[1];
            }
        }
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } else {
        const errorData = await response.json();
        alert(`Error downloading PDF: ${errorData.error}`);
      }
    } catch (error) {
      alert('Failed to download PDF. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  // Manual form handlers
  const updatePersonalInfo = (field, value) => {
    setManualData(prev => ({
      ...prev,
      personal_info: { ...prev.personal_info, [field]: value }
    }));
  };

  const addExperience = () => {
    setManualData(prev => ({
      ...prev,
      experience: [...prev.experience, {
        title: '',
        company: '',
        location: '',
        start_date: '',
        end_date: '',
        description: ''
      }]
    }));
  };

  const updateExperience = (index, field, value) => {
    setManualData(prev => ({
      ...prev,
      experience: prev.experience.map((exp, i) => 
        i === index ? { ...exp, [field]: value } : exp
      )
    }));
  };

  const removeExperience = (index) => {
    setManualData(prev => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index)
    }));
  };

  const addEducation = () => {
    setManualData(prev => ({
      ...prev,
      education: [...prev.education, {
        degree: '',
        institution: '',
        location: '',
        graduation_date: '',
        gpa: ''
      }]
    }));
  };

  const updateEducation = (index, field, value) => {
    setManualData(prev => ({
      ...prev,
      education: prev.education.map((edu, i) => 
        i === index ? { ...edu, [field]: value } : edu
      )
    }));
  };

  const removeEducation = (index) => {
    setManualData(prev => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index)
    }));
  };

  const addSkill = () => {
    const skill = prompt('Enter skill:');
    if (skill && skill.trim()) {
      setManualData(prev => ({
        ...prev,
        skills: [...prev.skills, skill.trim()]
      }));
    }
  };

  const removeSkill = (index) => {
    setManualData(prev => ({
      ...prev,
      skills: prev.skills.filter((_, i) => i !== index)
    }));
  };

  const getScoreColor = (score) => {
    if (score >= 90) return '#10b981';
    if (score >= 75) return '#3b82f6';
    if (score >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div style={styles.container}>
      <div style={styles.sidebar}>
        <div style={styles.logo}>
          <FileText size={32} color="#6366f1" />
          <h1 style={styles.logoText}>AI Resume Builder</h1>
        </div>

        <nav style={styles.nav}>
          <button
            style={{...styles.navButton, ...(activeTab === 'create' ? styles.navButtonActive : {})}}
            onClick={() => setActiveTab('create')}
          >
            <Edit2 size={20} />
            <span>Manual Create</span>
          </button>
          <button
            style={{...styles.navButton, ...(activeTab === 'generate' ? styles.navButtonActive : {})}}
            onClick={() => setActiveTab('generate')}
          >
            <Sparkles size={20} />
            <span>AI Generate</span>
          </button>
          <button
            style={{...styles.navButton, ...(activeTab === 'preview' ? styles.navButtonActive : {})}}
            onClick={() => { if (resumeData) setActiveTab('preview'); }}
            disabled={!resumeData}
          >
            <FileText size={20} />
            <span>Preview</span>
          </button>
          <button
            style={{...styles.navButton, ...(activeTab === 'analyze' ? styles.navButtonActive : {})}}
            onClick={() => { if (resumeData) setActiveTab('analyze'); }}
            disabled={!resumeData}
          >
            <BarChart3 size={20} />
            <span>ATS Analysis</span>
          </button>
        </nav>

        {atsScore && (
          <div style={styles.scoreCard}>
            <div style={styles.scoreHeader}>ATS Score</div>
            <div style={{...styles.scoreCircle, borderColor: getScoreColor(atsScore.score)}}>
              <span style={{...styles.scoreNumber, color: getScoreColor(atsScore.score)}}>
                {atsScore.score}
              </span>
            </div>
            <div style={styles.scoreGrade}>{atsScore.grade}</div>
          </div>
        )}
      </div>

      <main style={styles.main}>
        {/* Manual Creation Tab */}
        {activeTab === 'create' && (
          <div style={styles.content}>
            <h2 style={styles.heading}>Create Resume Manually</h2>
            
            <div style={styles.card}>
              <h3 style={styles.subheading}>Personal Information</h3>
              <div style={styles.formGrid}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Full Name *</label>
                  <input
                    type="text"
                    style={styles.input}
                    placeholder="John Doe"
                    value={manualData.personal_info.name}
                    onChange={(e) => updatePersonalInfo('name', e.target.value)}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Email *</label>
                  <input
                    type="email"
                    style={styles.input}
                    placeholder="john@example.com"
                    value={manualData.personal_info.email}
                    onChange={(e) => updatePersonalInfo('email', e.target.value)}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Phone</label>
                  <input
                    type="tel"
                    style={styles.input}
                    placeholder="+1 234 567 8900"
                    value={manualData.personal_info.phone}
                    onChange={(e) => updatePersonalInfo('phone', e.target.value)}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Location</label>
                  <input
                    type="text"
                    style={styles.input}
                    placeholder="City, Country"
                    value={manualData.personal_info.location}
                    onChange={(e) => updatePersonalInfo('location', e.target.value)}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>LinkedIn</label>
                  <input
                    type="text"
                    style={styles.input}
                    placeholder="linkedin.com/in/johndoe"
                    value={manualData.personal_info.linkedin}
                    onChange={(e) => updatePersonalInfo('linkedin', e.target.value)}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Portfolio</label>
                  <input
                    type="text"
                    style={styles.input}
                    placeholder="portfolio.com"
                    value={manualData.personal_info.portfolio}
                    onChange={(e) => updatePersonalInfo('portfolio', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div style={styles.card}>
              <h3 style={styles.subheading}>Professional Summary</h3>
              <textarea
                style={styles.textarea}
                placeholder="Write a brief professional summary highlighting your key qualifications and career objectives..."
                value={manualData.summary}
                onChange={(e) => setManualData(prev => ({ ...prev, summary: e.target.value }))}
                rows={4}
              />
            </div>

            <div style={styles.card}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.subheading}>Experience</h3>
                <button style={{...styles.button, ...styles.buttonSmall}} onClick={addExperience}>
                  <Plus size={16} /> Add Experience
                </button>
              </div>
              {manualData.experience.map((exp, idx) => (
                <div key={idx} style={styles.itemCard}>
                  <div style={styles.itemHeader}>
                    <span style={styles.itemNumber}>Experience {idx + 1}</span>
                    <button style={styles.removeButton} onClick={() => removeExperience(idx)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div style={styles.formGrid}>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Job Title</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="Senior Software Engineer"
                        value={exp.title}
                        onChange={(e) => updateExperience(idx, 'title', e.target.value)}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Company</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="Tech Corp"
                        value={exp.company}
                        onChange={(e) => updateExperience(idx, 'company', e.target.value)}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Location</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="San Francisco, CA"
                        value={exp.location}
                        onChange={(e) => updateExperience(idx, 'location', e.target.value)}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Start Date</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="01/2020"
                        value={exp.start_date}
                        onChange={(e) => updateExperience(idx, 'start_date', e.target.value)}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>End Date</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="Present"
                        value={exp.end_date}
                        onChange={(e) => updateExperience(idx, 'end_date', e.target.value)}
                      />
                    </div>
                  </div>
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Description</label>
                    <textarea
                      style={styles.textarea}
                      placeholder="Describe your achievements and responsibilities..."
                      value={exp.description}
                      onChange={(e) => updateExperience(idx, 'description', e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div style={styles.card}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.subheading}>Education</h3>
                <button style={{...styles.button, ...styles.buttonSmall}} onClick={addEducation}>
                  <Plus size={16} /> Add Education
                </button>
              </div>
              {manualData.education.map((edu, idx) => (
                <div key={idx} style={styles.itemCard}>
                  <div style={styles.itemHeader}>
                    <span style={styles.itemNumber}>Education {idx + 1}</span>
                    <button style={styles.removeButton} onClick={() => removeEducation(idx)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div style={styles.formGrid}>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Degree</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="Bachelor of Science in Computer Science"
                        value={edu.degree}
                        onChange={(e) => updateEducation(idx, 'degree', e.target.value)}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Institution</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="University of Technology"
                        value={edu.institution}
                        onChange={(e) => updateEducation(idx, 'institution', e.target.value)}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Location</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="Boston, MA"
                        value={edu.location}
                        onChange={(e) => updateEducation(idx, 'location', e.target.value)}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Graduation Date</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="05/2020"
                        value={edu.graduation_date}
                        onChange={(e) => updateEducation(idx, 'graduation_date', e.target.value)}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>GPA (Optional)</label>
                      <input
                        type="text"
                        style={styles.input}
                        placeholder="3.8/4.0"
                        value={edu.gpa}
                        onChange={(e) => updateEducation(idx, 'gpa', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div style={styles.card}>
              <div style={styles.sectionHeader}>
                <h3 style={styles.subheading}>Skills</h3>
                <button style={{...styles.button, ...styles.buttonSmall}} onClick={addSkill}>
                  <Plus size={16} /> Add Skill
                </button>
              </div>
              <div style={styles.skillsGrid}>
                {manualData.skills.map((skill, idx) => (
                  <div key={idx} style={styles.skillTagEditable}>
                    <span>{skill}</span>
                    <button style={styles.skillRemove} onClick={() => removeSkill(idx)}>
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div style={styles.buttonGroup}>
              <button
                style={{...styles.button, ...styles.buttonPrimary}}
                onClick={createResumeManual}
                disabled={loading}
              >
                {loading ? 'Creating...' : 'Create Resume'}
              </button>
            </div>
          </div>
        )}

        {/* AI Generation Tab */}
        {activeTab === 'generate' && (
          <div style={styles.content}>
            <h2 style={styles.heading}>Generate Resume with AI</h2>
            
            <div style={styles.card}>
              <label style={styles.label}>Describe Your Background</label>
              <textarea
                style={styles.textarea}
                placeholder="Example: I'm a senior software engineer with 5 years of experience in full-stack development, specializing in React, Node.js, and cloud technologies. I've led teams of 5+ developers and improved system performance by 40%. I have a Bachelor's degree in Computer Science from MIT."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                rows={8}
              />
              <p style={styles.hint}>
                💡 Tip: Include your job title, years of experience, key skills, achievements, and education for best results.
              </p>
              <div style={styles.buttonGroup}>
                <button
                  style={{...styles.button, ...styles.buttonPrimary}}
                  onClick={generateResumeAI}
                  disabled={loading}
                >
                  {loading ? 'Generating...' : 'Generate Resume with AI'}
                </button>
              </div>
            </div>

            <div style={styles.infoCard}>
              <h4 style={styles.infoTitle}>How it works</h4>
              <ul style={styles.infoList}>
                <li>Provide a detailed description of your professional background</li>
                <li>AI analyzes your input and creates a structured resume</li>
                <li>Review and edit the generated resume</li>
                <li>Get instant ATS score and recommendations</li>
              </ul>
            </div>
          </div>
        )}

        {/* Preview Tab */}
        {activeTab === 'preview' && resumeData && (
          <div style={styles.content}>
            <div style={styles.previewHeader}>
              <h2 style={styles.heading}>Resume Preview</h2>
              <div style={styles.buttonGroup}>
                <button
                  style={{...styles.button, ...styles.buttonSecondary}}
                  onClick={improveResume}
                  disabled={loading}
                >
                  <Sparkles size={18} />
                  {loading ? 'Improving...' : 'Improve with AI'}
                </button>
                <button
                  style={{...styles.button, ...styles.buttonSecondary}}
                  onClick={analyzeATS}
                  disabled={loading}
                >
                  <BarChart3 size={18} />
                  Analyze ATS
                </button>
                <button
                  style={{...styles.button, ...styles.buttonSecondary}}
                  onClick={downloadResume}
                >
                  <Download size={18} />
                  Download JSON
                </button>
                <button
                  style={{...styles.button, ...styles.buttonPrimary}}
                  onClick={downloadPdf}
                  disabled={loading}
                >
                  <Download size={18} />
                  {loading ? 'Downloading...' : 'Download PDF'}
                </button>
              </div>
            </div>

            <div style={styles.resumePreview}>
              <div style={styles.resumeSection}>
                <div style={styles.resumeHeader}>
                  <h2 style={styles.resumeName}>{resumeData.personal_info?.name}</h2>
                  <div style={styles.resumeContact}>
                    {resumeData.personal_info?.email && <span>{resumeData.personal_info.email}</span>}
                    {resumeData.personal_info?.phone && <span>{resumeData.personal_info.phone}</span>}
                    {resumeData.personal_info?.location && <span>{resumeData.personal_info.location}</span>}
                    {resumeData.personal_info?.linkedin && <span>{resumeData.personal_info.linkedin}</span>}
                  </div>
                </div>
              </div>

              {resumeData.summary && (
                <div style={styles.resumeSection}>
                  <h3 style={styles.sectionTitle}>Professional Summary</h3>
                  <p style={styles.sectionText}>{resumeData.summary}</p>
                </div>
              )}

              {resumeData.experience && resumeData.experience.length > 0 && (
                <div style={styles.resumeSection}>
                  <h3 style={styles.sectionTitle}>Experience</h3>
                  {resumeData.experience.map((exp, idx) => (
                    <div key={idx} style={styles.experienceItem}>
                      <div style={styles.experienceHeader}>
                        <div>
                          <strong style={styles.experienceTitle}>{exp.title}</strong>
                          <div style={styles.experienceCompany}>
                            {exp.company} {exp.location && `• ${exp.location}`}
                          </div>
                        </div>
                        <div style={styles.experienceDate}>
                          {exp.start_date} - {exp.end_date}
                        </div>
                      </div>
                      <p style={styles.sectionText}>{exp.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {resumeData.education && resumeData.education.length > 0 && (
                <div style={styles.resumeSection}>
                  <h3 style={styles.sectionTitle}>Education</h3>
                  {resumeData.education.map((edu, idx) => (
                    <div key={idx} style={styles.educationItem}>
                      <div style={styles.educationHeader}>
                        <strong>{edu.degree}</strong>
                        {edu.gpa && <span style={styles.gpa}>GPA: {edu.gpa}</span>}
                      </div>
                      <div style={styles.educationDetails}>
                        {edu.institution} {edu.location && `• ${edu.location}`} • {edu.graduation_date}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {resumeData.skills && resumeData.skills.length > 0 && (
                <div style={styles.resumeSection}>
                  <h3 style={styles.sectionTitle}>Skills</h3>
                  <div style={styles.skillsGrid}>
                    {resumeData.skills.map((skill, idx) => (
                      <span key={idx} style={styles.skillTag}>{skill}</span>
                    ))}
                  </div>
                </div>
              )}

              {resumeData.certifications && resumeData.certifications.length > 0 && (
                <div style={styles.resumeSection}>
                  <h3 style={styles.sectionTitle}>Certifications</h3>
                  {resumeData.certifications.map((cert, idx) => (
                    <div key={idx} style={styles.certItem}>
                      <strong>{cert.name}</strong>
                      <div style={styles.certDetails}>
                        {cert.issuer} • {cert.date}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {resumeData.projects && resumeData.projects.length > 0 && (
                <div style={styles.resumeSection}>
                  <h3 style={styles.sectionTitle}>Projects</h3>
                  {resumeData.projects.map((project, idx) => (
                    <div key={idx} style={styles.projectItem}>
                      <strong>{project.name}</strong>
                      <p style={styles.sectionText}>{project.description}</p>
                      {project.technologies && (
                        <div style={styles.techTags}>
                          {project.technologies.map((tech, i) => (
                            <span key={i} style={styles.techTag}>{tech}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Analysis Tab */}
        {activeTab === 'analyze' && resumeData && atsScore && (
          <div style={styles.content}>
            <h2 style={styles.heading}>ATS Analysis</h2>
            
            <div style={styles.card}>
              <div style={styles.scoreDisplay}>
                <div>
                  <div style={styles.scoreLabel}>Overall Score</div>
                  <div style={{...styles.scoreLarge, color: getScoreColor(atsScore.score)}}>
                    {atsScore.score}/100
                  </div>
                  <div style={styles.scoreGradeLarge}>{atsScore.grade}</div>
                </div>
              </div>
              <div style={styles.progressBar}>
                <div 
                  style={{
                    ...styles.progressFill, 
                    width: `${atsScore.score}%`,
                    backgroundColor: getScoreColor(atsScore.score)
                  }}
                />
              </div>
            </div>

            {atsScore.feedback && atsScore.feedback.length > 0 && (
              <div style={styles.card}>
                <h3 style={styles.subheading}>📋 Recommendations</h3>
                <ul style={styles.feedbackList}>
                  {atsScore.feedback.map((item, idx) => (
                    <li key={idx} style={styles.feedbackItem}>
                      <span style={styles.feedbackBullet}>•</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div style={styles.card}>
              <h3 style={styles.subheading}>💡 Quick Tips for Better ATS Score</h3>
              <ul style={styles.tipsList}>
                <li>Use action verbs: managed, developed, led, achieved, improved</li>
                <li>Include quantifiable achievements with numbers and percentages</li>
                <li>Maintain consistent formatting throughout your resume</li>
                <li>Add relevant keywords for your target role</li>
                <li>Keep your resume concise and focused (1-2 pages)</li>
                <li>Include all contact information (email, phone, LinkedIn)</li>
                <li>Add a professional summary at the top</li>
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#f9fafb',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  sidebar: {
    width: '280px',
    backgroundColor: '#ffffff',
    borderRight: '1px solid #e5e7eb',
    padding: '2rem 1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem',
    position: 'sticky',
    top: 0,
    height: '100vh',
    overflowY: 'auto',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  logoText: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#111827',
    margin: 0,
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  navButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    border: 'none',
    borderRadius: '0.5rem',
    backgroundColor: 'transparent',
    color: '#6b7280',
    fontSize: '0.95rem',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  navButtonActive: {
    backgroundColor: '#eef2ff',
    color: '#6366f1',
  },
  scoreCard: {
    backgroundColor: '#f9fafb',
    borderRadius: '0.75rem',
    padding: '1.5rem',
    textAlign: 'center',
    marginTop: 'auto',
  },
  scoreHeader: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: '1rem',
  },
  scoreCircle: {
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    border: '6px solid',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 0.75rem',
  },
  scoreNumber: {
    fontSize: '2rem',
    fontWeight: '700',
  },
  scoreGrade: {
    fontSize: '0.95rem',
    fontWeight: '600',
    color: '#374151',
  },
  main: {
    flex: 1,
    overflowY: 'auto',
  },
  content: {
    maxWidth: '900px',
    margin: '0 auto',
    padding: '3rem 2rem',
  },
  heading: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#111827',
    marginBottom: '2rem',
  },
  subheading: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: '#111827',
    marginBottom: '1rem',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '0.75rem',
    padding: '2rem',
    marginBottom: '1.5rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '1.5rem',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '0.5rem',
    fontSize: '0.95rem',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  textarea: {
    padding: '0.75rem',
    border: '1px solid #d1d5db',
    borderRadius: '0.5rem',
    fontSize: '0.95rem',
    outline: 'none',
    resize: 'vertical',
    width: '100%',
    fontFamily: 'inherit',
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  button: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.75rem 1.5rem',
    border: 'none',
    borderRadius: '0.5rem',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  buttonPrimary: {
    backgroundColor: '#6366f1',
    color: '#ffffff',
  },
  buttonSecondary: {
    backgroundColor: '#f3f4f6',
    color: '#374151',
  },
  buttonSmall: {
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
  },
  buttonGroup: {
    display: 'flex',
    gap: '1rem',
    marginTop: '1.5rem',
  },
  itemCard: {
    backgroundColor: '#f9fafb',
    borderRadius: '0.5rem',
    padding: '1.5rem',
    marginBottom: '1rem',
  },
  itemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  itemNumber: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#6366f1',
  },
  removeButton: {
    padding: '0.5rem',
    border: 'none',
    borderRadius: '0.375rem',
    backgroundColor: 'transparent',
    color: '#ef4444',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  },
  skillsGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
    marginTop: '1rem',
  },
  skillTag: {
    padding: '0.5rem 1rem',
    backgroundColor: '#eef2ff',
    color: '#6366f1',
    borderRadius: '0.375rem',
    fontSize: '0.875rem',
    fontWeight: '500',
  },
  skillTagEditable: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 1rem',
    backgroundColor: '#eef2ff',
    color: '#6366f1',
    borderRadius: '0.375rem',
    fontSize: '0.875rem',
    fontWeight: '500',
  },
  skillRemove: {
    padding: '0.25rem',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#6366f1',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  },
  hint: {
    fontSize: '0.875rem',
    color: '#6b7280',
    marginTop: '0.75rem',
  },
  infoCard: {
    backgroundColor: '#f0f9ff',
    borderRadius: '0.75rem',
    padding: '1.5rem',
    border: '1px solid #bae6fd',
  },
  infoTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#0c4a6e',
    marginBottom: '0.75rem',
  },
  infoList: {
    margin: 0,
    paddingLeft: '1.5rem',
    color: '#0c4a6e',
    lineHeight: '1.8',
  },
  previewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '2rem',
    flexWrap: 'wrap',
    gap: '1rem',
  },
  resumePreview: {
    backgroundColor: '#ffffff',
    borderRadius: '0.75rem',
    padding: '3rem',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  resumeSection: {
    marginBottom: '2rem',
  },
  resumeHeader: {
    textAlign: 'center',
    paddingBottom: '1.5rem',
    borderBottom: '2px solid #e5e7eb',
  },
  resumeName: {
    fontSize: '2.5rem',
    fontWeight: '700',
    color: '#111827',
    marginBottom: '0.75rem',
  },
  resumeContact: {
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
    fontSize: '0.95rem',
    color: '#6b7280',
  },
  sectionTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#111827',
    marginBottom: '1rem',
    paddingBottom: '0.5rem',
    borderBottom: '2px solid #6366f1',
  },
  sectionText: {
    fontSize: '0.95rem',
    lineHeight: '1.6',
    color: '#4b5563',
    margin: '0.5rem 0',
  },
  experienceItem: {
    marginBottom: '1.5rem',
  },
  experienceHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '0.5rem',
    gap: '1rem',
  },
  experienceTitle: {
    fontSize: '1.1rem',
    color: '#111827',
  },
  experienceCompany: {
    fontSize: '0.95rem',
    color: '#6b7280',
    marginTop: '0.25rem',
  },
  experienceDate: {
    fontSize: '0.875rem',
    color: '#6b7280',
    whiteSpace: 'nowrap',
  },
  educationItem: {
    marginBottom: '1rem',
  },
  educationHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.25rem',
  },
  educationDetails: {
    fontSize: '0.95rem',
    color: '#6b7280',
  },
  gpa: {
    fontSize: '0.875rem',
    color: '#6366f1',
    fontWeight: '600',
  },
  certItem: {
    marginBottom: '0.75rem',
  },
  certDetails: {
    fontSize: '0.875rem',
    color: '#6b7280',
    marginTop: '0.25rem',
  },
  projectItem: {
    marginBottom: '1.5rem',
  },
  techTags: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginTop: '0.75rem',
  },
  techTag: {
    padding: '0.25rem 0.75rem',
    backgroundColor: '#f3f4f6',
    color: '#374151',
    borderRadius: '0.25rem',
    fontSize: '0.8rem',
  },
  scoreDisplay: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: '2rem',
  },
  scoreLabel: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: '1rem',
    textAlign: 'center',
  },
  scoreLarge: {
    fontSize: '4rem',
    fontWeight: '700',
    textAlign: 'center',
  },
  scoreGradeLarge: {
    fontSize: '1.25rem',
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
    marginTop: '0.5rem',
  },
  progressBar: {
    width: '100%',
    height: '12px',
    backgroundColor: '#e5e7eb',
    borderRadius: '9999px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    transition: 'width 0.5s ease',
    borderRadius: '9999px',
  },
  feedbackList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  feedbackItem: {
    display: 'flex',
    gap: '0.75rem',
    padding: '0.75rem 0',
    fontSize: '0.95rem',
    lineHeight: '1.6',
    color: '#374151',
  },
  feedbackBullet: {
    color: '#6366f1',
    fontWeight: '700',
  },
  tipsList: {
    margin: 0,
    paddingLeft: '1.5rem',
    lineHeight: '1.8',
    color: '#374151',
  },
};

export default App;