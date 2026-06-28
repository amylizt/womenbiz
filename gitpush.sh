#!/bin/bash

REPO_NAME="$1"
cp ../.gitignore .
echo "Initializing new Git repository..."
git init

echo "Staging files..."
git add .
git commit -m "initial commit"

git branch -M main
git remote add origin "git@github.com:amylizt/${REPO_NAME}.git"

echo "Pushing to GitHub..."
git push -u origin main

echo "Done!"
