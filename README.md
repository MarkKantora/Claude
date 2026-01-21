# Google Ads Reporting Automation

Automated extraction of Google Ads performance data with formatted Excel report generation for weekly and monthly analysis.

## Features

- **Multi-Account Support**: Report on multiple Google Ads accounts in a single run
- **Comprehensive Data Extraction**:
  - Campaign-level performance metrics
  - Ad group breakdown
  - Keyword performance with quality scores
  - Geographic performance by country/region
  - Search terms report
- **Period Comparisons**: Week-over-week and month-over-month analysis
- **Formatted Excel Reports**:
  - Multiple tabs for different data views
  - Professional formatting and styling
  - Conditional formatting (ROAS highlighting)
  - Auto-calculated metrics (CTR, CPA, ROAS)
- **Easy Scheduling**: Works with cron (Linux/Mac) or Task Scheduler (Windows)
- **Robust Error Handling**: Automatic retries, detailed logging

## Quick Start

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Set Up API Credentials

Follow the detailed instructions in [SETUP_GUIDE.md](SETUP_GUIDE.md) to:
1. Get your Google Ads Developer Token
2. Create OAuth credentials in Google Cloud Console
3. Generate a refresh token

### 3. Configure the Tool

```bash
cp config.yaml.example config.yaml
# Edit config.yaml with your credentials and account IDs
```

### 4. Run Your First Report

```bash
# Validate your setup
python run_report.py --validate

# Generate a weekly report
python run_report.py --type weekly

# Generate a monthly report
python run_report.py --type monthly
```

## Usage

```bash
# Basic usage
python run_report.py --type weekly
python run_report.py --type monthly
python run_report.py --type both

# Options
python run_report.py --type weekly --verbose          # Debug output
python run_report.py --type weekly --no-compare       # Skip comparison
python run_report.py --type weekly --days 14          # Custom date range
python run_report.py --type weekly --account 1234567890  # Specific account
python run_report.py --list-accounts                  # List accessible accounts
python run_report.py --validate                       # Validate configuration
```

## Report Output

Reports are saved to the `reports/` directory (configurable) with the format:
```
google_ads_weekly_2024-01-15_to_2024-01-21_20240122_090000.xlsx
```

### Excel Tabs

| Tab | Contents |
|-----|----------|
| Overview | Summary metrics, top campaigns |
| Campaigns | All campaign performance data |
| Ad Groups | Ad group level breakdown |
| Keywords | Keyword performance with quality scores |
| Geographic | Performance by location |
| Search Terms | Search query report |

### Metrics Included

- Impressions, Clicks, CTR
- Cost, CPC
- Conversions, Conversion Value
- CPA, ROAS
- Search impression share (keywords)
- Quality score (keywords)
- Period-over-period changes

## Configuration

See `config.yaml.example` for all available options:

- **Accounts**: List of Google Ads customer IDs to report on
- **Report Settings**: Output directory, enabled tabs, date ranges
- **Thresholds**: ROAS/CTR/CPA thresholds for conditional formatting
- **Filters**: Minimum impressions/clicks, campaign types to include
- **Logging**: Log level and file configuration

## Scheduling

### Windows Task Scheduler

Create a batch file `run_report.bat`:
```batch
@echo off
cd /d "C:\path\to\google-ads-reporter"
python run_report.py --type weekly
```

Schedule it in Task Scheduler to run weekly.

### Linux/Mac Cron

```bash
# Edit crontab
crontab -e

# Add entry for weekly report (Mondays at 8 AM)
0 8 * * 1 cd /path/to/reporter && python run_report.py --type weekly
```

## Project Structure

```
google-ads-reporter/
├── config.yaml.example      # Configuration template
├── requirements.txt         # Python dependencies
├── run_report.py           # Main entry point
├── get_refresh_token.py    # OAuth token generator
├── SETUP_GUIDE.md          # Detailed setup instructions
├── google_ads_reporter/    # Main package
│   ├── __init__.py
│   ├── client.py           # Google Ads API client
│   ├── extractors.py       # Data extraction logic
│   ├── reports.py          # Excel report generation
│   └── utils.py            # Utility functions
└── reports/                # Generated reports (gitignored)
```

## Requirements

- Python 3.9+
- Google Ads account with Admin access
- Google Cloud Platform project with Google Ads API enabled

## Troubleshooting

See the Troubleshooting section in [SETUP_GUIDE.md](SETUP_GUIDE.md) for common issues.

## Security

- Never commit `config.yaml` (contains API credentials)
- The config file is excluded via `.gitignore`
- Consider using environment variables for production deployments
