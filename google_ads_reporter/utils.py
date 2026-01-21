"""
Utility functions for configuration management, logging, and common operations.
"""

import logging
import os
import sys
from datetime import datetime, timedelta
from logging.handlers import RotatingFileHandler
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import yaml


def load_config(config_path: str = "config.yaml") -> Dict[str, Any]:
    """
    Load configuration from YAML file.

    Args:
        config_path: Path to the configuration file

    Returns:
        Dictionary containing configuration values

    Raises:
        FileNotFoundError: If config file doesn't exist
        yaml.YAMLError: If config file is invalid
    """
    config_file = Path(config_path)

    if not config_file.exists():
        raise FileNotFoundError(
            f"Configuration file not found: {config_path}\n"
            f"Please copy config.yaml.example to config.yaml and fill in your values."
        )

    with open(config_file, "r", encoding="utf-8") as f:
        config = yaml.safe_load(f)

    # Validate required fields
    _validate_config(config)

    return config


def _validate_config(config: Dict[str, Any]) -> None:
    """Validate that required configuration fields are present."""
    required_fields = [
        ("google_ads", "developer_token"),
        ("google_ads", "client_id"),
        ("google_ads", "client_secret"),
        ("google_ads", "refresh_token"),
        ("accounts",),
    ]

    for field_path in required_fields:
        value = config
        for key in field_path:
            if key not in value:
                raise ValueError(
                    f"Missing required configuration field: {'.'.join(field_path)}"
                )
            value = value[key]

        # Check for placeholder values
        if isinstance(value, str) and "YOUR_" in value:
            raise ValueError(
                f"Please replace placeholder value in config for: {'.'.join(field_path)}"
            )


def setup_logging(config: Dict[str, Any]) -> logging.Logger:
    """
    Set up logging based on configuration.

    Args:
        config: Configuration dictionary

    Returns:
        Configured logger instance
    """
    log_config = config.get("logging", {})
    log_level = getattr(logging, log_config.get("level", "INFO").upper())
    log_file = log_config.get("file")
    max_size_mb = log_config.get("max_size_mb", 10)
    backup_count = log_config.get("backup_count", 5)

    # Create logger
    logger = logging.getLogger("google_ads_reporter")
    logger.setLevel(log_level)

    # Clear any existing handlers
    logger.handlers.clear()

    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(log_level)
    console_format = logging.Formatter(
        "%(asctime)s | %(levelname)-8s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    console_handler.setFormatter(console_format)
    logger.addHandler(console_handler)

    # File handler (if configured)
    if log_file:
        log_path = Path(log_file)
        log_path.parent.mkdir(parents=True, exist_ok=True)

        file_handler = RotatingFileHandler(
            log_path,
            maxBytes=max_size_mb * 1024 * 1024,
            backupCount=backup_count
        )
        file_handler.setLevel(log_level)
        file_format = logging.Formatter(
            "%(asctime)s | %(levelname)-8s | %(name)s | %(funcName)s | %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S"
        )
        file_handler.setFormatter(file_format)
        logger.addHandler(file_handler)

    return logger


def get_date_ranges(
    days: int = 7,
    include_comparison: bool = True
) -> Tuple[Tuple[str, str], Optional[Tuple[str, str]]]:
    """
    Calculate date ranges for reporting.

    Args:
        days: Number of days for the current period
        include_comparison: Whether to include a comparison period

    Returns:
        Tuple of (current_range, comparison_range) where each range is (start_date, end_date)
        comparison_range is None if include_comparison is False
    """
    today = datetime.now().date()

    # Current period: yesterday back N days (to ensure complete data)
    current_end = today - timedelta(days=1)
    current_start = current_end - timedelta(days=days - 1)

    current_range = (
        current_start.strftime("%Y-%m-%d"),
        current_end.strftime("%Y-%m-%d")
    )

    if not include_comparison:
        return current_range, None

    # Comparison period: immediately before current period
    comparison_end = current_start - timedelta(days=1)
    comparison_start = comparison_end - timedelta(days=days - 1)

    comparison_range = (
        comparison_start.strftime("%Y-%m-%d"),
        comparison_end.strftime("%Y-%m-%d")
    )

    return current_range, comparison_range


def format_customer_id(customer_id: str) -> str:
    """
    Format customer ID by removing dashes if present.

    Args:
        customer_id: Customer ID with or without dashes

    Returns:
        Customer ID without dashes
    """
    return str(customer_id).replace("-", "")


def format_customer_id_display(customer_id: str) -> str:
    """
    Format customer ID for display with dashes.

    Args:
        customer_id: Customer ID without dashes

    Returns:
        Customer ID formatted as XXX-XXX-XXXX
    """
    cid = format_customer_id(customer_id)
    if len(cid) == 10:
        return f"{cid[:3]}-{cid[3:6]}-{cid[6:]}"
    return cid


def calculate_metrics(
    impressions: int,
    clicks: int,
    cost: float,
    conversions: float,
    conversion_value: float
) -> Dict[str, float]:
    """
    Calculate derived metrics from raw data.

    Args:
        impressions: Number of impressions
        clicks: Number of clicks
        cost: Total cost (in micros, will be converted)
        conversions: Number of conversions
        conversion_value: Total conversion value

    Returns:
        Dictionary with calculated metrics: ctr, cpc, cpa, roas
    """
    # Convert cost from micros to actual currency
    cost_actual = cost / 1_000_000 if cost > 1000 else cost

    metrics = {
        "ctr": (clicks / impressions * 100) if impressions > 0 else 0.0,
        "cpc": (cost_actual / clicks) if clicks > 0 else 0.0,
        "cpa": (cost_actual / conversions) if conversions > 0 else 0.0,
        "roas": (conversion_value / cost_actual) if cost_actual > 0 else 0.0,
    }

    return metrics


def calculate_change(current: float, previous: float) -> Optional[float]:
    """
    Calculate percentage change between two values.

    Args:
        current: Current period value
        previous: Previous period value

    Returns:
        Percentage change, or None if previous is 0
    """
    if previous == 0:
        return None if current == 0 else float('inf')
    return ((current - previous) / previous) * 100


def safe_divide(numerator: float, denominator: float, default: float = 0.0) -> float:
    """
    Safely divide two numbers, returning default if denominator is 0.

    Args:
        numerator: The numerator
        denominator: The denominator
        default: Value to return if denominator is 0

    Returns:
        Result of division or default value
    """
    if denominator == 0:
        return default
    return numerator / denominator


def ensure_directory(path: str) -> Path:
    """
    Ensure a directory exists, creating it if necessary.

    Args:
        path: Directory path

    Returns:
        Path object for the directory
    """
    dir_path = Path(path)
    dir_path.mkdir(parents=True, exist_ok=True)
    return dir_path


def generate_report_filename(
    report_type: str,
    account_name: Optional[str] = None,
    date_range: Optional[Tuple[str, str]] = None
) -> str:
    """
    Generate a filename for a report.

    Args:
        report_type: Type of report (weekly, monthly)
        account_name: Optional account name to include
        date_range: Optional date range tuple (start, end)

    Returns:
        Generated filename
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    parts = ["google_ads", report_type]

    if account_name:
        # Sanitize account name for filename
        safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in account_name)
        parts.append(safe_name)

    if date_range:
        parts.append(f"{date_range[0]}_to_{date_range[1]}")

    parts.append(timestamp)

    return "_".join(parts) + ".xlsx"


def micros_to_currency(micros: int) -> float:
    """
    Convert Google Ads micros to currency value.

    Args:
        micros: Value in micros (1/1,000,000 of currency unit)

    Returns:
        Actual currency value
    """
    return micros / 1_000_000


def format_percentage(value: float, decimals: int = 2) -> str:
    """
    Format a value as a percentage string.

    Args:
        value: Value to format (already as percentage, e.g., 5.25 for 5.25%)
        decimals: Number of decimal places

    Returns:
        Formatted percentage string
    """
    return f"{value:.{decimals}f}%"


def format_currency(value: float, decimals: int = 2) -> str:
    """
    Format a value as currency.

    Args:
        value: Currency value
        decimals: Number of decimal places

    Returns:
        Formatted currency string
    """
    return f"${value:,.{decimals}f}"
