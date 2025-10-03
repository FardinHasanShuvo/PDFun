// PDF Editor Pro - Web Edition
// Main Application JavaScript

class PDFEditorApp {
    constructor() {
        this.currentPDF = null;
        this.currentPage = 1;
        this.totalPages = 0;
        this.scale = 1.0;
        this.activeTool = 'select';
        this.annotations = [];
        this.isLoading = false;
        
        // Initialize PDF.js
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupDragAndDrop();
        this.updateUI();
    }

    setupEventListeners() {
        // File upload
        const fileInput = document.getElementById('file-input');
        const uploadArea = document.querySelector('.file-upload-area');
        
        if (fileInput) fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        if (uploadArea) uploadArea.addEventListener('click', () => fileInput && fileInput.click());

        // Tool buttons
        document.querySelectorAll('.btn-tool').forEach(btn => {
            btn.addEventListener('click', (e) => this.setActiveTool(e.target.dataset.tool));
        });

        // Navigation buttons
        const prevBtn = document.getElementById('prev-page');
        const nextBtn = document.getElementById('next-page');
        const currentPageInput = document.getElementById('current-page');
        
        if (prevBtn) prevBtn.addEventListener('click', () => this.previousPage());
        if (nextBtn) nextBtn.addEventListener('click', () => this.nextPage());
        if (currentPageInput) currentPageInput.addEventListener('change', (e) => this.goToPage(parseInt(e.target.value)));

        // Zoom controls
        const zoomInBtn = document.getElementById('zoom-in');
        const zoomOutBtn = document.getElementById('zoom-out');
        const fitWidthBtn = document.getElementById('fit-width');
        const zoomSlider = document.getElementById('zoom-slider');
        
        if (zoomInBtn) zoomInBtn.addEventListener('click', () => this.zoomIn());
        if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => this.zoomOut());
        if (fitWidthBtn) fitWidthBtn.addEventListener('click', () => this.fitWidth());
        if (zoomSlider) zoomSlider.addEventListener('input', (e) => this.setZoom(parseFloat(e.target.value)));

        // Save and download
        const saveBtn = document.getElementById('save-pdf');
        const downloadBtn = document.getElementById('download-pdf');
        
        if (saveBtn) saveBtn.addEventListener('click', () => this.savePDF());
        if (downloadBtn) downloadBtn.addEventListener('click', () => this.downloadPDF());

        // Theme toggle
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) themeToggle.addEventListener('click', () => this.toggleTheme());

        // Settings
        const colorPicker = document.getElementById('annotation-color');
        const opacitySlider = document.getElementById('annotation-opacity');
        
        if (colorPicker) colorPicker.addEventListener('change', (e) => this.setAnnotationColor(e.target.value));
        if (opacitySlider) opacitySlider.addEventListener('input', (e) => this.setAnnotationOpacity(parseFloat(e.target.value)));

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
    }

    setupDragAndDrop() {
        const uploadArea = document.querySelector('.file-upload-area');
        
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, this.preventDefaults, false);
            document.body.addEventListener(eventName, this.preventDefaults, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => uploadArea.classList.add('dragover'), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            uploadArea.addEventListener(eventName, () => uploadArea.classList.remove('dragover'), false);
        });

        uploadArea.addEventListener('drop', (e) => this.handleDrop(e), false);
    }

    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    handleDrop(e) {
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.loadPDF(files[0]);
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.loadPDF(file);
        }
    }

    async loadPDF(file) {
        if (!file.type.includes('pdf')) {
            this.showError('Please select a valid PDF file.');
            return;
        }

        this.showLoading('Loading PDF...');
        
        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
            
            this.currentPDF = pdf;
            this.totalPages = pdf.numPages;
            this.currentPage = 1;
            this.annotations = [];
            
            // Add to document list
            this.addToDocumentList(file.name, file.size);
            
            // Render first page
            await this.renderPage(1);
            
            this.updateUI();
            this.hideLoading();
            
            this.showSuccess(`PDF loaded successfully! ${this.totalPages} pages found.`);
            
        } catch (error) {
            console.error('Error loading PDF:', error);
            this.showError('Failed to load PDF. Please try again.');
            this.hideLoading();
        }
    }

    async renderPage(pageNum) {
        if (!this.currentPDF) return;

        try {
            const page = await this.currentPDF.getPage(pageNum);
            const viewport = page.getViewport({ scale: this.scale });
            
            // Create canvas
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            
            // Render page
            await page.render({
                canvasContext: context,
                viewport: viewport
            }).promise;
            
            // Update viewer
            this.updateViewer(canvas, pageNum);
            
        } catch (error) {
            console.error('Error rendering page:', error);
            this.showError('Failed to render page.');
        }
    }

    updateViewer(canvas, pageNum) {
        const viewer = document.querySelector('.pdf-viewer');
        
        // Clear existing content
        viewer.innerHTML = '';
        
        // Create page container
        const pageContainer = document.createElement('div');
        pageContainer.className = 'pdf-page';
        pageContainer.dataset.page = pageNum;
        
        // Add canvas to container
        pageContainer.appendChild(canvas);
        
        // Add annotation layer
        const annotationLayer = document.createElement('div');
        annotationLayer.className = 'annotation-layer';
        annotationLayer.style.position = 'absolute';
        annotationLayer.style.top = '0';
        annotationLayer.style.left = '0';
        annotationLayer.style.width = '100%';
        annotationLayer.style.height = '100%';
        annotationLayer.style.pointerEvents = 'none';
        
        pageContainer.appendChild(annotationLayer);
        viewer.appendChild(pageContainer);
        
        // Setup page interactions
        this.setupPageInteractions(pageContainer);
        
        // Render existing annotations
        this.renderAnnotations(pageNum);
    }

    setupPageInteractions(pageContainer) {
        let isDrawing = false;
        let startX, startY;
        
        pageContainer.addEventListener('mousedown', (e) => {
            if (this.activeTool === 'select') return;
            
            isDrawing = true;
            const rect = pageContainer.getBoundingClientRect();
            startX = e.clientX - rect.left;
            startY = e.clientY - rect.top;
        });
        
        pageContainer.addEventListener('mousemove', (e) => {
            if (!isDrawing) return;
            
            const rect = pageContainer.getBoundingClientRect();
            const currentX = e.clientX - rect.left;
            const currentY = e.clientY - rect.top;
            
            // Show preview of annotation
            this.showAnnotationPreview(startX, startY, currentX, currentY);
        });
        
        pageContainer.addEventListener('mouseup', (e) => {
            if (!isDrawing) return;
            
            isDrawing = false;
            const rect = pageContainer.getBoundingClientRect();
            const endX = e.clientX - rect.left;
            const endY = e.clientY - rect.top;
            
            this.createAnnotation(startX, startY, endX, endY);
        });
    }

    createAnnotation(startX, startY, endX, endY) {
        const annotation = {
            id: Date.now(),
            type: this.activeTool,
            page: this.currentPage,
            x: Math.min(startX, endX),
            y: Math.min(startY, endY),
            width: Math.abs(endX - startX),
            height: Math.abs(endY - startY),
            color: document.getElementById('annotation-color').value,
            opacity: parseFloat(document.getElementById('annotation-opacity').value),
            text: this.activeTool === 'text' ? 'Sample Text' : null
        };
        
        this.annotations.push(annotation);
        this.renderAnnotations(this.currentPage);
        
        // If text annotation, show edit dialog
        if (this.activeTool === 'text') {
            this.editAnnotationText(annotation);
        }
    }

    renderAnnotations(pageNum) {
        const annotationLayer = document.querySelector('.annotation-layer');
        if (!annotationLayer) return;
        
        annotationLayer.innerHTML = '';
        
        const pageAnnotations = this.annotations.filter(ann => ann.page === pageNum);
        
        pageAnnotations.forEach(annotation => {
            const element = document.createElement('div');
            element.className = `annotation annotation-${annotation.type}`;
            element.style.position = 'absolute';
            element.style.left = `${annotation.x}px`;
            element.style.top = `${annotation.y}px`;
            element.style.width = `${annotation.width}px`;
            element.style.height = `${annotation.height}px`;
            element.style.backgroundColor = annotation.color;
            element.style.opacity = annotation.opacity;
            element.style.pointerEvents = 'auto';
            element.style.cursor = 'pointer';
            
            if (annotation.type === 'highlight') {
                element.style.backgroundColor = annotation.color;
                element.style.mixBlendMode = 'multiply';
            } else if (annotation.type === 'rectangle') {
                element.style.border = `2px solid ${annotation.color}`;
                element.style.backgroundColor = 'transparent';
            } else if (annotation.type === 'text') {
                element.style.backgroundColor = 'transparent';
                element.style.color = annotation.color;
                element.style.fontSize = '14px';
                element.style.fontWeight = 'bold';
                element.style.padding = '2px';
                element.textContent = annotation.text || 'Text';
            }
            
            // Add delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.innerHTML = '×';
            deleteBtn.className = 'annotation-delete';
            deleteBtn.style.position = 'absolute';
            deleteBtn.style.top = '-10px';
            deleteBtn.style.right = '-10px';
            deleteBtn.style.width = '20px';
            deleteBtn.style.height = '20px';
            deleteBtn.style.borderRadius = '50%';
            deleteBtn.style.border = 'none';
            deleteBtn.style.background = '#dc3545';
            deleteBtn.style.color = 'white';
            deleteBtn.style.cursor = 'pointer';
            deleteBtn.style.fontSize = '12px';
            deleteBtn.style.display = 'none';
            
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteAnnotation(annotation.id);
            });
            
            element.appendChild(deleteBtn);
            
            // Show delete button on hover
            element.addEventListener('mouseenter', () => {
                deleteBtn.style.display = 'block';
            });
            
            element.addEventListener('mouseleave', () => {
                deleteBtn.style.display = 'none';
            });
            
            // Edit text on double click
            if (annotation.type === 'text') {
                element.addEventListener('dblclick', () => {
                    this.editAnnotationText(annotation);
                });
            }
            
            annotationLayer.appendChild(element);
        });
    }

    editAnnotationText(annotation) {
        const text = prompt('Enter text:', annotation.text || '');
        if (text !== null) {
            annotation.text = text;
            this.renderAnnotations(this.currentPage);
        }
    }

    deleteAnnotation(id) {
        this.annotations = this.annotations.filter(ann => ann.id !== id);
        this.renderAnnotations(this.currentPage);
    }

    setActiveTool(tool) {
        this.activeTool = tool;
        
        // Update button states
        document.querySelectorAll('.btn-tool').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === tool);
        });
        
        // Update cursor
        const viewer = document.querySelector('.pdf-viewer');
        viewer.style.cursor = tool === 'select' ? 'default' : 'crosshair';
    }

    previousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.renderPage(this.currentPage);
            this.updateUI();
        }
    }

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.renderPage(this.currentPage);
            this.updateUI();
        }
    }

    goToPage(pageNum) {
        if (pageNum >= 1 && pageNum <= this.totalPages) {
            this.currentPage = pageNum;
            this.renderPage(this.currentPage);
            this.updateUI();
        }
    }

    zoomIn() {
        this.scale = Math.min(this.scale * 1.2, 3.0);
        this.renderPage(this.currentPage);
        this.updateUI();
    }

    zoomOut() {
        this.scale = Math.max(this.scale / 1.2, 0.5);
        this.renderPage(this.currentPage);
        this.updateUI();
    }

    setZoom(scale) {
        this.scale = scale;
        this.renderPage(this.currentPage);
        this.updateUI();
    }

    fitWidth() {
        const viewer = document.querySelector('.pdf-viewer-container');
        const viewerWidth = viewer.clientWidth - 40; // Account for padding
        
        if (this.currentPDF) {
            this.currentPDF.getPage(this.currentPage).then(page => {
                const viewport = page.getViewport({ scale: 1.0 });
                this.scale = viewerWidth / viewport.width;
                this.renderPage(this.currentPage);
                this.updateUI();
            });
        }
    }

    async savePDF() {
        if (!this.currentPDF) {
            this.showError('No PDF loaded to save.');
            return;
        }

        this.showLoading('Saving PDF...');
        
        try {
            // In a real implementation, you would send the annotations to the server
            // and get back a modified PDF
            const formData = new FormData();
            formData.append('annotations', JSON.stringify(this.annotations));
            
            const response = await fetch('/api/save-pdf', {
                method: 'POST',
                body: formData
            });
            
            if (response.ok) {
                this.showSuccess('PDF saved successfully!');
            } else {
                throw new Error('Failed to save PDF');
            }
            
        } catch (error) {
            console.error('Error saving PDF:', error);
            this.showError('Failed to save PDF. Please try again.');
        }
        
        this.hideLoading();
    }

    async downloadPDF() {
        if (!this.currentPDF) {
            this.showError('No PDF loaded to download.');
            return;
        }

        this.showLoading('Preparing download...');
        
        try {
            // In a real implementation, you would generate a modified PDF with annotations
            const formData = new FormData();
            formData.append('annotations', JSON.stringify(this.annotations));
            
            const response = await fetch('/api/download-pdf', {
                method: 'POST',
                body: formData
            });
            
            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'edited-document.pdf';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                
                this.showSuccess('PDF downloaded successfully!');
            } else {
                throw new Error('Failed to download PDF');
            }
            
        } catch (error) {
            console.error('Error downloading PDF:', error);
            this.showError('Failed to download PDF. Please try again.');
        }
        
        this.hideLoading();
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    }

    setAnnotationColor(color) {
        // Color is automatically used when creating new annotations
    }

    setAnnotationOpacity(opacity) {
        // Opacity is automatically used when creating new annotations
    }

    handleKeyboard(e) {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 's':
                    e.preventDefault();
                    this.savePDF();
                    break;
                case 'o':
                    e.preventDefault();
                    document.getElementById('file-input').click();
                    break;
                case '=':
                case '+':
                    e.preventDefault();
                    this.zoomIn();
                    break;
                case '-':
                    e.preventDefault();
                    this.zoomOut();
                    break;
            }
        } else {
            switch (e.key) {
                case 'ArrowLeft':
                    this.previousPage();
                    break;
                case 'ArrowRight':
                    this.nextPage();
                    break;
                case '1':
                    this.setActiveTool('select');
                    break;
                case '2':
                    this.setActiveTool('highlight');
                    break;
                case '3':
                    this.setActiveTool('text');
                    break;
                case '4':
                    this.setActiveTool('rectangle');
                    break;
            }
        }
    }

    addToDocumentList(name, size) {
        const documentList = document.querySelector('.document-list');
        const noDocsMessage = document.querySelector('.no-documents');
        
        if (noDocsMessage) {
            noDocsMessage.remove();
        }
        
        const item = document.createElement('div');
        item.className = 'document-item active';
        item.innerHTML = `
            <div class="document-name">${name}</div>
            <div class="document-info">${this.formatFileSize(size)} • ${this.totalPages} pages</div>
        `;
        
        // Remove active class from other items
        document.querySelectorAll('.document-item').forEach(item => {
            item.classList.remove('active');
        });
        
        documentList.appendChild(item);
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    updateUI() {
        // Update page info
        const currentPageInput = document.getElementById('current-page');
        const totalPagesSpan = document.getElementById('total-pages');
        
        if (currentPageInput) currentPageInput.value = this.currentPage;
        if (totalPagesSpan) totalPagesSpan.textContent = this.totalPages;
        
        // Update navigation buttons
        const prevBtn = document.getElementById('prev-page');
        const nextBtn = document.getElementById('next-page');
        
        if (prevBtn) prevBtn.disabled = this.currentPage <= 1;
        if (nextBtn) nextBtn.disabled = this.currentPage >= this.totalPages;
        
        // Update zoom slider
        const zoomSlider = document.getElementById('zoom-slider');
        const zoomValue = document.getElementById('zoom-value');
        
        if (zoomSlider) zoomSlider.value = this.scale;
        if (zoomValue) zoomValue.textContent = Math.round(this.scale * 100) + '%';
        
        // Update status bar
        const statusText = document.getElementById('status-text') || document.getElementById('status-message');
        if (statusText) {
            statusText.textContent = this.currentPDF ? 
                `Page ${this.currentPage} of ${this.totalPages} • ${this.annotations.length} annotations` : 
                'No document loaded';
        }
        
        // Show/hide welcome screen
        const welcomeScreen = document.querySelector('.welcome-screen');
        const pdfViewer = document.querySelector('.pdf-viewer');
        
        if (this.currentPDF) {
            if (welcomeScreen) welcomeScreen.style.display = 'none';
            if (pdfViewer) pdfViewer.style.display = 'flex';
        } else {
            if (welcomeScreen) welcomeScreen.style.display = 'flex';
            if (pdfViewer) pdfViewer.style.display = 'none';
        }
    }

    showLoading(message) {
        this.isLoading = true;
        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div class="loading-content">
                <div class="spinner"></div>
                <p>${message}</p>
            </div>
        `;
        document.body.appendChild(overlay);
    }

    hideLoading() {
        this.isLoading = false;
        const overlay = document.querySelector('.loading-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.padding = '15px 20px';
        notification.style.borderRadius = '6px';
        notification.style.color = 'white';
        notification.style.fontWeight = '500';
        notification.style.zIndex = '1001';
        notification.style.maxWidth = '400px';
        notification.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
        
        if (type === 'success') {
            notification.style.backgroundColor = '#28a745';
        } else if (type === 'error') {
            notification.style.backgroundColor = '#dc3545';
        }
        
        notification.textContent = message;
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
        
        // Remove on click
        notification.addEventListener('click', () => {
            notification.remove();
        });
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Load saved theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    // Initialize app
    window.pdfApp = new PDFEditorApp();
});