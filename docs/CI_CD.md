# CI/CD & NPM Publishing Guide

This project uses **GitHub Actions** to automatically test, build, and publish the package to NPM.

## Workflow Overview
The workflow is defined in `.github/workflows/publish.yml`.
On every push to `main`:
1.  **Lint**: Checks code style (`npm run lint`).
2.  **Test**: Runs unit tests (`npm test`).
3.  **Build**: Compiles Typescript (`npm run build`).
4.  **Version**: Bumps the patch version (e.g., 0.0.1 -> 0.0.2).
5.  **Publish**: Pushes to NPM registry.

## Critical Setup: NPM Token

If you see an error like `EOTP` or `403 Forbidden` in the "Publish to NPM" step, your **NPM_TOKEN** is incorrect.

### How to Fix
You must use an **Automation Token** which bypasses 2FA for CI systems.

1.  Log in to [npmjs.com](https://www.npmjs.com).
2.  Click your profile picture -> **Access Tokens**.
3.  Click **Generate New Token**.
4.  Select **Classic Token** (Not Granular).
5.  **Name**: "GitHub Actions" (or similar).
6.  **Select Type**: **Automation** (This is crucial! It bypasses 2FA).
7.  Copy the token (starts with `npm_`).
8.  Go to your GitHub Repo -> **Settings** -> **Secrets and variables** -> **Actions**.
9.  Update/Create repository secret `NPM_TOKEN` with the new value.

## Manual Trigger
You can also manually trigger the workflow:
1.  Go to the **Actions** tab in GitHub.
2.  Select **Publish to NPM**.
3.  Click **Run workflow**.
