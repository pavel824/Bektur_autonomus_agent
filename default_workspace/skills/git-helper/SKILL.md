---
id: git-helper
name: Git Helper
description: Provides Git command assistance and best practices
---

# Git Helper Skill

## Overview
This skill helps with Git operations and provides best practices for version control.

## Common Git Commands

### Initialize and Clone
```bash
git init                    # Initialize repository
git clone <url>            # Clone repository
git clone --depth 1 <url>  # Shallow clone (faster)
```

### Staging and Committing
```bash
git add .                  # Stage all changes
git add <file>             # Stage specific file
git commit -m "message"    # Commit with message
git commit -am "message"   # Stage and commit tracked files
```

### Branching
```bash
git branch <name>          # Create branch
git checkout -b <name>     # Create and switch branch
git branch -a              # List all branches
git merge <branch>         # Merge branch
```

### Remote Operations
```bash
git push origin <branch>   # Push to remote
git pull origin <branch>   # Pull from remote
git fetch origin            # Fetch updates
git push --tags            # Push tags
```

## Best Practices
- Write descriptive commit messages
- Use feature branches for development
- Review changes before committing
- Keep commits atomic and focused
- Use `.gitignore` to exclude unnecessary files

## Workflow Example
1. Create feature branch: `git checkout -b feature/my-feature`
2. Make changes and stage: `git add .`
3. Commit: `git commit -m "Add my feature"`
4. Push: `git push origin feature/my-feature`
5. Create pull request
