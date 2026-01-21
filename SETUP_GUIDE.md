# Google Ads Reporting Automation - Setup Guide

This guide walks you through setting up the Google Ads API credentials needed to run the reporting automation tool.

## Prerequisites

- Google Ads account with **Admin access**
- Google Cloud Platform account (free tier works)
- Python 3.9 or higher installed
- About 30 minutes for initial setup

## Overview

You'll need four credentials:
1. **Developer Token** - From Google Ads UI
2. **Client ID** - From Google Cloud Console
3. **Client Secret** - From Google Cloud Console
4. **Refresh Token** - Generated via OAuth flow

---

## Step 1: Get Your Google Ads Developer Token

The developer token identifies your application to the Google Ads API.

### 1.1 Access the API Center

1. Log in to your Google Ads account at [ads.google.com](https://ads.google.com)
2. Click the **Tools & Settings** icon (wrench) in the top menu
3. Under "Setup", click **API Center**

> **Note:** If you don't see "API Center", your account may not have API access enabled. Contact Google Ads support or use a Manager (MCC) account.

### 1.2 Apply for API Access (if needed)

If this is your first time:

1. Click **Apply for access**
2. Fill in the application form:
   - **Tool name**: "Internal Reporting Automation"
   - **Tool description**: "Automated extraction of campaign performance data for internal analysis"
   - **API usage**: Select "I will use the API myself"
3. Accept the Terms of Service
4. Submit the application

### 1.3 Copy Your Developer Token

1. Once approved, you'll see your **Developer Token** in the API Center
2. Copy this token - you'll add it to your `config.yaml`

> **Token Status:**
> - **Test Account**: Limited to test accounts only (sufficient for testing)
> - **Basic Access**: Full access to your accounts
> - **Standard Access**: Higher rate limits (apply if needed later)

---

## Step 2: Create Google Cloud Project & OAuth Credentials

### 2.1 Create a New Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click the project dropdown at the top of the page
3. Click **New Project**
4. Enter:
   - **Project name**: "Google Ads Reporter" (or your preference)
   - **Organization**: Leave as-is or select your organization
5. Click **Create**
6. Wait for the project to be created, then select it

### 2.2 Enable the Google Ads API

1. In the left sidebar, go to **APIs & Services** → **Library**
2. Search for "Google Ads API"
3. Click on **Google Ads API**
4. Click **Enable**

### 2.3 Configure OAuth Consent Screen

Before creating credentials, you need to configure the consent screen:

1. Go to **APIs & Services** → **OAuth consent screen**
2. Select **External** (or Internal if using Google Workspace)
3. Click **Create**
4. Fill in the required fields:
   - **App name**: "Google Ads Reporter"
   - **User support email**: Your email
   - **Developer contact information**: Your email
5. Click **Save and Continue**
6. On the **Scopes** page, click **Add or Remove Scopes**
7. Find and select: `https://www.googleapis.com/auth/adwords`
8. Click **Update**, then **Save and Continue**
9. On the **Test users** page:
   - Click **Add Users**
   - Add the email address you use for Google Ads
   - Click **Save and Continue**
10. Review and click **Back to Dashboard**

### 2.4 Create OAuth Client ID

1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Select **Desktop app** as the application type
4. Enter a name: "Google Ads Reporter Desktop"
5. Click **Create**
6. A dialog will show your credentials:
   - **Client ID**: Copy this (ends with `.apps.googleusercontent.com`)
   - **Client Secret**: Copy this
7. Click **OK**

You can also download the JSON file for backup, but you'll only need the Client ID and Client Secret.

---

## Step 3: Generate a Refresh Token

The refresh token allows your application to access the API without requiring you to log in each time.

### 3.1 Create the Token Generator Script

Create a file called `get_refresh_token.py`:

```python
#!/usr/bin/env python3
"""
Generate OAuth2 refresh token for Google Ads API.

Run this script once to get your refresh token, then add it to config.yaml.
"""

from google_auth_oauthlib.flow import InstalledAppFlow

# Replace these with your OAuth credentials from Google Cloud Console
CLIENT_ID = "YOUR_CLIENT_ID.apps.googleusercontent.com"
CLIENT_SECRET = "YOUR_CLIENT_SECRET"

# Google Ads API scope
SCOPES = ["https://www.googleapis.com/auth/adwords"]

def main():
    # Create OAuth flow
    flow = InstalledAppFlow.from_client_config(
        {
            "installed": {
                "client_id": CLIENT_ID,
                "client_secret": CLIENT_SECRET,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        },
        scopes=SCOPES
    )

    # Run the OAuth flow (opens browser)
    credentials = flow.run_local_server(port=8080)

    print("\n" + "=" * 60)
    print("SUCCESS! Here is your refresh token:")
    print("=" * 60)
    print(f"\n{credentials.refresh_token}\n")
    print("=" * 60)
    print("Copy this token and add it to your config.yaml file")
    print("as the 'refresh_token' value under 'google_ads'")
    print("=" * 60)

if __name__ == "__main__":
    main()
```

### 3.2 Install Required Package

```bash
pip install google-auth-oauthlib
```

### 3.3 Run the Script

1. Replace `YOUR_CLIENT_ID` and `YOUR_CLIENT_SECRET` with your actual credentials
2. Run the script:
   ```bash
   python get_refresh_token.py
   ```
3. A browser window will open
4. Sign in with the Google account that has access to your Google Ads accounts
5. You may see a warning "This app isn't verified" - click **Continue** (it's your own app)
6. Grant the requested permissions
7. The script will display your refresh token
8. Copy the refresh token to your `config.yaml`

---

## Step 4: Find Your Customer IDs

### 4.1 Get Your Account IDs

1. Log in to [Google Ads](https://ads.google.com)
2. Your Customer ID is shown in the top right, formatted as `XXX-XXX-XXXX`
3. For configuration, remove the dashes: `XXXXXXXXXX`

### 4.2 For Manager (MCC) Accounts

If you manage multiple accounts through an MCC:

1. The MCC account ID goes in `login_customer_id`
2. Individual account IDs go in the `accounts` list

You can also use the tool to list accessible accounts:
```bash
python run_report.py --list-accounts
```

---

## Step 5: Configure the Tool

### 5.1 Create Your Configuration File

```bash
cp config.yaml.example config.yaml
```

### 5.2 Fill in Your Credentials

Edit `config.yaml` with your actual values:

```yaml
google_ads:
  developer_token: "AbCdEfGhIjKlMnOp"  # From Step 1
  client_id: "123456789-abc.apps.googleusercontent.com"  # From Step 2
  client_secret: "GOCSPX-abc123def456"  # From Step 2
  refresh_token: "1//0abc123def456..."  # From Step 3
  login_customer_id: "1234567890"  # Your MCC or main account ID

accounts:
  - customer_id: "1234567890"
    name: "NodeMaven - US"
  - customer_id: "2345678901"
    name: "NodeMaven - UK"
```

### 5.3 Install Dependencies

```bash
pip install -r requirements.txt
```

---

## Step 6: Verify Setup

### 6.1 Validate Configuration

```bash
python run_report.py --validate
```

This will:
- Test your API credentials
- Verify access to each configured account
- Report any issues

### 6.2 List Accessible Accounts

```bash
python run_report.py --list-accounts
```

### 6.3 Run a Test Report

```bash
python run_report.py --type weekly --verbose
```

---

## Scheduling Reports (Windows Task Scheduler)

### Create a Batch File

Create `run_weekly_report.bat`:

```batch
@echo off
cd /d "C:\path\to\google-ads-reporter"
call venv\Scripts\activate
python run_report.py --type weekly
```

### Schedule in Task Scheduler

1. Open **Task Scheduler** (search in Start menu)
2. Click **Create Basic Task**
3. Name: "Google Ads Weekly Report"
4. Trigger: Weekly, select day and time
5. Action: Start a program
6. Program: `C:\path\to\google-ads-reporter\run_weekly_report.bat`
7. Finish

---

## Scheduling Reports (Linux/Mac - Cron)

Edit crontab:
```bash
crontab -e
```

Add these lines:
```bash
# Weekly report every Monday at 8 AM
0 8 * * 1 cd /path/to/google-ads-reporter && /path/to/python run_report.py --type weekly

# Monthly report on the 1st of each month at 9 AM
0 9 1 * * cd /path/to/google-ads-reporter && /path/to/python run_report.py --type monthly
```

---

## Troubleshooting

### "Developer token is not approved"

Your developer token may still be in test mode. You can:
1. Use a test account to verify the setup
2. Wait for basic access approval (usually 24-48 hours)
3. Check the API Center in Google Ads for status

### "The customer account can't be accessed"

Possible causes:
- The account ID is incorrect (check for typos, remove dashes)
- Your login account doesn't have access to that customer
- The account is cancelled or suspended

### "Invalid OAuth credentials"

1. Verify client_id and client_secret match exactly
2. Generate a new refresh token
3. Make sure the OAuth consent screen is properly configured

### "Request had insufficient authentication scopes"

Regenerate your refresh token - the original may not have included the Google Ads scope.

### Rate Limits

If you hit rate limits:
1. The tool has automatic retry logic
2. Consider increasing the `retry_delay` in config
3. Apply for Standard Access if needed

---

## Security Best Practices

1. **Never commit `config.yaml`** - It's already in `.gitignore`
2. **Limit account access** - Only include accounts you need
3. **Use environment variables** - For production deployments
4. **Rotate credentials periodically** - Generate new refresh tokens
5. **Monitor API usage** - Check the Google Cloud Console

---

## Need Help?

- **Google Ads API Documentation**: https://developers.google.com/google-ads/api/docs/start
- **Python Client Library**: https://github.com/googleads/google-ads-python
- **API Support**: https://developers.google.com/google-ads/api/support
