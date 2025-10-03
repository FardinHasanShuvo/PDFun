# 🚀 Deployment Guide - PDF Editor Pro Web

## Quick Deploy to Railway (Recommended)

### Prerequisites
- GitHub account
- Railway account (free tier available)

### Step 1: Push to GitHub
1. Go to [GitHub.com](https://github.com) and create a new repository
2. Name it: `pdf-editor-web` (or any name you prefer)
3. **Don't** initialize with README (we already have files)
4. Copy the repository URL (e.g., `https://github.com/yourusername/pdf-editor-web.git`)

### Step 2: Connect Local Repository to GitHub
Run these commands in your terminal (from the `web` directory):

```bash
# Add GitHub as remote origin
git remote add origin https://github.com/yourusername/pdf-editor-web.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### Step 3: Deploy to Railway
1. Go to [Railway.app](https://railway.app)
2. Click **"Start a New Project"**
3. Select **"Deploy from GitHub repo"**
4. Choose your `pdf-editor-web` repository
5. Railway will automatically:
   - Detect it's a Python Flask app
   - Install dependencies from `requirements.txt`
   - Use the `Procfile` to start with Gunicorn
   - Assign a public URL

### Step 4: Get Your Public URL
- After deployment (2-3 minutes), Railway will provide a URL like:
  `https://pdf-editor-web-production-xxxx.up.railway.app`

## Alternative Deployment Options

### Option 2: Render.com
1. Go to [Render.com](https://render.com)
2. Connect GitHub account
3. Create "New Web Service"
4. Select your repository
5. Use these settings:
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app`

### Option 3: Heroku
```bash
# Install Heroku CLI first
heroku create your-pdf-editor
git push heroku main
heroku open
```

### Option 4: PythonAnywhere
1. Upload files to PythonAnywhere
2. Set up WSGI configuration
3. Point to your Flask app

## Environment Variables (if needed)
- `FLASK_ENV=production`
- `PORT` (automatically set by most platforms)

## Troubleshooting
- **Build fails**: Check `requirements.txt` for correct versions
- **App won't start**: Verify `Procfile` syntax
- **File upload issues**: Ensure `uploads/` and `temp/` directories exist

## Features Available Online
✅ PDF Upload & Viewing
✅ Annotation Tools (Highlight, Text, Rectangle)
✅ Page Navigation & Zoom
✅ Dark/Light Theme Toggle
✅ Save & Download Edited PDFs
✅ Responsive Mobile Design

Your PDF editor will be accessible worldwide with the public URL!