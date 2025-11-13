# How to Push Files to GitHub

## Step-by-Step Instructions

### Step 1: Open Terminal
- Press `Cmd + Space` and type "Terminal"
- Or go to Applications → Utilities → Terminal

### Step 2: Navigate to Your Project Folder
```bash
cd "/Users/aviranrevach/Downloads/figma copy svg 2"
```

### Step 3: Initialize Git (if not already done)
```bash
git init
```

### Step 4: Add All Files
```bash
git add .
```
This adds all files (respects .gitignore, so node_modules won't be included)

### Step 5: Create Your First Commit
```bash
git commit -m "Initial commit: Figma to Keynote plugin"
```

### Step 6: Connect to Your GitHub Repository
```bash
git remote add origin https://github.com/aviranrevach/figma-to-keynote.git
```

### Step 7: Push to GitHub
```bash
git branch -M main
git push -u origin main
```

## Authentication

When you run `git push`, you may be asked for credentials:

**Option A: Personal Access Token (Recommended)**
1. Go to GitHub.com → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate new token (classic)
3. Give it a name like "Figma Plugin"
4. Select scopes: `repo` (full control)
5. Copy the token
6. When prompted for password, paste the token instead

**Option B: GitHub CLI**
```bash
gh auth login
```
Then follow the prompts

## Verify

After pushing, go to:
https://github.com/aviranrevach/figma-to-keynote

You should see all your files there!

