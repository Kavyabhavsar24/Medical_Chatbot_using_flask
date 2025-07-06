from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import os
import json
from datetime import datetime
import random
import re

app = Flask(__name__)
app.secret_key = 'vaidyamitra_secret_key_2024'

# Database initialization
def init_db():
    conn = sqlite3.connect('vaidyamitra.db')
    cursor = conn.cursor()
    
    # Users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            is_premium INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Doctors table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS doctors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            specialty TEXT NOT NULL,
            location TEXT NOT NULL,
            contact TEXT,
            rating REAL DEFAULT 0.0,
            image_url TEXT,
            consultation_fee INTEGER
        )
    ''')
    
    # Government schemes table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS govt_schemes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            eligibility TEXT,
            benefits TEXT,
            application_process TEXT,
            website_url TEXT
        )
    ''')
    
    # Chat history table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS chat_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            message TEXT NOT NULL,
            response TEXT NOT NULL,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # Insert sample data if tables are empty
    cursor.execute('SELECT COUNT(*) FROM doctors')
    if cursor.fetchone()[0] == 0:
        doctors_data = [
            ('Dr. Rajesh Sharma', 'Cardiologist', 'Mumbai', '+91-9876543210', 4.8, '/static/images/doctor1.jpg', 800),
            ('Dr. Priya Patel', 'Gynecologist', 'Delhi', '+91-9876543211', 4.7, '/static/images/doctor2.jpg', 700),
            ('Dr. Amit Singh', 'General Medicine', 'Bangalore', '+91-9876543212', 4.6, '/static/images/doctor3.jpg', 500),
            ('Dr. Sunita Gupta', 'Pediatrician', 'Chennai', '+91-9876543213', 4.9, '/static/images/doctor4.jpg', 600),
            ('Dr. Vikram Mehta', 'Orthopedic', 'Kolkata', '+91-9876543214', 4.5, '/static/images/doctor5.jpg', 900),
            ('Dr. Kavita Rao', 'Dermatologist', 'Hyderabad', '+91-9876543215', 4.7, '/static/images/doctor6.jpg', 650)
        ]
        cursor.executemany('INSERT INTO doctors (name, specialty, location, contact, rating, image_url, consultation_fee) VALUES (?, ?, ?, ?, ?, ?, ?)', doctors_data)
    
    cursor.execute('SELECT COUNT(*) FROM govt_schemes')
    if cursor.fetchone()[0] == 0:
        schemes_data = [
            ('Ayushman Bharat', 'Provides health insurance coverage of up to ₹5 lakh per family per year', 'Economically weaker sections', 'Free healthcare, cashless treatment', 'Apply through Common Service Centers', 'https://pmjay.gov.in/'),
            ('Pradhan Mantri Suraksha Bima Yojana', 'Accident insurance scheme', 'All bank account holders aged 18-70', '₹2 lakh accidental death coverage', 'Through participating banks', 'https://www.jansuraksha.gov.in/'),
            ('Pradhan Mantri Jeevan Jyoti Bima Yojana', 'Life insurance scheme', 'All bank account holders aged 18-50', '₹2 lakh life coverage', 'Auto-debit through bank account', 'https://www.jansuraksha.gov.in/'),
            ('National Health Mission', 'Provides healthcare services in rural and urban areas', 'All citizens', 'Free treatment, maternal health services', 'Through government hospitals', 'https://nhm.gov.in/'),
            ('CGHS (Central Government Health Scheme)', 'Healthcare scheme for central government employees', 'Central govt employees and pensioners', 'Cashless treatment', 'Through CGHS dispensaries', 'https://cghs.gov.in/'),
            ('Employee State Insurance Scheme', 'Medical care and cash benefits to employees', 'Employees earning up to ₹25,000', 'Medical treatment, cash benefits', 'Through employers', 'https://www.esic.in/')
        ]
        cursor.executemany('INSERT INTO govt_schemes (name, description, eligibility, benefits, application_process, website_url) VALUES (?, ?, ?, ?, ?, ?)', schemes_data)
    
    conn.commit()
    conn.close()

# Enhanced Medical Chatbot
class VaidyamitraChatbot:
    def __init__(self):
        self.conditions = {
            'fever': {
                'medications': {
                    'paracetamol': {
                        'dosage': '500mg every 6 hours',
                        'link': 'https://www.onebharatpharmacy.com/product/product_details/911/paracip-500-tablet'
                    }
                },
                'home_remedies': 'Drink tulsi tea, ginger water, and rest. Apply wet cloth on forehead.',
                'ayurvedic': 'Take Sudarshan churna with warm water. Use turmeric milk before sleep.',
                'precautions': 'Stay hydrated, take rest, avoid cold beverages.',
                'diet': 'Eat light food, drink plenty of fluids, avoid spicy and fried foods.',
                'if_not_working': 'If symptoms persist or worsen (e.g., high fever, trouble breathing), consult a doctor.'
            },
            'headache': {
                'medications': {
                    'ibuprofen': {
                        'dosage': '400mg every 8 hours',
                        'link': 'https://www.google.com/search?q=ibuprofen'
                    }
                },
                'home_remedies': 'Apply peppermint oil on temples, drink adequate water, and rest in dark room.',
                'ayurvedic': 'Massage with warm sesame oil. Take Brahmi and Shankhpushpi powder.',
                'precautions': 'Avoid bright light, rest in a quiet environment.',
                'diet': 'Stay hydrated, avoid caffeine and processed foods.',
                'if_not_working': 'If the headache becomes severe or persists, consult a doctor.'
            },
            'cold': {
                'medications': {
                    'antihistamine': {
                        'dosage': '10mg once daily',
                        'link': 'https://www.google.com/search?q=antihistamine'
                    }
                },
                'home_remedies': 'Steam inhalation with eucalyptus oil, warm salt water gargling.',
                'ayurvedic': 'Chyawanprash twice daily. Drink ginger-honey-lemon tea.',
                'precautions': 'Keep warm, avoid cold drinks, stay hydrated.',
                'diet': 'Drink warm fluids, eat light soups, avoid dairy products.',
                'if_not_working': 'If the cold persists for more than 10 days or symptoms worsen, consult a doctor.'
            },
            'cough': {
                'medications': {
                    'cough syrup': {
                        'dosage': 'Take 5ml 2-3 times daily',
                        'link': 'https://www.google.com/search?q=cough+syrup'
                    }
                },
                'home_remedies': 'Honey with warm water, ginger tea, steam inhalation.',
                'ayurvedic': 'Sitopladi churna with honey. Drink turmeric milk with black pepper.',
                'precautions': 'Avoid cold air, drink warm fluids, avoid smoking.',
                'diet': 'Consume warm soups and teas, avoid cold beverages, stay hydrated.',
                'if_not_working': 'If the cough lasts more than 3 weeks or worsens, consult a doctor.'
            },
            'stomach pain': {
                'medications': {
                    'antacid': {
                        'dosage': 'as per need',
                        'link': 'https://www.google.com/search?q=antacid'
                    }
                },
                'home_remedies': 'Drink warm water with cumin seeds, gentle stomach massage.',
                'ayurvedic': 'Take Hingwashtak churna. Drink buttermilk with roasted cumin.',
                'precautions': 'Avoid spicy, oily, and acidic foods, eat smaller meals.',
                'diet': 'Eat light and bland foods, avoid fried and fatty foods.',
                'if_not_working': 'If stomach pain persists or worsens, especially with vomiting or fever, consult a doctor.'
            },
            'anxiety': {
                'medications': {
                    'alprazolam': {
                        'dosage': '0.25-0.5mg once or twice daily',
                        'link': 'https://www.secondmedic.com/app/view-product/alprax-025-tablet'
                    }
                },
                'home_remedies': 'Deep breathing exercises, meditation, chamomile tea.',
                'ayurvedic': 'Brahmi powder with milk. Practice pranayama and yoga.',
                'precautions': 'Practice deep breathing, avoid caffeine, engage in relaxing activities.',
                'diet': 'Maintain balanced diet, avoid alcohol and caffeine, include omega-3 rich foods.',
                'if_not_working': 'If symptoms persist or worsen, consult a mental health professional.'
            }
        }
        
        self.general_responses = [
            "I'm here to help you with your health concerns. Please describe your symptoms.",
            "Welcome to Vaidyamitra! How can I assist you with your healthcare needs today?",
            "I can help with health advice, home remedies, and Ayurvedic treatments. What's bothering you?",
            "Please tell me about your symptoms, and I'll provide appropriate guidance.",
            "I'm your healthcare assistant. How are you feeling today?"
        ]
    
    def analyze_query(self, query):
        query = query.lower().strip()
        
        # Greetings
        if any(word in query for word in ['hello', 'hi', 'hey', 'namaste', 'namaskar']):
            return {
                'type': 'greeting',
                'response': random.choice(self.general_responses)
            }
        
        # Find matching conditions
        detected_conditions = []
        for condition in self.conditions:
            if condition in query or any(synonym in query for synonym in self.get_synonyms(condition)):
                detected_conditions.append(condition)
        
        if detected_conditions:
            return self.get_medical_advice(detected_conditions, query)
        else:
            return {
                'type': 'general',
                'response': "I understand you need medical guidance. Could you please describe your specific symptoms? For example: fever, headache, cough, cold, stomach pain, etc."
            }
    
    def get_synonyms(self, condition):
        synonyms = {
            'fever': ['temperature', 'heat', 'hot', 'bukhar'],
            'headache': ['head pain', 'migraine', 'sir dard'],
            'cold': ['running nose', 'congestion', 'sardi'],
            'cough': ['khansi', 'throat'],
            'stomach pain': ['stomach ache', 'pet dard', 'abdominal pain'],
            'anxiety': ['stress', 'tension', 'worry', 'chinta']
        }
        return synonyms.get(condition, [])
    
    def get_medical_advice(self, conditions, query):
        advice = {
            'type': 'medical_advice',
            'conditions': conditions,
            'medications': {},
            'home_remedies': [],
            'ayurvedic': [],
            'precautions': [],
            'diet': [],
            'if_not_working': []
        }
        
        # Check if user specifically asks for home remedies or ayurvedic
        wants_home_remedies = any(word in query for word in ['home remedy', 'natural', 'gharelu', 'desi'])
        wants_ayurvedic = any(word in query for word in ['ayurvedic', 'ayurveda', 'herbal', 'traditional'])
        
        for condition in conditions:
            condition_info = self.conditions[condition]
            
            # Add medications
            for med, info in condition_info['medications'].items():
                advice['medications'][med] = info
            
            # Add other advice
            if wants_home_remedies or 'home_remedies' in condition_info:
                advice['home_remedies'].append(condition_info.get('home_remedies', ''))
            
            if wants_ayurvedic or 'ayurvedic' in condition_info:
                advice['ayurvedic'].append(condition_info.get('ayurvedic', ''))
            
            advice['precautions'].append(condition_info['precautions'])
            advice['diet'].append(condition_info['diet'])
            advice['if_not_working'].append(condition_info['if_not_working'])
        
        return advice

# Helper functions
def get_db_connection():
    conn = sqlite3.connect('vaidyamitra.db')
    conn.row_factory = sqlite3.Row
    return conn

def is_logged_in():
    return 'user_id' in session

def is_premium_user():
    if not is_logged_in():
        return False
    conn = get_db_connection()
    user = conn.execute('SELECT is_premium FROM users WHERE id = ?', (session['user_id'],)).fetchone()
    conn.close()
    return user['is_premium'] == 1 if user else False

# Routes
@app.route('/')
def index():
    return render_template('index.html', logged_in=is_logged_in(), premium=is_premium_user())

@app.route('/about')
def about():
    return render_template('about.html', logged_in=is_logged_in(), premium=is_premium_user())

@app.route('/services')
def services():
    return render_template('services.html', logged_in=is_logged_in(), premium=is_premium_user())

@app.route('/doctors')
def doctors():
    conn = get_db_connection()
    doctors_list = conn.execute('SELECT * FROM doctors ORDER BY rating DESC').fetchall()
    conn.close()
    return render_template('doctors.html', doctors=doctors_list, logged_in=is_logged_in(), premium=is_premium_user())

@app.route('/govt-schemes')
def govt_schemes():
    conn = get_db_connection()
    schemes = conn.execute('SELECT * FROM govt_schemes').fetchall()
    conn.close()
    return render_template('govt_schemes.html', schemes=schemes, logged_in=is_logged_in(), premium=is_premium_user())

@app.route('/contact')
def contact():
    return render_template('contact.html', logged_in=is_logged_in(), premium=is_premium_user())

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        
        conn = get_db_connection()
        user = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
        conn.close()
        
        if user and check_password_hash(user['password_hash'], password):
            session['user_id'] = user['id']
            session['username'] = user['username']
            session['is_premium'] = user['is_premium']
            flash('Login successful! Welcome to Vaidyamitra.', 'success')
            return redirect(url_for('index'))
        else:
            flash('Invalid username or password.', 'error')
    
    return render_template('auth.html', action='login')

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        username = request.form['username']
        email = request.form['email']
        password = request.form['password']
        password_hash = generate_password_hash(password)
        
        conn = get_db_connection()
        try:
            conn.execute('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
                        (username, email, password_hash))
            conn.commit()
            flash('Account created successfully! Please login.', 'success')
            return redirect(url_for('login'))
        except sqlite3.IntegrityError:
            flash('Username or email already exists.', 'error')
        finally:
            conn.close()
    
    return render_template('auth.html', action='signup')

@app.route('/logout')
def logout():
    session.clear()
    flash('You have been logged out successfully.', 'info')
    return redirect(url_for('index'))

@app.route('/upgrade-premium')
def upgrade_premium():
    if not is_logged_in():
        return redirect(url_for('login'))
    
    conn = get_db_connection()
    conn.execute('UPDATE users SET is_premium = 1 WHERE id = ?', (session['user_id'],))
    conn.commit()
    conn.close()
    
    session['is_premium'] = 1
    flash('Congratulations! You are now a premium member.', 'success')
    return redirect(url_for('index'))

@app.route('/api/chat', methods=['POST'])
def chat_api():
    data = request.get_json()
    message = data.get('message', '').strip()
    
    if not message:
        return jsonify({'error': 'Message cannot be empty'}), 400
    
    chatbot = VaidyamitraChatbot()
    response = chatbot.analyze_query(message)
    
    # Save chat history if user is logged in
    if is_logged_in():
        conn = get_db_connection()
        conn.execute('INSERT INTO chat_history (user_id, message, response) VALUES (?, ?, ?)',
                    (session['user_id'], message, json.dumps(response)))
        conn.commit()
        conn.close()
    
    return jsonify(response)

@app.route('/api/chat-history')
def chat_history():
    if not is_logged_in():
        return jsonify({'error': 'Login required'}), 401
    
    conn = get_db_connection()
    history = conn.execute(
        'SELECT message, response, timestamp FROM chat_history WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20',
        (session['user_id'],)
    ).fetchall()
    conn.close()
    
    return jsonify([{
        'message': row['message'],
        'response': json.loads(row['response']),
        'timestamp': row['timestamp']
    } for row in history])

@app.route('/api/voice-response', methods=['POST'])
def voice_response():
    """Generate voice response for premium users"""
    if not is_premium_user():
        return jsonify({'error': 'Premium subscription required for voice features'}), 403
    
    data = request.get_json()
    text = data.get('text', '')
    
    # Here you would integrate with a text-to-speech service
    # For now, returning success response
    return jsonify({'success': True, 'message': 'Voice response generated'})

@app.route('/contact-form', methods=['POST'])
def contact_form():
    name = request.form['name']
    email = request.form['email']
    phone = request.form['phone']
    message = request.form['message']
    
    # Here you would typically save to database or send email
    flash('Thank you for your message! We will get back to you soon.', 'success')
    return redirect(url_for('contact'))

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=8080, debug=True)