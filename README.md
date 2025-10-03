# PDF Editor Pro - Web Edition

A modern, web-based PDF editor that brings the power of desktop PDF editing to your browser. Built with Flask backend and vanilla JavaScript frontend, featuring a sleek dark theme interface.

## Features

### 📄 PDF Management
- **Drag & Drop Upload**: Simply drag PDF files into the browser
- **Multi-document Support**: Work with multiple PDFs simultaneously
- **File Size Limit**: Supports files up to 16MB
- **Document List**: Keep track of all loaded documents

### ✏️ Editing Tools
- **Text Annotations**: Add custom text annotations anywhere on the page
- **Highlighting**: Highlight important text and sections
- **Rectangle Annotations**: Draw rectangles to mark areas
- **Selection Tool**: Navigate and interact with existing annotations

### 🎨 Customization
- **Color Picker**: Choose custom colors for annotations
- **Opacity Control**: Adjust transparency of annotations
- **Dark/Light Theme**: Toggle between themes for comfortable viewing

### 🔍 Viewing Controls
- **Zoom In/Out**: Precise zoom controls with slider
- **Fit to Width**: Automatically fit pages to screen width
- **Page Navigation**: Easy navigation between pages
- **Keyboard Shortcuts**: Quick access to common functions

### 💾 Export Options
- **Save Changes**: Save annotations to the PDF
- **Download**: Download edited PDF with all annotations
- **Real-time Preview**: See changes instantly

## Installation

### Prerequisites
- Python 3.8 or higher
- pip (Python package installer)

### Setup Instructions

1. **Clone or Download** the project files to your local machine

2. **Navigate to the web directory**:
   ```bash
   cd web
   ```

3. **Create a virtual environment** (recommended):
   ```bash
   python -m venv venv
   
   # On Windows:
   venv\Scripts\activate
   
   # On macOS/Linux:
   source venv/bin/activate
   ```

4. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

5. **Run the application**:
   ```bash
   python app.py
   ```

6. **Open your browser** and navigate to:
   ```
   http://localhost:5000
   ```

## Usage Guide

### Getting Started
1. **Upload a PDF**: Click the upload area or drag a PDF file into the browser
2. **Select a Tool**: Choose from Select, Highlight, Text, or Rectangle tools
3. **Make Annotations**: Click and drag on the PDF to create annotations
4. **Customize**: Use the color picker and opacity slider to customize annotations
5. **Save/Download**: Use the save or download buttons to export your work

### Keyboard Shortcuts
- **Ctrl+O**: Open file dialog
- **Ctrl+S**: Save PDF
- **Ctrl++**: Zoom in
- **Ctrl+-**: Zoom out
- **Arrow Keys**: Navigate between pages
- **1-4**: Switch between tools (Select, Highlight, Text, Rectangle)

### Tool Functions

#### Select Tool (1)
- Navigate and interact with the PDF
- Click on annotations to select/edit them
- Double-click text annotations to edit content

#### Highlight Tool (2)
- Click and drag to create highlight annotations
- Perfect for marking important text sections
- Customizable color and opacity

#### Text Tool (3)
- Click to place text annotations
- Double-click existing text to edit
- Great for adding notes and comments

#### Rectangle Tool (4)
- Draw rectangular annotations
- Useful for marking areas or creating borders
- Transparent fill with colored border

## Technical Details

### Backend (Flask)
- **Framework**: Flask 2.3.3
- **PDF Processing**: PyMuPDF (fitz) 1.23.8
- **Image Processing**: Pillow 10.0.1
- **File Handling**: Secure filename handling with Werkzeug

### Frontend
- **PDF Rendering**: PDF.js library for client-side PDF rendering
- **UI Framework**: Vanilla JavaScript with modern CSS
- **Icons**: Font Awesome for consistent iconography
- **Responsive Design**: Works on desktop and mobile devices

### API Endpoints
- `POST /api/upload` - Upload PDF files
- `GET /api/render/<document_id>/<page>` - Render PDF pages as images
- `GET /api/extract-text/<document_id>/<page>` - Extract text from pages
- `POST /api/annotate` - Add annotations to PDFs
- `GET /api/annotations/<document_id>` - Get all annotations for a document
- `DELETE /api/annotations/<document_id>/<annotation_id>` - Delete annotations
- `POST /api/save-pdf` - Save PDF with annotations
- `POST /api/download-pdf` - Download edited PDF

## File Structure
```
web/
├── app.py                 # Flask backend application
├── requirements.txt       # Python dependencies
├── README.md             # This file
├── templates/
│   └── index.html        # Main HTML template
├── static/
│   ├── css/
│   │   └── styles.css    # Application styles
│   └── js/
│       └── app.js        # Frontend JavaScript
├── uploads/              # Uploaded PDF files (created automatically)
└── temp/                 # Temporary files (created automatically)
```

## Browser Compatibility
- **Chrome**: 90+ (recommended)
- **Firefox**: 88+
- **Safari**: 14+
- **Edge**: 90+

## Security Features
- Secure filename handling
- File type validation
- File size limits
- Input sanitization
- CSRF protection ready

## Performance
- Efficient PDF rendering with caching
- Optimized image compression
- Lazy loading for large documents
- Memory management for annotations

## Troubleshooting

### Common Issues

**"Failed to load PDF"**
- Ensure the PDF file is not corrupted
- Check that the file size is under 16MB
- Verify the file is a valid PDF format

**"Server not responding"**
- Make sure the Flask server is running
- Check that port 5000 is not blocked
- Verify all dependencies are installed

**"Annotations not saving"**
- Ensure you have write permissions in the project directory
- Check browser console for JavaScript errors
- Verify the backend server is accessible

### Development Mode
To run in development mode with auto-reload:
```bash
export FLASK_ENV=development  # On Windows: set FLASK_ENV=development
python app.py
```

## Contributing
This is a demonstration project showcasing the conversion from a PyQt5 desktop application to a modern web application. Feel free to extend and modify as needed.

## License
This project is provided as-is for educational and demonstration purposes.

---

**PDF Editor Pro - Web Edition** - Bringing desktop PDF editing power to the web! 🚀