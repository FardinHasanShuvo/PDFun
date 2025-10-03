from flask import Flask, request, jsonify, render_template, send_file
import fitz  # PyMuPDF
import io
import base64
from PIL import Image
import os
import json
from werkzeug.utils import secure_filename
from datetime import datetime

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['TEMP_FOLDER'] = 'temp'

# Ensure directories exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['TEMP_FOLDER'], exist_ok=True)

# Store for active documents and their annotations
active_documents = {}

class PDFProcessor:
    """Handles PDF processing operations."""
    
    @staticmethod
    def get_pdf_info(pdf_path):
        """Get basic information about a PDF."""
        try:
            doc = fitz.open(pdf_path)
            info = {
                'page_count': len(doc),
                'title': doc.metadata.get('title', ''),
                'author': doc.metadata.get('author', ''),
                'subject': doc.metadata.get('subject', ''),
                'creator': doc.metadata.get('creator', ''),
                'producer': doc.metadata.get('producer', ''),
                'creation_date': doc.metadata.get('creationDate', ''),
                'modification_date': doc.metadata.get('modDate', ''),
                'encrypted': doc.is_encrypted,
                'pages': []
            }
            
            # Get page dimensions
            for page_num in range(len(doc)):
                page = doc[page_num]
                rect = page.rect
                info['pages'].append({
                    'page_num': page_num,
                    'width': rect.width,
                    'height': rect.height
                })
            
            doc.close()
            return info
        except Exception as e:
            return {'error': str(e)}
    
    @staticmethod
    def render_page(pdf_path, page_num, zoom=1.0):
        """Render a PDF page as base64 encoded image."""
        try:
            doc = fitz.open(pdf_path)
            if page_num >= len(doc):
                return {'error': 'Page number out of range'}
            
            page = doc[page_num]
            mat = fitz.Matrix(zoom, zoom)
            pix = page.get_pixmap(matrix=mat)
            
            # Convert to base64
            img_data = pix.tobytes("png")
            img_base64 = base64.b64encode(img_data).decode('utf-8')
            
            doc.close()
            return {
                'image': f"data:image/png;base64,{img_base64}",
                'width': pix.width,
                'height': pix.height
            }
        except Exception as e:
            return {'error': str(e)}
    
    @staticmethod
    def extract_text(pdf_path, page_num):
        """Extract text from a PDF page."""
        try:
            doc = fitz.open(pdf_path)
            if page_num >= len(doc):
                return {'error': 'Page number out of range'}
            
            page = doc[page_num]
            text_dict = page.get_text("dict")
            
            # Extract text blocks with positioning
            text_blocks = []
            for block in text_dict["blocks"]:
                if "lines" in block:
                    for line in block["lines"]:
                        for span in line["spans"]:
                            text_blocks.append({
                                'text': span['text'],
                                'bbox': span['bbox'],
                                'font': span['font'],
                                'size': span['size'],
                                'flags': span['flags'],
                                'color': span['color']
                            })
            
            doc.close()
            return {'text_blocks': text_blocks}
        except Exception as e:
            return {'error': str(e)}
    
    @staticmethod
    def add_annotation(pdf_path, page_num, annotation_data):
        """Add annotation to PDF page."""
        try:
            doc = fitz.open(pdf_path)
            if page_num >= len(doc):
                return {'error': 'Page number out of range'}
            
            page = doc[page_num]
            
            # Add different types of annotations
            if annotation_data['type'] == 'highlight':
                # Add highlight annotation
                rect = fitz.Rect(annotation_data['bbox'])
                highlight = page.add_highlight_annot(rect)
                highlight.set_colors({"stroke": annotation_data.get('color', [1, 1, 0])})
                highlight.update()
            
            elif annotation_data['type'] == 'text':
                # Add text annotation
                point = fitz.Point(annotation_data['x'], annotation_data['y'])
                text_annot = page.add_text_annot(point, annotation_data['content'])
                text_annot.set_info(content=annotation_data['content'])
                text_annot.update()
            
            elif annotation_data['type'] == 'rectangle':
                # Add rectangle annotation
                rect = fitz.Rect(annotation_data['bbox'])
                rect_annot = page.add_rect_annot(rect)
                rect_annot.set_colors({"stroke": annotation_data.get('color', [1, 0, 0])})
                rect_annot.update()
            
            # Save the modified PDF
            output_path = os.path.join(app.config['PROCESSED_FOLDER'], f"annotated_{uuid.uuid4().hex}.pdf")
            doc.save(output_path)
            doc.close()
            
            return {'success': True, 'output_path': output_path}
        except Exception as e:
            return {'error': str(e)}

@app.route('/')
def index():
    """Serve the main application page."""
    return render_template('index.html')

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """Upload and process a PDF file."""
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if not file.filename.lower().endswith('.pdf'):
        return jsonify({'error': 'Only PDF files are allowed'}), 400
    
    try:
        # Save uploaded file
        filename = secure_filename(file.filename)
        file_id = str(uuid.uuid4())
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], f"{file_id}_{filename}")
        file.save(file_path)
        
        # Get PDF info
        pdf_info = PDFProcessor.get_pdf_info(file_path)
        if 'error' in pdf_info:
            return jsonify(pdf_info), 400
        
        # Store document info
        active_documents[file_id] = {
            'filename': filename,
            'path': file_path,
            'info': pdf_info,
            'uploaded_at': datetime.now().isoformat()
        }
        
        return jsonify({
            'file_id': file_id,
            'filename': filename,
            'info': pdf_info
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/document/<file_id>/page/<int:page_num>')
def get_page(file_id, page_num):
    """Get a rendered page from the PDF."""
    if file_id not in active_documents:
        return jsonify({'error': 'Document not found'}), 404
    
    zoom = float(request.args.get('zoom', 1.0))
    pdf_path = active_documents[file_id]['path']
    
    result = PDFProcessor.render_page(pdf_path, page_num, zoom)
    if 'error' in result:
        return jsonify(result), 400
    
    return jsonify(result)

@app.route('/api/document/<file_id>/page/<int:page_num>/text')
def get_page_text(file_id, page_num):
    """Get text content from a PDF page."""
    if file_id not in active_documents:
        return jsonify({'error': 'Document not found'}), 404
    
    pdf_path = active_documents[file_id]['path']
    result = PDFProcessor.extract_text(pdf_path, page_num)
    
    if 'error' in result:
        return jsonify(result), 400
    
    return jsonify(result)

@app.route('/api/document/<file_id>/annotate', methods=['POST'])
def add_annotation(file_id):
    """Add annotation to PDF."""
    if file_id not in active_documents:
        return jsonify({'error': 'Document not found'}), 404
    
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No annotation data provided'}), 400
    
    pdf_path = active_documents[file_id]['path']
    result = PDFProcessor.add_annotation(pdf_path, data['page_num'], data)
    
    if 'error' in result:
        return jsonify(result), 400
    
    return jsonify(result)

@app.route('/api/document/<file_id>/download')
def download_document(file_id):
    """Download the processed PDF."""
    if file_id not in active_documents:
        return jsonify({'error': 'Document not found'}), 404
    
    pdf_path = active_documents[file_id]['path']
    filename = active_documents[file_id]['filename']
    
    return send_file(pdf_path, as_attachment=True, download_name=filename)

@app.route('/api/documents')
def list_documents():
    """List all active documents."""
    documents = []
    for file_id, doc_info in active_documents.items():
        documents.append({
            'file_id': file_id,
            'filename': doc_info['filename'],
            'page_count': doc_info['info']['page_count'],
            'uploaded_at': doc_info['uploaded_at']
        })
    
    return jsonify({'documents': documents})

if __name__ == '__main__':
    import os
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_ENV') == 'development'
    app.run(debug=debug, host='0.0.0.0', port=port)