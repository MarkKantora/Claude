"""
Google Ads Reporting Automation

A comprehensive tool for extracting Google Ads performance data
and generating formatted Excel reports for analysis.

Modules:
    - client: Google Ads API client wrapper
    - extractors: Data extraction functions for various report types
    - reports: Excel report generation with formatting
    - utils: Utility functions for configuration and logging
"""

__version__ = "1.0.0"
__author__ = "NodeMaven Team"

from .client import GoogleAdsClient
from .extractors import DataExtractor
from .reports import ReportGenerator

__all__ = ["GoogleAdsClient", "DataExtractor", "ReportGenerator"]
