#!/usr/bin/env python3
"""
Generate OAuth2 refresh token for Google Ads API.

This script helps you obtain a refresh token that allows the reporting
tool to access the Google Ads API without requiring interactive login.

Prerequisites:
    1. Create OAuth credentials in Google Cloud Console
    2. Enable the Google Ads API for your project
    3. Configure the OAuth consent screen

Usage:
    1. Fill in your CLIENT_ID and CLIENT_SECRET below
    2. Run: python get_refresh_token.py
    3. Follow the browser prompts to authorize
    4. Copy the refresh token to your config.yaml

Note:
    You only need to run this script once. The refresh token can be
    reused until it's revoked or expires (which is rare).
"""

import sys

try:
    from google_auth_oauthlib.flow import InstalledAppFlow
except ImportError:
    print("Error: google-auth-oauthlib is not installed.")
    print("Install it with: pip install google-auth-oauthlib")
    sys.exit(1)


# =============================================================================
# CONFIGURATION - Fill in your OAuth credentials from Google Cloud Console
# =============================================================================

CLIENT_ID = "YOUR_CLIENT_ID.apps.googleusercontent.com"
CLIENT_SECRET = "YOUR_CLIENT_SECRET"

# =============================================================================
# Do not modify below this line
# =============================================================================

# Google Ads API scope
SCOPES = ["https://www.googleapis.com/auth/adwords"]


def main():
    """Run the OAuth flow and display the refresh token."""

    # Validate configuration
    if "YOUR_CLIENT_ID" in CLIENT_ID or "YOUR_CLIENT_SECRET" in CLIENT_SECRET:
        print("=" * 60)
        print("ERROR: Please configure your OAuth credentials!")
        print("=" * 60)
        print()
        print("Edit this file and replace:")
        print("  - CLIENT_ID with your OAuth client ID")
        print("  - CLIENT_SECRET with your OAuth client secret")
        print()
        print("Get these from Google Cloud Console:")
        print("  https://console.cloud.google.com/apis/credentials")
        print()
        print("See SETUP_GUIDE.md for detailed instructions.")
        print("=" * 60)
        sys.exit(1)

    print("=" * 60)
    print("Google Ads API - Refresh Token Generator")
    print("=" * 60)
    print()
    print("This script will open a browser window for you to authorize")
    print("access to the Google Ads API.")
    print()
    print("Make sure to sign in with an account that has access to")
    print("the Google Ads accounts you want to report on.")
    print()
    input("Press Enter to continue...")

    # Create OAuth flow configuration
    client_config = {
        "installed": {
            "client_id": CLIENT_ID,
            "client_secret": CLIENT_SECRET,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": ["http://localhost"]
        }
    }

    # Create the flow
    flow = InstalledAppFlow.from_client_config(
        client_config,
        scopes=SCOPES
    )

    try:
        # Run the OAuth flow - this opens a browser
        print()
        print("Opening browser for authorization...")
        print("(If the browser doesn't open, check the terminal for a URL)")
        print()

        credentials = flow.run_local_server(
            port=8080,
            prompt="consent",
            success_message=(
                "Authorization successful! You can close this window "
                "and return to the terminal."
            )
        )

        # Display the refresh token
        print()
        print("=" * 60)
        print("SUCCESS! Authorization complete.")
        print("=" * 60)
        print()
        print("Your refresh token is:")
        print()
        print("-" * 60)
        print(credentials.refresh_token)
        print("-" * 60)
        print()
        print("IMPORTANT: Copy this token and add it to your config.yaml")
        print("file as the 'refresh_token' value under 'google_ads'.")
        print()
        print("Example:")
        print("  google_ads:")
        print("    developer_token: \"...\"")
        print("    client_id: \"...\"")
        print("    client_secret: \"...\"")
        print(f"    refresh_token: \"{credentials.refresh_token}\"")
        print()
        print("=" * 60)

    except Exception as e:
        print()
        print("=" * 60)
        print("ERROR: Authorization failed")
        print("=" * 60)
        print()
        print(f"Error details: {e}")
        print()
        print("Common issues:")
        print("  - Browser didn't open: Copy the URL from above and paste in browser")
        print("  - 'App not verified': Click 'Advanced' then 'Go to app'")
        print("  - Wrong account: Make sure to sign in with the correct Google account")
        print("  - Port in use: Another application may be using port 8080")
        print()
        sys.exit(1)


if __name__ == "__main__":
    main()
