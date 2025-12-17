from flask import Flask, request, jsonify
from pix2tex.cli import LatexOCR
from PIL import Image
import io
import base64

app = Flask(__name__)
# Load model once at startup
print("Loading Model...")
model = LatexOCR()
print("Model Ready!")

@app.route('/ocr', methods=['POST'])
def ocr():
    try:
        data = request.get_json()
        if not data or 'image' not in data:
            return jsonify({"error": "No image data"}), 400
            
        # 1. Get the base64 string
        image_data = data['image']
        
        # 2. Decode it
        img_bytes = base64.b64decode(image_data)
        img = Image.open(io.BytesIO(img_bytes))
        
        # 3. Run OCR
        latex_code = model(img)
        return jsonify({"latex": latex_code})
        
    except Exception as e:
        print(f"Error: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5001)
