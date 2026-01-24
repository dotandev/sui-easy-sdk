# Setting up NPM Trusted Publishing

**Why this method?**
NPM retired Classic Tokens in Dec 2025. **Trusted Publishing (OIDC)** is now the standard secure way to publish from CI/CD without managing secrets.

## 1. Go to NPM Website
1.  Navigate to your package page: [https://www.npmjs.com/package/sui-easy-sdk](https://www.npmjs.com/package/sui-easy-sdk)
2.  Click **Settings** tab.
3.  Scroll down to **Code Publishing**.

## 2. Connect GitHub
1.  Look for **"Trusted Publishing"** or **"Connect a repository"**.
2.  Follow the prompts to connect GitHub.
3.  Select functionality: **Publish packages**.
4.  Authorization: You will authorize NPM to read your public repositories.

## 3. Configuration
-   **Owner/Organization**: `dotandev`
-   **Repository**: `sui-easy-sdk`
-   **Branch**: `main`
-   **Workflow filename**: `publish.yml` (Optional, but good for security).

## 4. Done!
Once connected, you **DO NOT** need an `NPM_TOKEN` secret anymore. The GitHub Action uses the OIDC token automatically (I have updated the workflow to support this).

*Note: If NPM still asks for a token in the steps, you can try to just run the workflow. If it fails, check if you still have an old `NPM_TOKEN` secret in GitHub that might be interfering, but usually `registry-url` setup handles it.*
