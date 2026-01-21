#!/usr/bin/env python3
"""
Google Ads Reporting Automation - Main Entry Point

This script extracts Google Ads performance data and generates formatted
Excel reports for weekly and monthly analysis.

Usage:
    python run_report.py --type weekly
    python run_report.py --type monthly
    python run_report.py --type weekly --config custom_config.yaml
    python run_report.py --type weekly --account 1234567890

For more options:
    python run_report.py --help
"""

import argparse
import sys
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional

import pandas as pd
from tqdm import tqdm

from google_ads_reporter.client import GoogleAdsClient
from google_ads_reporter.extractors import DataExtractor, DateRange
from google_ads_reporter.reports import ReportGenerator
from google_ads_reporter.utils import (
    format_customer_id,
    format_customer_id_display,
    get_date_ranges,
    load_config,
    setup_logging,
)


def parse_arguments() -> argparse.Namespace:
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(
        description="Generate Google Ads performance reports",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s --type weekly              Generate weekly report for all accounts
  %(prog)s --type monthly             Generate monthly report for all accounts
  %(prog)s --type weekly --no-compare Skip week-over-week comparison
  %(prog)s --account 1234567890       Report for specific account only
  %(prog)s --list-accounts            List all accessible accounts
        """
    )

    parser.add_argument(
        "--type", "-t",
        choices=["weekly", "monthly", "both"],
        default="weekly",
        help="Type of report to generate (default: weekly)"
    )

    parser.add_argument(
        "--config", "-c",
        default="config.yaml",
        help="Path to configuration file (default: config.yaml)"
    )

    parser.add_argument(
        "--account", "-a",
        help="Specific account ID to report on (overrides config)"
    )

    parser.add_argument(
        "--days", "-d",
        type=int,
        help="Number of days to include in report (overrides config)"
    )

    parser.add_argument(
        "--no-compare",
        action="store_true",
        help="Skip period-over-period comparison"
    )

    parser.add_argument(
        "--output", "-o",
        help="Output directory for reports (overrides config)"
    )

    parser.add_argument(
        "--list-accounts",
        action="store_true",
        help="List all accessible accounts and exit"
    )

    parser.add_argument(
        "--validate",
        action="store_true",
        help="Validate configuration and account access, then exit"
    )

    parser.add_argument(
        "--verbose", "-v",
        action="store_true",
        help="Enable verbose (debug) logging"
    )

    return parser.parse_args()


def list_accessible_accounts(client: GoogleAdsClient, logger) -> None:
    """List all accessible accounts."""
    logger.info("Fetching accessible accounts...")
    accounts = client.get_accessible_accounts()

    if not accounts:
        print("\nNo accessible accounts found.")
        print("This could mean:")
        print("  - The login_customer_id is not a manager account")
        print("  - There are no linked accounts")
        print("  - There's an authentication issue")
        return

    print(f"\nFound {len(accounts)} accessible account(s):\n")
    print(f"{'Customer ID':<15} {'Account Name':<50}")
    print("-" * 65)

    for account in accounts:
        cid = format_customer_id_display(account["customer_id"])
        name = account["descriptive_name"][:50]
        print(f"{cid:<15} {name:<50}")


def validate_configuration(client: GoogleAdsClient, config: Dict, logger) -> bool:
    """Validate configuration and account access."""
    logger.info("Validating configuration...")

    accounts = config.get("accounts", [])
    if not accounts:
        logger.error("No accounts configured in config.yaml")
        return False

    print("\nValidating account access:\n")
    all_valid = True

    for account in accounts:
        customer_id = format_customer_id(account["customer_id"])
        name = account.get("name", "Unnamed")

        is_valid = client.validate_account_access(customer_id)

        status = "✓ Valid" if is_valid else "✗ Invalid"
        print(f"  {status}: {name} ({format_customer_id_display(customer_id)})")

        if not is_valid:
            all_valid = False

    if all_valid:
        print("\n✓ All accounts are accessible!")
    else:
        print("\n✗ Some accounts could not be accessed.")
        print("  Please verify the account IDs and your access permissions.")

    return all_valid


def run_report(
    report_type: str,
    client: GoogleAdsClient,
    extractor: DataExtractor,
    generator: ReportGenerator,
    config: Dict,
    args: argparse.Namespace,
    logger
) -> Optional[str]:
    """
    Run a report generation job.

    Args:
        report_type: Type of report (weekly or monthly)
        client: Google Ads API client
        extractor: Data extractor instance
        generator: Report generator instance
        config: Configuration dictionary
        args: Command line arguments
        logger: Logger instance

    Returns:
        Path to the generated report, or None if failed
    """
    report_config = config.get("reports", {}).get(report_type, {})

    if not report_config.get("enabled", True):
        logger.info(f"{report_type.title()} report is disabled in configuration")
        return None

    # Determine date range
    days = args.days if args.days else report_config.get("days", 7 if report_type == "weekly" else 30)
    include_comparison = not args.no_compare and report_config.get("include_comparison", True)

    current_range, comparison_range = get_date_ranges(days, include_comparison)

    logger.info(f"Generating {report_type} report")
    logger.info(f"  Current period: {current_range[0]} to {current_range[1]}")
    if comparison_range:
        logger.info(f"  Comparison period: {comparison_range[0]} to {comparison_range[1]}")

    # Determine accounts to process
    if args.account:
        accounts = [{"customer_id": args.account, "name": "Custom Account"}]
    else:
        accounts = config.get("accounts", [])

    if not accounts:
        logger.error("No accounts to process")
        return None

    # Collect all data
    all_data = {
        "campaigns": [],
        "ad_groups": [],
        "keywords": [],
        "geographic": [],
        "search_terms": []
    }

    tabs_config = config.get("reports", {}).get("tabs", {})

    logger.info(f"Processing {len(accounts)} account(s)...")

    for account in tqdm(accounts, desc="Extracting data"):
        customer_id = format_customer_id(account["customer_id"])
        account_name = account.get("name", format_customer_id_display(customer_id))

        try:
            # Validate access first
            if not client.validate_account_access(customer_id):
                logger.warning(f"Skipping inaccessible account: {account_name}")
                continue

            current_date_range = DateRange(current_range[0], current_range[1])

            if comparison_range:
                comparison_date_range = DateRange(comparison_range[0], comparison_range[1])
                data = extractor.extract_comparison_data(
                    customer_id,
                    current_date_range,
                    comparison_date_range,
                    account_name
                )
            else:
                data = extractor.extract_all_data(
                    customer_id,
                    current_date_range,
                    account_name,
                    tabs_config
                )

            # Aggregate data
            for key in all_data:
                if key in data and not data[key].empty:
                    all_data[key].append(data[key])

        except Exception as e:
            logger.error(f"Error processing account {account_name}: {e}")
            continue

    # Combine all DataFrames
    combined_data = {}
    for key, dfs in all_data.items():
        if dfs:
            combined_data[key] = pd.concat(dfs, ignore_index=True)
        else:
            combined_data[key] = pd.DataFrame()

    # Check if we have any data
    if all(df.empty for df in combined_data.values()):
        logger.error("No data extracted from any account")
        return None

    # Generate report
    try:
        report_path = generator.generate_report(
            combined_data,
            report_type,
            current_range,
            comparison_range
        )
        return report_path

    except Exception as e:
        logger.error(f"Error generating report: {e}")
        raise


def main():
    """Main entry point."""
    args = parse_arguments()

    # Load configuration
    try:
        config = load_config(args.config)
    except FileNotFoundError as e:
        print(f"Error: {e}")
        print("\nTo get started:")
        print("  1. Copy config.yaml.example to config.yaml")
        print("  2. Fill in your Google Ads API credentials")
        print("  3. Add your account IDs")
        print("\nSee SETUP_GUIDE.md for detailed instructions.")
        sys.exit(1)
    except ValueError as e:
        print(f"Configuration error: {e}")
        sys.exit(1)

    # Override logging level if verbose
    if args.verbose:
        config.setdefault("logging", {})["level"] = "DEBUG"

    # Override output directory if specified
    if args.output:
        config.setdefault("reports", {})["output_directory"] = args.output

    # Setup logging
    logger = setup_logging(config)

    logger.info("=" * 60)
    logger.info("Google Ads Reporting Automation")
    logger.info("=" * 60)

    # Initialize API client
    try:
        client = GoogleAdsClient(config)
        client.connect()
    except Exception as e:
        logger.error(f"Failed to initialize Google Ads client: {e}")
        logger.error("Please verify your API credentials in config.yaml")
        sys.exit(1)

    # Handle special modes
    if args.list_accounts:
        list_accessible_accounts(client, logger)
        return

    if args.validate:
        success = validate_configuration(client, config, logger)
        sys.exit(0 if success else 1)

    # Initialize components
    extractor = DataExtractor(client, config)
    generator = ReportGenerator(config)

    # Generate reports
    reports_generated = []

    report_types = ["weekly", "monthly"] if args.type == "both" else [args.type]

    for report_type in report_types:
        try:
            report_path = run_report(
                report_type,
                client,
                extractor,
                generator,
                config,
                args,
                logger
            )
            if report_path:
                reports_generated.append(report_path)

        except Exception as e:
            logger.error(f"Failed to generate {report_type} report: {e}")
            if args.verbose:
                import traceback
                traceback.print_exc()

    # Summary
    logger.info("=" * 60)
    if reports_generated:
        logger.info("Reports generated successfully:")
        for path in reports_generated:
            logger.info(f"  - {path}")
    else:
        logger.warning("No reports were generated")

    logger.info("=" * 60)


if __name__ == "__main__":
    main()
