from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from groq import Groq
from dotenv import load_dotenv
import os
import json
import re
from pathlib import Path
from datetime import datetime
from transformers import pipeline
import PyPDF2
from io import BytesIO
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.pdfgen import canvas

app = Flask(__name__)
CORS(app)

# Load environment variables from .env file
env_path = Path(__file__).resolve().parent / '.env'
load_dotenv(dotenv_path=env_path)

# Initialize Groq client
groq_client = None
groq_api_key = os.getenv("GROQ_API_KEY")
if groq_api_key:
    try:
        groq_client = Groq(api_key=groq_api_key)
    except Exception as e:
        print(f"Error initializing Groq client: {e}")

# Initialize ATS scoring model (using sentiment analysis as proxy for quality)
try:
    ats_analyzer = pipeline("text-classification", model="distilbert-base-uncased-finetuned-sst-2-english")
except:
    ats_analyzer = None

def calculate_ats_score(resume_data):
    """Calculate ATS score based on resume completeness and quality"""
    score = 0
    feedback = []
    
    # Check required sections (40 points)
    if resume_data.get('personal_info', {}).get('name'):
        score += 5
    else:
        feedback.append("Missing name")
    
    if resume_data.get('personal_info', {}).get('email'):
        score += 5
        if '@' in resume_data['personal_info']['email']:
            score += 5
        else:
            feedback.append("Invalid email format")
    else:
        feedback.append("Missing email")
    
    if resume_data.get('personal_info', {}).get('phone'):
        score += 5
    else:
        feedback.append("Missing phone number")
    
    if resume_data.get('summary'):
        score += 10
        if len(resume_data['summary']) > 100:
            score += 5
        else:
            feedback.append("Summary too short (should be 100+ characters)")
    else:
        feedback.append("Missing professional summary")
    
    # Check experience section (30 points)
    experience = resume_data.get('experience', [])
    if experience:
        score += 15
        if len(experience) >= 2:
            score += 10
        # Check for quantifiable achievements
        def check_description_for_numbers(desc):
            if isinstance(desc, list):
                desc = ' '.join(desc)
            return bool(re.search(r'\d+', desc or ''))

        has_numbers = any(check_description_for_numbers(exp.get('description')) for exp in experience)
        if has_numbers:
            score += 5
        else:
            feedback.append("Add quantifiable achievements (numbers, percentages)")
    else:
        feedback.append("Missing work experience")
    
    # Check education (15 points)
    education = resume_data.get('education', [])
    if education:
        score += 15
    else:
        feedback.append("Missing education details")
    
    # Check skills (15 points)
    skills = resume_data.get('skills', [])
    if skills:
        score += 10
        if len(skills) >= 5:
            score += 5
        else:
            feedback.append("Add more skills (minimum 5 recommended)")
    else:
        feedback.append("Missing skills section")
    
    # Keyword density check
    all_text = json.dumps(resume_data).lower()
    keywords = ['managed', 'developed', 'created', 'led', 'achieved', 'improved', 'increased']
    keyword_count = sum(1 for kw in keywords if kw in all_text)
    if keyword_count >= 3:
        score += 5
    else:
        feedback.append("Use more action verbs (managed, developed, led, etc.)")
    
    # Format check
    if resume_data.get('personal_info', {}).get('linkedin'):
        score += 5
    
    return {
        'score': min(score, 100),
        'feedback': feedback,
        'grade': 'Excellent' if score >= 90 else 'Good' if score >= 75 else 'Fair' if score >= 60 else 'Needs Improvement'
    }

@app.route('/api/generate-resume', methods=['POST'])
def generate_resume():
    """Generate resume from user prompt using Groq"""
    data = request.json
    prompt = data.get('prompt')
    
    if not prompt:
        return jsonify({'error': 'Prompt is required'}), 400
    
    if not groq_client:
        return jsonify({'error': 'Groq API key is not configured on the server. Please set the GROQ_API_KEY in the .env file.'}), 500
    
    try:
        
        system_prompt = """You are an expert resume writer. Generate a professional, ATS-friendly resume based on the user's input.
        Return the resume data in the following JSON format:
        {
            "personal_info": {
                "name": "Full Name",
                "email": "email@example.com",
                "phone": "+1234567890",
                "location": "City, Country",
                "linkedin": "linkedin.com/in/username",
                "portfolio": "portfolio-url"
            },
            "summary": "Professional summary (2-3 sentences)",
            "experience": [
                {
                    "title": "Job Title",
                    "company": "Company Name",
                    "location": "City, Country",
                    "start_date": "MM/YYYY",
                    "end_date": "MM/YYYY or Present",
                    "description": "Achievement-focused bullet points with quantifiable results"
                }
            ],
            "education": [
                {
                    "degree": "Degree Name",
                    "institution": "University Name",
                    "location": "City, Country",
                    "graduation_date": "MM/YYYY",
                    "gpa": "3.8/4.0"
                }
            ],
            "skills": ["Skill 1", "Skill 2", "Skill 3"],
            "certifications": [
                {
                    "name": "Certification Name",
                    "issuer": "Issuing Organization",
                    "date": "MM/YYYY"
                }
            ],
            "projects": [
                {
                    "name": "Project Name",
                    "description": "Brief description",
                    "technologies": ["Tech 1", "Tech 2"],
                    "link": "project-url"
                }
            ]
        }
        
        Focus on:
        - ATS-friendly formatting
        - Action verbs and quantifiable achievements
        - Relevant keywords for the role
        - Professional tone
        
        Return ONLY the JSON object, no additional text."""
        
        chat_completion = groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            model="llama-3.1-8b-instant",
            temperature=0.7,
            max_tokens=2000
        )
        
        response_text = chat_completion.choices[0].message.content
        print("Groq API Response:", response_text) # Added for debugging
        
        # Extract JSON from response
        # Find the first '{' and last '}' to handle conversational filler
        # This handles markdown code blocks (```json ... ```) implicitly by ignoring surrounding text
        start_idx = response_text.find('{')
        end_idx = response_text.rfind('}')
        
        if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
            json_str = response_text[start_idx:end_idx+1]
            resume_data = json.loads(json_str)
        else:
            resume_data = json.loads(response_text)
        
        # Calculate ATS score
        ats_result = calculate_ats_score(resume_data)
        
        return jsonify({
            'resume_data': resume_data,
            'ats_score': ats_result
        })
        
    except json.JSONDecodeError as e:
        print(f"JSON Decode Error: {e}")
        return jsonify({'error': f'Failed to parse AI response: {str(e)}'}), 500
    except Exception as e:
        print(f"An unexpected error occurred: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/create-resume', methods=['POST'])
def create_resume():
    """Create resume from structured user data"""
    resume_data = request.json
    
    if not resume_data:
        return jsonify({'error': 'Resume data is required'}), 400
    
    try:
        # Validate required fields
        if not resume_data.get('personal_info', {}).get('name'):
            return jsonify({'error': 'Name is required'}), 400
        
        # Calculate ATS score
        ats_result = calculate_ats_score(resume_data)
        
        return jsonify({
            'resume_data': resume_data,
            'ats_score': ats_result,
            'message': 'Resume created successfully'
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/improve-resume', methods=['POST'])
def improve_resume():
    """Improve existing resume using Groq AI"""
    data = request.json
    resume_data = data.get('resume_data')
    focus_area = data.get('focus_area', 'general')
    
    if not resume_data:
        return jsonify({'error': 'Resume data is required'}), 400
    
    if not groq_client:
        return jsonify({'error': 'Groq API key is not configured on the server. Please set the GROQ_API_KEY in the .env file.'}), 500
    
    try:
        
        system_prompt = f"""You are an expert resume consultant. Improve the following resume focusing on {focus_area}.
        
        Guidelines:
        - Make it more ATS-friendly
        - Use strong action verbs
        - Add quantifiable achievements where possible
        - Improve clarity and impact
        - Maintain professional tone
        
        Return the improved resume in the same JSON format as provided.
        Return ONLY the JSON object, no additional text."""
        
        chat_completion = groq_client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Current resume:\n{json.dumps(resume_data, indent=2)}"}
            ],
            model="llama-3.1-8b-instant",
            temperature=0.7,
            max_tokens=2000
        )
        
        response_text = chat_completion.choices[0].message.content
        
        # Extract JSON from response
        start_idx = response_text.find('{')
        end_idx = response_text.rfind('}')
        
        if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
            improved_data = json.loads(response_text[start_idx:end_idx+1])
        else:
            improved_data = json.loads(response_text)
        
        # Calculate new ATS score
        ats_result = calculate_ats_score(improved_data)
        
        return jsonify({
            'resume_data': improved_data,
            'ats_score': ats_result,
            'message': 'Resume improved successfully'
        })
        
    except Exception as e:
        print(f"An unexpected error occurred during improvement: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/analyze-ats', methods=['POST'])
def analyze_ats():
    """Analyze resume for ATS compatibility"""
    resume_data = request.json
    
    if not resume_data:
        return jsonify({'error': 'Resume data is required'}), 400
    
    try:
        ats_result = calculate_ats_score(resume_data)
        
        # Additional detailed analysis
        detailed_analysis = {
            'keyword_analysis': {
                'action_verbs_count': len(re.findall(r'\b(managed|developed|created|led|achieved|improved|increased|designed|implemented|optimized)\b', 
                                                      json.dumps(resume_data).lower())),
                'quantifiable_achievements': len(re.findall(r'\d+[%$]?', json.dumps(resume_data)))
            },
            'section_completeness': {
                'has_summary': bool(resume_data.get('summary')),
                'has_experience': bool(resume_data.get('experience')),
                'has_education': bool(resume_data.get('education')),
                'has_skills': bool(resume_data.get('skills')),
                'has_certifications': bool(resume_data.get('certifications')),
                'has_projects': bool(resume_data.get('projects'))
            },
            'format_check': {
                'email_valid': '@' in resume_data.get('personal_info', {}).get('email', ''),
                'phone_present': bool(resume_data.get('personal_info', {}).get('phone')),
                'linkedin_present': bool(resume_data.get('personal_info', {}).get('linkedin'))
            }
        }
        
        return jsonify({
            'ats_score': ats_result,
            'detailed_analysis': detailed_analysis
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def create_pdf_resume(resume_data):
    """Generate PDF from resume data"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter,
                           rightMargin=0.75*inch, leftMargin=0.75*inch,
                           topMargin=0.75*inch, bottomMargin=0.75*inch)
    
    # Container for PDF elements
    elements = []
    
    # Styles
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#1a1a1a'),
        spaceAfter=6,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    subtitle_style = ParagraphStyle(
        'CustomSubtitle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#666666'),
        spaceAfter=12,
        alignment=TA_CENTER
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor('#1a1a1a'),
        spaceAfter=6,
        spaceBefore=12,
        fontName='Helvetica-Bold',
        borderWidth=0,
        borderColor=colors.HexColor('#333333'),
        borderPadding=0,
        borderRadius=0
    )
    
    subheading_style = ParagraphStyle(
        'CustomSubheading',
        parent=styles['Normal'],
        fontSize=11,
        textColor=colors.HexColor('#1a1a1a'),
        spaceAfter=4,
        fontName='Helvetica-Bold'
    )
    
    normal_style = ParagraphStyle(
        'CustomNormal',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#333333'),
        spaceAfter=6,
        leading=14
    )
    
    # Personal Info
    personal_info = resume_data.get('personal_info', {})
    if personal_info.get('name'):
        elements.append(Paragraph(personal_info['name'], title_style))
    
    contact_parts = []
    if personal_info.get('email'):
        contact_parts.append(personal_info['email'])
    if personal_info.get('phone'):
        contact_parts.append(personal_info['phone'])
    if personal_info.get('location'):
        contact_parts.append(personal_info['location'])
    
    if contact_parts:
        elements.append(Paragraph(' | '.join(contact_parts), subtitle_style))
    
    link_parts = []
    if personal_info.get('linkedin'):
        link_parts.append(f"LinkedIn: {personal_info['linkedin']}")
    if personal_info.get('portfolio'):
        link_parts.append(f"Portfolio: {personal_info['portfolio']}")
    
    if link_parts:
        elements.append(Paragraph(' | '.join(link_parts), subtitle_style))
    
    elements.append(Spacer(1, 0.2*inch))
    
    # Professional Summary
    if resume_data.get('summary'):
        elements.append(Paragraph('PROFESSIONAL SUMMARY', heading_style))
        elements.append(Paragraph(resume_data['summary'], normal_style))
        elements.append(Spacer(1, 0.1*inch))
    
    # Experience
    experience = resume_data.get('experience', [])
    if experience:
        elements.append(Paragraph('WORK EXPERIENCE', heading_style))
        for exp in experience:
            # Job title and company
            title_line = f"<b>{exp.get('title', '')}</b>"
            if exp.get('company'):
                title_line += f" | {exp.get('company', '')}"
            elements.append(Paragraph(title_line, subheading_style))
            
            # Location and dates
            meta_parts = []
            if exp.get('location'):
                meta_parts.append(exp['location'])
            if exp.get('start_date'):
                date_range = exp['start_date']
                if exp.get('end_date'):
                    date_range += f" - {exp['end_date']}"
                meta_parts.append(date_range)
            
            if meta_parts:
                elements.append(Paragraph(' | '.join(meta_parts), normal_style))
            
            # Description
            description = exp.get('description')
            if description:
                if isinstance(description, list):
                    desc_lines = description
                else:
                    desc_lines = description.split('\n')

                for line in desc_lines:
                    if isinstance(line, str) and line.strip():
                        if not line.strip().startswith('•'):
                            line = '• ' + line.strip()
                        elements.append(Paragraph(line, normal_style))
            
            elements.append(Spacer(1, 0.1*inch))
    
    # Education
    education = resume_data.get('education', [])
    if education:
        elements.append(Paragraph('EDUCATION', heading_style))
        for edu in education:
            degree_line = f"<b>{edu.get('degree', '')}</b>"
            if edu.get('institution'):
                degree_line += f" | {edu.get('institution', '')}"
            elements.append(Paragraph(degree_line, subheading_style))
            
            meta_parts = []
            if edu.get('location'):
                meta_parts.append(edu['location'])
            if edu.get('graduation_date'):
                meta_parts.append(edu['graduation_date'])
            if edu.get('gpa'):
                meta_parts.append(f"GPA: {edu['gpa']}")
            
            if meta_parts:
                elements.append(Paragraph(' | '.join(meta_parts), normal_style))
            
            elements.append(Spacer(1, 0.1*inch))
    
    # Skills
    skills = resume_data.get('skills', [])
    if skills:
        elements.append(Paragraph('SKILLS', heading_style))
        skills_text = ' • '.join(skills)
        elements.append(Paragraph(skills_text, normal_style))
        elements.append(Spacer(1, 0.1*inch))
    
    # Certifications
    certifications = resume_data.get('certifications', [])
    if certifications:
        elements.append(Paragraph('CERTIFICATIONS', heading_style))
        for cert in certifications:
            cert_line = f"<b>{cert.get('name', '')}</b>"
            if cert.get('issuer'):
                cert_line += f" | {cert.get('issuer', '')}"
            if cert.get('date'):
                cert_line += f" | {cert.get('date', '')}"
            elements.append(Paragraph(cert_line, normal_style))
        elements.append(Spacer(1, 0.1*inch))
    
    # Projects
    projects = resume_data.get('projects', [])
    if projects:
        elements.append(Paragraph('PROJECTS', heading_style))
        for proj in projects:
            proj_line = f"<b>{proj.get('name', '')}</b>"
            elements.append(Paragraph(proj_line, subheading_style))
            
            if proj.get('description'):
                elements.append(Paragraph(proj['description'], normal_style))
            
            if proj.get('technologies'):
                tech_text = 'Technologies: ' + ', '.join(proj['technologies'])
                elements.append(Paragraph(tech_text, normal_style))
            
            if proj.get('link'):
                elements.append(Paragraph(f"Link: {proj['link']}", normal_style))
            
            elements.append(Spacer(1, 0.1*inch))
    
    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    return buffer

@app.route('/api/download-pdf', methods=['POST'])
def download_pdf():
    """Download resume as PDF"""
    resume_data = request.json
    
    if not resume_data:
        return jsonify({'error': 'Resume data is required'}), 400
    
    try:
        pdf_buffer = create_pdf_resume(resume_data)
        
        # Get name for filename
        name = resume_data.get('personal_info', {}).get('name', 'resume')
        filename = f"{name.replace(' ', '_')}_resume.pdf"
        
        return send_file(
            pdf_buffer,
            mimetype='application/pdf',
            as_attachment=True,
            download_name=filename
        )
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'groq_configured': groq_client is not None
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)