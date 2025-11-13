# GitHub Setup Guide

Follow these steps to publish your Figma → Keynote plugin on GitHub.

## Step 1: Create a GitHub Account (if you don't have one)

1. Go to [github.com](https://github.com)
2. Sign up for a free account
3. Verify your email

## Step 2: Create a New Repository

1. Click the **"+"** icon in the top right → **"New repository"**
2. **Repository name:** `figma-to-keynote` (or your preferred name)
3. **Description:** "Export Figma designs as SVG and paste directly into Keynote"
4. **Visibility:** Choose **Public** (so others can find and use it)
5. **DO NOT** check "Initialize with README" (we already have one)
6. Click **"Create repository"**

## Step 3: Prepare Your Files

Before pushing, make sure:

1. **Update the GitHub URL in `ui.html`** (line ~737):
   - Find: `github.com/yourusername/figma-to-keynote`
   - Replace with: `github.com/YOUR_USERNAME/YOUR_REPO_NAME`

2. **Update the GitHub URL in `README.md`** (line ~18):
   - Find: `git clone [your-repo-url]`
   - Replace with: `git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git`

## Step 4: Initialize Git and Push

Open Terminal in your project folder and run:

```bash
# Initialize git (if not already done)
git init

# Add all files (respects .gitignore)
git add .

# Create first commit
git commit -m "Initial commit: Figma to Keynote plugin"

# Add your GitHub repository as remote
# Replace YOUR_USERNAME and YOUR_REPO_NAME with your actual values
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Push to GitHub
git branch -M main
git push -u origin main
```

## Step 5: Verify on GitHub

1. Go to your repository page on GitHub
2. Check that all files are there:
   - ✅ `manifest.json`
   - ✅ `code.js` / `code.ts`
   - ✅ `ui.html`
   - ✅ `keynote-clipboard-server.js`
   - ✅ `start-server.command`
   - ✅ `README.md`
   - ✅ `package.json`
   - ✅ `.gitignore`
3. Make sure `node_modules/` is **NOT** visible (it should be ignored)

## Step 6: Create a Release (Optional but Recommended)

1. Go to your repository on GitHub
2. Click **"Releases"** → **"Create a new release"**
3. **Tag version:** `v1.0.0`
4. **Release title:** `v1.0.0 - Initial Release`
5. **Description:**
   ```
   First release of Figma → Keynote plugin
   
   Features:
   - Export single or multiple frames/components
   - Dual mode: Download or Clipboard Server
   - Preserves transparency and fonts
   - Direct paste into Keynote (Server Mode)
   - Works in browser and desktop (Download Mode)
   ```
6. Click **"Publish release"**

## Step 7: Add Repository Topics (for Discoverability)

1. On your repository page, click the gear icon ⚙️ next to "About"
2. Add topics:
   - `figma`
   - `figma-plugin`
   - `keynote`
   - `svg`
   - `macos`
   - `clipboard`

## Step 8: Update README with Screenshots (Optional)

Add screenshots to make it more appealing:

1. Take screenshots of:
   - The plugin UI
   - The setup modal
   - An example export in Keynote
2. Create a `screenshots/` folder
3. Add images to the folder
4. Reference them in README.md:
   ```markdown
   ## Screenshots
   
   ![Plugin UI](screenshots/plugin-ui.png)
   ![Keynote Result](screenshots/keynote-result.png)
   ```

## Step 9: Share Your Plugin

### Option A: Figma Community (with setup note)

1. Go to [Figma Community](https://www.figma.com/community)
2. Create a new plugin listing
3. **Title:** "Figma → Keynote"
4. **Description:**
   ```
   Export Figma designs as SVG and paste directly into Keynote.
   
   ⚠️ Setup Required: This plugin requires a local helper server.
   See GitHub for installation: [YOUR_GITHUB_URL]
   
   Features:
   - Export single or multiple frames/components
   - Dual mode: Download or Clipboard Server
   - Preserves transparency and fonts
   - Direct paste into Keynote (Server Mode)
   - Works in browser and desktop (Download Mode)
   
   Requirements:
   - macOS (for Server Mode)
   - Node.js (for Server Mode)
   - Figma Desktop App (for Server Mode)
   ```
5. Link to your GitHub repository

### Option B: Share Directly

Share the GitHub link on:
- Twitter/X
- Reddit (r/figma, r/keynote)
- Design communities
- Your portfolio

## Files That Should Be in GitHub

✅ **Include:**
- `manifest.json`
- `code.js` (and `code.ts` if you want source)
- `ui.html`
- `keynote-clipboard-server.js`
- `start-server.command`
- `config.js`
- `package.json`
- `tsconfig.json` (if using TypeScript)
- `README.md`
- `.gitignore`
- `GITHUB_SETUP.md` (this file)
- `PUBLISHING.md`

❌ **Excluded (via .gitignore):**
- `node_modules/`
- `package-lock.json`
- `.DS_Store`
- `*.log`
- IDE files

## Quick Commands Reference

```bash
# Check what will be committed
git status

# See what's ignored
git status --ignored

# Add all files
git add .

# Commit changes
git commit -m "Your commit message"

# Push to GitHub
git push

# Update remote URL (if you need to change it)
git remote set-url origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
```

## Troubleshooting

**"Repository not found"**
- Check that the repository name and username are correct
- Make sure the repository is set to Public

**"Permission denied"**
- You may need to authenticate with GitHub
- Use: `gh auth login` (if you have GitHub CLI)
- Or set up SSH keys

**"node_modules appears in GitHub"**
- Check that `.gitignore` includes `node_modules/`
- If already committed: `git rm -r --cached node_modules/`

## Next Steps

1. ✅ Create repository
2. ✅ Push code
3. ✅ Update URLs in code
4. ✅ Create release
5. ✅ Share with community

Good luck! 🚀

