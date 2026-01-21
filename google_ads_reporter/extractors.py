"""
Data extraction module for Google Ads reports.

Contains GAQL queries and data extraction logic for various report types:
- Campaign performance
- Ad group performance
- Keyword performance
- Geographic performance
- Search terms report
"""

import logging
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd

from .client import GoogleAdsClient
from .utils import calculate_change, micros_to_currency, safe_divide

logger = logging.getLogger("google_ads_reporter")


@dataclass
class DateRange:
    """Represents a date range for reporting."""
    start_date: str
    end_date: str

    def to_gaql(self) -> str:
        """Convert to GAQL date format."""
        return f"segments.date BETWEEN '{self.start_date}' AND '{self.end_date}'"


class DataExtractor:
    """
    Extracts performance data from Google Ads API.

    Provides methods for extracting different types of reports with
    consistent data formatting and metric calculations.
    """

    def __init__(self, client: GoogleAdsClient, config: Dict[str, Any]):
        """
        Initialize the data extractor.

        Args:
            client: Initialized GoogleAdsClient instance
            config: Configuration dictionary
        """
        self.client = client
        self.config = config
        self.filters = config.get("filters", {})

    def extract_campaign_data(
        self,
        customer_id: str,
        date_range: DateRange,
        account_name: str = ""
    ) -> pd.DataFrame:
        """
        Extract campaign-level performance data.

        Args:
            customer_id: Google Ads customer ID
            date_range: Date range for the report
            account_name: Optional account name for labeling

        Returns:
            DataFrame with campaign performance metrics
        """
        logger.info(f"Extracting campaign data for {customer_id} ({date_range.start_date} to {date_range.end_date})")

        query = f"""
            SELECT
                campaign.id,
                campaign.name,
                campaign.status,
                campaign.advertising_channel_type,
                campaign.bidding_strategy_type,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions,
                metrics.conversions_value,
                metrics.all_conversions,
                metrics.all_conversions_value
            FROM campaign
            WHERE {date_range.to_gaql()}
                AND campaign.status != 'REMOVED'
            ORDER BY metrics.cost_micros DESC
        """

        results = self.client.execute_query(customer_id, query)

        data = []
        for row in results:
            impressions = row.metrics.impressions
            clicks = row.metrics.clicks
            cost = micros_to_currency(row.metrics.cost_micros)
            conversions = row.metrics.conversions
            conv_value = row.metrics.conversions_value

            # Apply filters
            if impressions < self.filters.get("min_impressions", 0):
                continue
            if clicks < self.filters.get("min_clicks", 0):
                continue

            data.append({
                "account": account_name,
                "campaign_id": row.campaign.id,
                "campaign_name": row.campaign.name,
                "campaign_status": row.campaign.status.name,
                "campaign_type": row.campaign.advertising_channel_type.name,
                "bidding_strategy": row.campaign.bidding_strategy_type.name,
                "impressions": impressions,
                "clicks": clicks,
                "ctr": safe_divide(clicks, impressions) * 100,
                "cost": cost,
                "cpc": safe_divide(cost, clicks),
                "conversions": conversions,
                "conversion_value": conv_value,
                "cpa": safe_divide(cost, conversions),
                "roas": safe_divide(conv_value, cost),
                "date_start": date_range.start_date,
                "date_end": date_range.end_date
            })

        df = pd.DataFrame(data)
        logger.info(f"Extracted {len(df)} campaigns")
        return df

    def extract_ad_group_data(
        self,
        customer_id: str,
        date_range: DateRange,
        account_name: str = ""
    ) -> pd.DataFrame:
        """
        Extract ad group-level performance data.

        Args:
            customer_id: Google Ads customer ID
            date_range: Date range for the report
            account_name: Optional account name for labeling

        Returns:
            DataFrame with ad group performance metrics
        """
        logger.info(f"Extracting ad group data for {customer_id}")

        query = f"""
            SELECT
                campaign.id,
                campaign.name,
                ad_group.id,
                ad_group.name,
                ad_group.status,
                ad_group.type,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions,
                metrics.conversions_value
            FROM ad_group
            WHERE {date_range.to_gaql()}
                AND campaign.status != 'REMOVED'
                AND ad_group.status != 'REMOVED'
            ORDER BY metrics.cost_micros DESC
        """

        results = self.client.execute_query(customer_id, query)

        data = []
        for row in results:
            impressions = row.metrics.impressions
            clicks = row.metrics.clicks
            cost = micros_to_currency(row.metrics.cost_micros)
            conversions = row.metrics.conversions
            conv_value = row.metrics.conversions_value

            if impressions < self.filters.get("min_impressions", 0):
                continue

            data.append({
                "account": account_name,
                "campaign_id": row.campaign.id,
                "campaign_name": row.campaign.name,
                "ad_group_id": row.ad_group.id,
                "ad_group_name": row.ad_group.name,
                "ad_group_status": row.ad_group.status.name,
                "ad_group_type": row.ad_group.type.name,
                "impressions": impressions,
                "clicks": clicks,
                "ctr": safe_divide(clicks, impressions) * 100,
                "cost": cost,
                "cpc": safe_divide(cost, clicks),
                "conversions": conversions,
                "conversion_value": conv_value,
                "cpa": safe_divide(cost, conversions),
                "roas": safe_divide(conv_value, cost)
            })

        df = pd.DataFrame(data)
        logger.info(f"Extracted {len(df)} ad groups")
        return df

    def extract_keyword_data(
        self,
        customer_id: str,
        date_range: DateRange,
        account_name: str = ""
    ) -> pd.DataFrame:
        """
        Extract keyword-level performance data.

        Args:
            customer_id: Google Ads customer ID
            date_range: Date range for the report
            account_name: Optional account name for labeling

        Returns:
            DataFrame with keyword performance metrics
        """
        logger.info(f"Extracting keyword data for {customer_id}")

        query = f"""
            SELECT
                campaign.id,
                campaign.name,
                ad_group.id,
                ad_group.name,
                ad_group_criterion.keyword.text,
                ad_group_criterion.keyword.match_type,
                ad_group_criterion.status,
                ad_group_criterion.quality_info.quality_score,
                ad_group_criterion.quality_info.creative_quality_score,
                ad_group_criterion.quality_info.post_click_quality_score,
                ad_group_criterion.quality_info.search_predicted_ctr,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions,
                metrics.conversions_value,
                metrics.search_impression_share,
                metrics.search_top_impression_share,
                metrics.search_absolute_top_impression_share
            FROM keyword_view
            WHERE {date_range.to_gaql()}
                AND campaign.status != 'REMOVED'
                AND ad_group.status != 'REMOVED'
                AND ad_group_criterion.status != 'REMOVED'
            ORDER BY metrics.cost_micros DESC
        """

        results = self.client.execute_query(customer_id, query)

        data = []
        for row in results:
            impressions = row.metrics.impressions
            clicks = row.metrics.clicks
            cost = micros_to_currency(row.metrics.cost_micros)
            conversions = row.metrics.conversions
            conv_value = row.metrics.conversions_value

            if impressions < self.filters.get("min_impressions", 0):
                continue

            # Quality score might not be available for all keywords
            quality_score = None
            if row.ad_group_criterion.quality_info.quality_score:
                quality_score = row.ad_group_criterion.quality_info.quality_score

            data.append({
                "account": account_name,
                "campaign_name": row.campaign.name,
                "ad_group_name": row.ad_group.name,
                "keyword": row.ad_group_criterion.keyword.text,
                "match_type": row.ad_group_criterion.keyword.match_type.name,
                "status": row.ad_group_criterion.status.name,
                "quality_score": quality_score,
                "impressions": impressions,
                "clicks": clicks,
                "ctr": safe_divide(clicks, impressions) * 100,
                "cost": cost,
                "cpc": safe_divide(cost, clicks),
                "conversions": conversions,
                "conversion_value": conv_value,
                "cpa": safe_divide(cost, conversions),
                "roas": safe_divide(conv_value, cost),
                "search_impr_share": row.metrics.search_impression_share or 0,
                "search_top_impr_share": row.metrics.search_top_impression_share or 0,
                "search_abs_top_impr_share": row.metrics.search_absolute_top_impression_share or 0
            })

        df = pd.DataFrame(data)
        logger.info(f"Extracted {len(df)} keywords")
        return df

    def extract_geographic_data(
        self,
        customer_id: str,
        date_range: DateRange,
        account_name: str = ""
    ) -> pd.DataFrame:
        """
        Extract geographic performance data.

        Args:
            customer_id: Google Ads customer ID
            date_range: Date range for the report
            account_name: Optional account name for labeling

        Returns:
            DataFrame with geographic performance metrics
        """
        logger.info(f"Extracting geographic data for {customer_id}")

        query = f"""
            SELECT
                campaign.id,
                campaign.name,
                geographic_view.country_criterion_id,
                geographic_view.location_type,
                geo_target_constant.name,
                geo_target_constant.country_code,
                geo_target_constant.target_type,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions,
                metrics.conversions_value
            FROM geographic_view
            WHERE {date_range.to_gaql()}
                AND campaign.status != 'REMOVED'
            ORDER BY metrics.cost_micros DESC
        """

        results = self.client.execute_query(customer_id, query)

        data = []
        for row in results:
            impressions = row.metrics.impressions
            clicks = row.metrics.clicks
            cost = micros_to_currency(row.metrics.cost_micros)
            conversions = row.metrics.conversions
            conv_value = row.metrics.conversions_value

            if impressions < self.filters.get("min_impressions", 0):
                continue

            data.append({
                "account": account_name,
                "campaign_name": row.campaign.name,
                "location_name": row.geo_target_constant.name if row.geo_target_constant.name else "Unknown",
                "country_code": row.geo_target_constant.country_code if row.geo_target_constant.country_code else "",
                "location_type": row.geo_target_constant.target_type if row.geo_target_constant.target_type else "",
                "impressions": impressions,
                "clicks": clicks,
                "ctr": safe_divide(clicks, impressions) * 100,
                "cost": cost,
                "cpc": safe_divide(cost, clicks),
                "conversions": conversions,
                "conversion_value": conv_value,
                "cpa": safe_divide(cost, conversions),
                "roas": safe_divide(conv_value, cost)
            })

        df = pd.DataFrame(data)
        logger.info(f"Extracted {len(df)} geographic entries")
        return df

    def extract_search_terms_data(
        self,
        customer_id: str,
        date_range: DateRange,
        account_name: str = ""
    ) -> pd.DataFrame:
        """
        Extract search terms report data.

        Args:
            customer_id: Google Ads customer ID
            date_range: Date range for the report
            account_name: Optional account name for labeling

        Returns:
            DataFrame with search terms performance metrics
        """
        logger.info(f"Extracting search terms data for {customer_id}")

        query = f"""
            SELECT
                campaign.id,
                campaign.name,
                ad_group.id,
                ad_group.name,
                search_term_view.search_term,
                search_term_view.status,
                segments.keyword.info.text,
                segments.keyword.info.match_type,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions,
                metrics.conversions_value
            FROM search_term_view
            WHERE {date_range.to_gaql()}
                AND campaign.status != 'REMOVED'
            ORDER BY metrics.cost_micros DESC
        """

        results = self.client.execute_query(customer_id, query)

        data = []
        for row in results:
            impressions = row.metrics.impressions
            clicks = row.metrics.clicks
            cost = micros_to_currency(row.metrics.cost_micros)
            conversions = row.metrics.conversions
            conv_value = row.metrics.conversions_value

            if impressions < self.filters.get("min_impressions", 0):
                continue

            data.append({
                "account": account_name,
                "campaign_name": row.campaign.name,
                "ad_group_name": row.ad_group.name,
                "search_term": row.search_term_view.search_term,
                "status": row.search_term_view.status.name,
                "matched_keyword": row.segments.keyword.info.text if row.segments.keyword.info.text else "",
                "match_type": row.segments.keyword.info.match_type.name if row.segments.keyword.info.match_type else "",
                "impressions": impressions,
                "clicks": clicks,
                "ctr": safe_divide(clicks, impressions) * 100,
                "cost": cost,
                "cpc": safe_divide(cost, clicks),
                "conversions": conversions,
                "conversion_value": conv_value,
                "cpa": safe_divide(cost, conversions),
                "roas": safe_divide(conv_value, cost)
            })

        df = pd.DataFrame(data)
        logger.info(f"Extracted {len(df)} search terms")
        return df

    def extract_all_data(
        self,
        customer_id: str,
        date_range: DateRange,
        account_name: str = "",
        tabs_config: Optional[Dict[str, bool]] = None
    ) -> Dict[str, pd.DataFrame]:
        """
        Extract all report data for a customer.

        Args:
            customer_id: Google Ads customer ID
            date_range: Date range for the report
            account_name: Optional account name for labeling
            tabs_config: Optional dict specifying which tabs to include

        Returns:
            Dictionary mapping report names to DataFrames
        """
        if tabs_config is None:
            tabs_config = {
                "campaigns": True,
                "ad_groups": True,
                "keywords": True,
                "geographic": True,
                "search_terms": True
            }

        data = {}

        if tabs_config.get("campaigns", True):
            data["campaigns"] = self.extract_campaign_data(
                customer_id, date_range, account_name
            )

        if tabs_config.get("ad_groups", True):
            data["ad_groups"] = self.extract_ad_group_data(
                customer_id, date_range, account_name
            )

        if tabs_config.get("keywords", True):
            data["keywords"] = self.extract_keyword_data(
                customer_id, date_range, account_name
            )

        if tabs_config.get("geographic", True):
            data["geographic"] = self.extract_geographic_data(
                customer_id, date_range, account_name
            )

        if tabs_config.get("search_terms", True):
            data["search_terms"] = self.extract_search_terms_data(
                customer_id, date_range, account_name
            )

        return data

    def extract_comparison_data(
        self,
        customer_id: str,
        current_range: DateRange,
        comparison_range: DateRange,
        account_name: str = ""
    ) -> Dict[str, pd.DataFrame]:
        """
        Extract data for both periods and calculate comparisons.

        Args:
            customer_id: Google Ads customer ID
            current_range: Current period date range
            comparison_range: Comparison period date range
            account_name: Optional account name for labeling

        Returns:
            Dictionary with DataFrames including comparison metrics
        """
        logger.info(f"Extracting comparison data for {customer_id}")

        # Extract current period
        current_data = self.extract_all_data(
            customer_id, current_range, account_name
        )

        # Extract comparison period
        comparison_data = self.extract_all_data(
            customer_id, comparison_range, account_name
        )

        # Merge and calculate changes
        result = {}
        for report_name, current_df in current_data.items():
            if current_df.empty:
                result[report_name] = current_df
                continue

            comparison_df = comparison_data.get(report_name, pd.DataFrame())

            # Determine the key columns for merging based on report type
            if report_name == "campaigns":
                key_cols = ["campaign_id"]
            elif report_name == "ad_groups":
                key_cols = ["campaign_id", "ad_group_id"]
            elif report_name == "keywords":
                key_cols = ["campaign_name", "ad_group_name", "keyword", "match_type"]
            elif report_name == "geographic":
                key_cols = ["campaign_name", "location_name", "country_code"]
            elif report_name == "search_terms":
                key_cols = ["campaign_name", "ad_group_name", "search_term"]
            else:
                result[report_name] = current_df
                continue

            # Merge with comparison period
            if not comparison_df.empty:
                merged = self._merge_with_comparison(
                    current_df, comparison_df, key_cols
                )
                result[report_name] = merged
            else:
                result[report_name] = current_df

        return result

    def _merge_with_comparison(
        self,
        current_df: pd.DataFrame,
        comparison_df: pd.DataFrame,
        key_cols: List[str]
    ) -> pd.DataFrame:
        """
        Merge current and comparison DataFrames and calculate changes.

        Args:
            current_df: Current period DataFrame
            comparison_df: Comparison period DataFrame
            key_cols: Columns to use as merge keys

        Returns:
            Merged DataFrame with change columns
        """
        # Columns to calculate changes for
        metric_cols = [
            "impressions", "clicks", "cost", "conversions",
            "conversion_value", "ctr", "cpc", "cpa", "roas"
        ]

        # Rename comparison columns
        comparison_renamed = comparison_df.copy()
        for col in comparison_df.columns:
            if col not in key_cols and col in metric_cols:
                comparison_renamed = comparison_renamed.rename(
                    columns={col: f"{col}_prev"}
                )

        # Keep only key columns and metric columns for comparison
        cols_to_keep = key_cols + [c for c in comparison_renamed.columns if c.endswith("_prev")]
        comparison_renamed = comparison_renamed[
            [c for c in cols_to_keep if c in comparison_renamed.columns]
        ]

        # Merge
        merged = current_df.merge(
            comparison_renamed,
            on=key_cols,
            how="left"
        )

        # Calculate percentage changes
        for col in metric_cols:
            prev_col = f"{col}_prev"
            change_col = f"{col}_change"

            if prev_col in merged.columns:
                merged[change_col] = merged.apply(
                    lambda row: calculate_change(
                        row.get(col, 0) or 0,
                        row.get(prev_col, 0) or 0
                    ),
                    axis=1
                )

        return merged


def create_overview_summary(data: Dict[str, pd.DataFrame]) -> pd.DataFrame:
    """
    Create an overview summary from extracted data.

    Args:
        data: Dictionary of DataFrames from extraction

    Returns:
        Summary DataFrame with totals and averages
    """
    campaigns_df = data.get("campaigns", pd.DataFrame())

    if campaigns_df.empty:
        return pd.DataFrame()

    summary_data = []

    # Overall totals
    summary_data.append({
        "metric": "Total Impressions",
        "value": campaigns_df["impressions"].sum(),
        "format": "number"
    })
    summary_data.append({
        "metric": "Total Clicks",
        "value": campaigns_df["clicks"].sum(),
        "format": "number"
    })
    summary_data.append({
        "metric": "Total Cost",
        "value": campaigns_df["cost"].sum(),
        "format": "currency"
    })
    summary_data.append({
        "metric": "Total Conversions",
        "value": campaigns_df["conversions"].sum(),
        "format": "number"
    })
    summary_data.append({
        "metric": "Total Conversion Value",
        "value": campaigns_df["conversion_value"].sum(),
        "format": "currency"
    })

    # Calculated averages
    total_impressions = campaigns_df["impressions"].sum()
    total_clicks = campaigns_df["clicks"].sum()
    total_cost = campaigns_df["cost"].sum()
    total_conversions = campaigns_df["conversions"].sum()
    total_conv_value = campaigns_df["conversion_value"].sum()

    summary_data.append({
        "metric": "Average CTR",
        "value": safe_divide(total_clicks, total_impressions) * 100,
        "format": "percentage"
    })
    summary_data.append({
        "metric": "Average CPC",
        "value": safe_divide(total_cost, total_clicks),
        "format": "currency"
    })
    summary_data.append({
        "metric": "Average CPA",
        "value": safe_divide(total_cost, total_conversions),
        "format": "currency"
    })
    summary_data.append({
        "metric": "Overall ROAS",
        "value": safe_divide(total_conv_value, total_cost),
        "format": "ratio"
    })

    # Campaign counts
    summary_data.append({
        "metric": "Active Campaigns",
        "value": len(campaigns_df[campaigns_df["campaign_status"] == "ENABLED"]),
        "format": "number"
    })
    summary_data.append({
        "metric": "Paused Campaigns",
        "value": len(campaigns_df[campaigns_df["campaign_status"] == "PAUSED"]),
        "format": "number"
    })

    return pd.DataFrame(summary_data)
