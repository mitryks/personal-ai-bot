import os
import json
from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from dotenv import load_dotenv
from openai import OpenAI

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app, origins="*", allow_headers=["Content-Type"], methods=["GET", "POST", "OPTIONS"])

# Intercept ALL preflight OPTIONS requests before the rate limiter or route
# handlers can touch them. Browsers require a 2xx response to the preflight
# or they block the actual POST — this guarantees that.
@app.before_request
def handle_preflight():
    if request.method == "OPTIONS":
        response = make_response()
        response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        response.headers["Access-Control-Max-Age"] = "3600"
        return response, 200

# Rate limiting: 30 requests per minute per IP
limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=[],
    storage_uri="memory://"
)

# Initialize OpenAI client
api_key = os.environ.get("OPENAI_API_KEY")
if not api_key:
    raise RuntimeError("OPENAI_API_KEY environment variable is not set.")
client = OpenAI(api_key=api_key)

# Load knowledge base files on startup
try:
    with open('profile.json', 'r') as f:
        profile_data = json.load(f)
    profile_text = json.dumps(profile_data, indent=2)
except Exception as e:
    print(f"Error loading profile.json: {e}")
    profile_text = "{}"

try:
    with open('system_prompt.txt', 'r') as f:
        system_prompt = f.read()
except Exception as e:
    print(f"Error loading system_prompt.txt: {e}")
    system_prompt = "You are a helpful assistant."

# Combine the system instructions with the profile context
full_system_instruction = f"{system_prompt}\n\n--- PROFILE DATA ---\n{profile_text}"

@app.route('/api/chat', methods=['POST'])
@limiter.limit("20 per minute")
def chat():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Missing request body.'}), 400

        # Support both conversation history (messages[]) and legacy single question
        history = data.get('messages', [])
        question = data.get('question')

        if not history and not question:
            return jsonify({'error': 'Missing "messages" or "question" in request body.'}), 400

        # Build messages array: system prompt + conversation history
        api_messages = [{"role": "system", "content": full_system_instruction}]

        if history:
            # Validate and forward the conversation history
            for msg in history:
                if msg.get('role') in ('user', 'assistant') and msg.get('content'):
                    api_messages.append({"role": msg['role'], "content": msg['content']})
        else:
            # Legacy single-question fallback
            api_messages.append({"role": "user", "content": question})

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=api_messages,
            temperature=0.1,
            max_tokens=500
        )

        answer = response.choices[0].message.content
        return jsonify({'answer': answer})

    except Exception as e:
        print(f"Error processing request: {e}")
        return jsonify({'error': 'An internal error occurred.'}), 500

if __name__ == '__main__':
    # Start the Flask app (use a production WSGI server like Gunicorn for deployment)
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', 3000)), debug=True)
