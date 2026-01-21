"""
Excel report generation module.

Creates formatted Excel reports with multiple tabs, conditional formatting,
and professional styling.
"""

import logging
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd
from openpyxl import Workbook
from openpyxl.formatting.rule import ColorScaleRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.utils.dataframe import dataframe_to_rows

from .utils import ensure_directory, generate_report_filename

logger = logging.getLogger("google_ads_reporter")


class ReportGenerator:
    """
    Generates formatted Excel reports from extracted Google Ads data.
    """

    # Color definitions
    COLORS = {
        "header_bg": "1F4E79",      # Dark blue
        "header_fg": "FFFFFF",      # White
        "excellent_bg": "C6EFCE",   # Light green
        "excellent_fg": "006100",   # Dark green
        "poor_bg": "FFC7CE",        # Light red
        "poor_fg": "9C0006",        # Dark red
        "neutral_bg": "FFEB9C",     # Light yellow
        "neutral_fg": "9C5700",     # Dark yellow
        "border": "B4B4B4",         # Gray
        "alt_row": "F2F2F2",        # Light gray for alternating rows
    }

    # Column width settings by data type
    COLUMN_WIDTHS = {
        "account": 20,
        "campaign_name": 40,
        "ad_group_name": 35,
        "keyword": 35,
        "search_term": 45,
        "location_name": 25,
        "metric": 25,
        "status": 12,
        "match_type": 15,
        "impressions": 14,
        "clicks": 12,
        "cost": 14,
        "conversions": 14,
        "ctr": 10,
        "cpc": 12,
        "cpa": 12,
        "roas": 10,
        "default": 15
    }

    def __init__(self, config: Dict[str, Any]):
        """
        Initialize the report generator.

        Args:
            config: Configuration dictionary
        """
        self.config = config
        self.thresholds = config.get("thresholds", {})
        self.output_dir = config.get("reports", {}).get("output_directory", "./reports")

    def generate_report(
        self,
        data: Dict[str, pd.DataFrame],
        report_type: str,
        date_range: Tuple[str, str],
        comparison_range: Optional[Tuple[str, str]] = None,
        account_name: Optional[str] = None
    ) -> str:
        """
        Generate a complete Excel report.

        Args:
            data: Dictionary mapping sheet names to DataFrames
            report_type: Type of report (weekly, monthly)
            date_range: Current period date range
            comparison_range: Optional comparison period range
            account_name: Optional account name for the report

        Returns:
            Path to the generated report file
        """
        logger.info(f"Generating {report_type} report...")

        # Create output directory
        output_path = ensure_directory(self.output_dir)

        # Generate filename
        filename = generate_report_filename(report_type, account_name, date_range)
        filepath = output_path / filename

        # Create workbook
        wb = Workbook()

        # Remove default sheet
        wb.remove(wb.active)

        # Create Overview sheet first
        if "campaigns" in data and not data["campaigns"].empty:
            self._create_overview_sheet(
                wb, data, date_range, comparison_range, report_type
            )

        # Create data sheets
        sheet_configs = [
            ("Campaigns", "campaigns", self._get_campaign_columns()),
            ("Ad Groups", "ad_groups", self._get_ad_group_columns()),
            ("Keywords", "keywords", self._get_keyword_columns()),
            ("Geographic", "geographic", self._get_geographic_columns()),
            ("Search Terms", "search_terms", self._get_search_terms_columns()),
        ]

        for sheet_name, data_key, columns in sheet_configs:
            if data_key in data and not data[data_key].empty:
                self._create_data_sheet(
                    wb, sheet_name, data[data_key], columns
                )

        # Save workbook
        wb.save(filepath)
        logger.info(f"Report saved to: {filepath}")

        return str(filepath)

    def _create_overview_sheet(
        self,
        wb: Workbook,
        data: Dict[str, pd.DataFrame],
        date_range: Tuple[str, str],
        comparison_range: Optional[Tuple[str, str]],
        report_type: str
    ) -> None:
        """Create the overview summary sheet."""
        ws = wb.create_sheet("Overview")

        # Title
        ws["A1"] = f"Google Ads {report_type.title()} Report"
        ws["A1"].font = Font(size=18, bold=True, color=self.COLORS["header_bg"])

        # Date range info
        ws["A3"] = "Report Period:"
        ws["B3"] = f"{date_range[0]} to {date_range[1]}"
        ws["A3"].font = Font(bold=True)

        if comparison_range:
            ws["A4"] = "Comparison Period:"
            ws["B4"] = f"{comparison_range[0]} to {comparison_range[1]}"
            ws["A4"].font = Font(bold=True)

        ws["A5"] = "Generated:"
        ws["B5"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        ws["A5"].font = Font(bold=True)

        # Summary metrics
        start_row = 8
        campaigns_df = data.get("campaigns", pd.DataFrame())

        if campaigns_df.empty:
            ws[f"A{start_row}"] = "No data available for this period"
            return

        # Calculate totals
        totals = {
            "Total Impressions": campaigns_df["impressions"].sum(),
            "Total Clicks": campaigns_df["clicks"].sum(),
            "Total Cost": campaigns_df["cost"].sum(),
            "Total Conversions": campaigns_df["conversions"].sum(),
            "Total Conversion Value": campaigns_df["conversion_value"].sum(),
        }

        # Calculate averages
        total_impr = totals["Total Impressions"]
        total_clicks = totals["Total Clicks"]
        total_cost = totals["Total Cost"]
        total_conv = totals["Total Conversions"]
        total_value = totals["Total Conversion Value"]

        averages = {
            "Overall CTR": (total_clicks / total_impr * 100) if total_impr > 0 else 0,
            "Average CPC": (total_cost / total_clicks) if total_clicks > 0 else 0,
            "Average CPA": (total_cost / total_conv) if total_conv > 0 else 0,
            "Overall ROAS": (total_value / total_cost) if total_cost > 0 else 0,
        }

        counts = {
            "Active Campaigns": len(campaigns_df[campaigns_df["campaign_status"] == "ENABLED"]),
            "Paused Campaigns": len(campaigns_df[campaigns_df["campaign_status"] == "PAUSED"]),
            "Total Campaigns": len(campaigns_df),
        }

        # Write summary header
        ws[f"A{start_row}"] = "Performance Summary"
        ws[f"A{start_row}"].font = Font(size=14, bold=True)
        start_row += 2

        # Create summary table
        headers = ["Metric", "Value"]
        if comparison_range and "impressions_prev" in campaigns_df.columns:
            headers.append("Previous Period")
            headers.append("Change")

        for col_idx, header in enumerate(headers, 1):
            cell = ws.cell(row=start_row, column=col_idx, value=header)
            self._apply_header_style(cell)

        # Write metrics
        row = start_row + 1
        for metric, value in totals.items():
            ws.cell(row=row, column=1, value=metric)
            cell = ws.cell(row=row, column=2, value=value)
            if "Cost" in metric or "Value" in metric:
                cell.number_format = '"$"#,##0.00'
            else:
                cell.number_format = '#,##0'
            row += 1

        row += 1  # Blank row

        for metric, value in averages.items():
            ws.cell(row=row, column=1, value=metric)
            cell = ws.cell(row=row, column=2, value=value)
            if "CTR" in metric:
                cell.number_format = '0.00"%"'
            elif "CPC" in metric or "CPA" in metric:
                cell.number_format = '"$"#,##0.00'
            else:
                cell.number_format = '0.00'
            row += 1

        row += 1  # Blank row

        for metric, value in counts.items():
            ws.cell(row=row, column=1, value=metric)
            ws.cell(row=row, column=2, value=value)
            row += 1

        # Adjust column widths
        ws.column_dimensions["A"].width = 25
        ws.column_dimensions["B"].width = 20
        if len(headers) > 2:
            ws.column_dimensions["C"].width = 20
            ws.column_dimensions["D"].width = 15

        # Add top campaigns section
        row += 3
        ws[f"A{row}"] = "Top 10 Campaigns by Cost"
        ws[f"A{row}"].font = Font(size=14, bold=True)
        row += 2

        top_campaigns = campaigns_df.nlargest(10, "cost")[
            ["campaign_name", "impressions", "clicks", "cost", "conversions", "roas"]
        ]

        # Write headers
        for col_idx, col_name in enumerate(top_campaigns.columns, 1):
            cell = ws.cell(row=row, column=col_idx, value=col_name.replace("_", " ").title())
            self._apply_header_style(cell)

        # Write data
        for _, campaign_row in top_campaigns.iterrows():
            row += 1
            for col_idx, value in enumerate(campaign_row.values, 1):
                cell = ws.cell(row=row, column=col_idx, value=value)
                if col_idx == 4:  # Cost
                    cell.number_format = '"$"#,##0.00'
                elif col_idx == 6:  # ROAS
                    cell.number_format = '0.00'

    def _create_data_sheet(
        self,
        wb: Workbook,
        sheet_name: str,
        df: pd.DataFrame,
        columns: List[Dict[str, Any]]
    ) -> None:
        """
        Create a data sheet with formatting.

        Args:
            wb: Workbook instance
            sheet_name: Name for the sheet
            df: DataFrame with the data
            columns: Column configuration list
        """
        ws = wb.create_sheet(sheet_name)

        # Filter and order columns that exist in the DataFrame
        column_order = [col["name"] for col in columns if col["name"] in df.columns]

        if not column_order:
            return

        # Subset DataFrame to only include configured columns
        df_subset = df[column_order].copy()

        # Write header row
        for col_idx, col_config in enumerate(columns, 1):
            if col_config["name"] not in df.columns:
                continue
            cell = ws.cell(row=1, column=col_idx, value=col_config["header"])
            self._apply_header_style(cell)

        # Write data rows
        for row_idx, (_, row_data) in enumerate(df_subset.iterrows(), 2):
            for col_idx, col_config in enumerate(columns, 1):
                if col_config["name"] not in df.columns:
                    continue

                value = row_data.get(col_config["name"])
                cell = ws.cell(row=row_idx, column=col_idx, value=value)

                # Apply number format
                self._apply_number_format(cell, col_config.get("format", "text"))

                # Apply alternating row color
                if row_idx % 2 == 0:
                    cell.fill = PatternFill(
                        start_color=self.COLORS["alt_row"],
                        end_color=self.COLORS["alt_row"],
                        fill_type="solid"
                    )

        # Set column widths
        for col_idx, col_config in enumerate(columns, 1):
            if col_config["name"] not in df.columns:
                continue
            col_letter = get_column_letter(col_idx)
            width = col_config.get(
                "width",
                self.COLUMN_WIDTHS.get(col_config["name"], self.COLUMN_WIDTHS["default"])
            )
            ws.column_dimensions[col_letter].width = width

        # Apply conditional formatting for ROAS
        roas_col_idx = None
        for col_idx, col_config in enumerate(columns, 1):
            if col_config["name"] == "roas" and col_config["name"] in df.columns:
                roas_col_idx = col_idx
                break

        if roas_col_idx:
            self._apply_roas_formatting(ws, roas_col_idx, len(df) + 1)

        # Freeze header row
        ws.freeze_panes = "A2"

        # Add auto-filter
        ws.auto_filter.ref = ws.dimensions

    def _apply_header_style(self, cell) -> None:
        """Apply header styling to a cell."""
        cell.font = Font(bold=True, color=self.COLORS["header_fg"])
        cell.fill = PatternFill(
            start_color=self.COLORS["header_bg"],
            end_color=self.COLORS["header_bg"],
            fill_type="solid"
        )
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = Border(
            bottom=Side(style="thin", color=self.COLORS["border"])
        )

    def _apply_number_format(self, cell, format_type: str) -> None:
        """Apply number formatting to a cell."""
        formats = {
            "number": '#,##0',
            "decimal": '#,##0.00',
            "currency": '"$"#,##0.00',
            "percentage": '0.00"%"',
            "ratio": '0.00',
            "text": '@'
        }
        cell.number_format = formats.get(format_type, formats["text"])

    def _apply_roas_formatting(self, ws, col_idx: int, max_row: int) -> None:
        """Apply conditional formatting for ROAS column."""
        col_letter = get_column_letter(col_idx)
        roas_range = f"{col_letter}2:{col_letter}{max_row}"

        roas_thresholds = self.thresholds.get("roas", {"excellent": 4.0, "poor": 2.0})
        excellent = roas_thresholds.get("excellent", 4.0)
        poor = roas_thresholds.get("poor", 2.0)

        # Excellent ROAS (green)
        green_fill = PatternFill(
            start_color=self.COLORS["excellent_bg"],
            end_color=self.COLORS["excellent_bg"],
            fill_type="solid"
        )
        green_font = Font(color=self.COLORS["excellent_fg"])

        ws.conditional_formatting.add(
            roas_range,
            FormulaRule(
                formula=[f'{col_letter}2>={excellent}'],
                fill=green_fill,
                font=green_font
            )
        )

        # Poor ROAS (red)
        red_fill = PatternFill(
            start_color=self.COLORS["poor_bg"],
            end_color=self.COLORS["poor_bg"],
            fill_type="solid"
        )
        red_font = Font(color=self.COLORS["poor_fg"])

        ws.conditional_formatting.add(
            roas_range,
            FormulaRule(
                formula=[f'AND({col_letter}2<{poor},{col_letter}2>0)'],
                fill=red_fill,
                font=red_font
            )
        )

    def _get_campaign_columns(self) -> List[Dict[str, Any]]:
        """Get column configuration for campaigns sheet."""
        return [
            {"name": "account", "header": "Account", "format": "text"},
            {"name": "campaign_name", "header": "Campaign Name", "format": "text"},
            {"name": "campaign_status", "header": "Status", "format": "text"},
            {"name": "campaign_type", "header": "Type", "format": "text"},
            {"name": "impressions", "header": "Impressions", "format": "number"},
            {"name": "clicks", "header": "Clicks", "format": "number"},
            {"name": "ctr", "header": "CTR (%)", "format": "decimal"},
            {"name": "cost", "header": "Cost", "format": "currency"},
            {"name": "cpc", "header": "CPC", "format": "currency"},
            {"name": "conversions", "header": "Conversions", "format": "decimal"},
            {"name": "conversion_value", "header": "Conv. Value", "format": "currency"},
            {"name": "cpa", "header": "CPA", "format": "currency"},
            {"name": "roas", "header": "ROAS", "format": "ratio"},
            {"name": "impressions_prev", "header": "Impr. (Prev)", "format": "number"},
            {"name": "impressions_change", "header": "Impr. Change %", "format": "decimal"},
            {"name": "cost_prev", "header": "Cost (Prev)", "format": "currency"},
            {"name": "cost_change", "header": "Cost Change %", "format": "decimal"},
            {"name": "conversions_prev", "header": "Conv. (Prev)", "format": "decimal"},
            {"name": "conversions_change", "header": "Conv. Change %", "format": "decimal"},
            {"name": "roas_prev", "header": "ROAS (Prev)", "format": "ratio"},
            {"name": "roas_change", "header": "ROAS Change %", "format": "decimal"},
        ]

    def _get_ad_group_columns(self) -> List[Dict[str, Any]]:
        """Get column configuration for ad groups sheet."""
        return [
            {"name": "account", "header": "Account", "format": "text"},
            {"name": "campaign_name", "header": "Campaign", "format": "text"},
            {"name": "ad_group_name", "header": "Ad Group", "format": "text"},
            {"name": "ad_group_status", "header": "Status", "format": "text"},
            {"name": "impressions", "header": "Impressions", "format": "number"},
            {"name": "clicks", "header": "Clicks", "format": "number"},
            {"name": "ctr", "header": "CTR (%)", "format": "decimal"},
            {"name": "cost", "header": "Cost", "format": "currency"},
            {"name": "cpc", "header": "CPC", "format": "currency"},
            {"name": "conversions", "header": "Conversions", "format": "decimal"},
            {"name": "conversion_value", "header": "Conv. Value", "format": "currency"},
            {"name": "cpa", "header": "CPA", "format": "currency"},
            {"name": "roas", "header": "ROAS", "format": "ratio"},
        ]

    def _get_keyword_columns(self) -> List[Dict[str, Any]]:
        """Get column configuration for keywords sheet."""
        return [
            {"name": "account", "header": "Account", "format": "text"},
            {"name": "campaign_name", "header": "Campaign", "format": "text"},
            {"name": "ad_group_name", "header": "Ad Group", "format": "text"},
            {"name": "keyword", "header": "Keyword", "format": "text"},
            {"name": "match_type", "header": "Match Type", "format": "text"},
            {"name": "status", "header": "Status", "format": "text"},
            {"name": "quality_score", "header": "QS", "format": "number"},
            {"name": "impressions", "header": "Impressions", "format": "number"},
            {"name": "clicks", "header": "Clicks", "format": "number"},
            {"name": "ctr", "header": "CTR (%)", "format": "decimal"},
            {"name": "cost", "header": "Cost", "format": "currency"},
            {"name": "cpc", "header": "CPC", "format": "currency"},
            {"name": "conversions", "header": "Conversions", "format": "decimal"},
            {"name": "cpa", "header": "CPA", "format": "currency"},
            {"name": "roas", "header": "ROAS", "format": "ratio"},
            {"name": "search_impr_share", "header": "Search IS", "format": "decimal"},
            {"name": "search_top_impr_share", "header": "Top IS", "format": "decimal"},
        ]

    def _get_geographic_columns(self) -> List[Dict[str, Any]]:
        """Get column configuration for geographic sheet."""
        return [
            {"name": "account", "header": "Account", "format": "text"},
            {"name": "campaign_name", "header": "Campaign", "format": "text"},
            {"name": "location_name", "header": "Location", "format": "text"},
            {"name": "country_code", "header": "Country", "format": "text"},
            {"name": "impressions", "header": "Impressions", "format": "number"},
            {"name": "clicks", "header": "Clicks", "format": "number"},
            {"name": "ctr", "header": "CTR (%)", "format": "decimal"},
            {"name": "cost", "header": "Cost", "format": "currency"},
            {"name": "cpc", "header": "CPC", "format": "currency"},
            {"name": "conversions", "header": "Conversions", "format": "decimal"},
            {"name": "conversion_value", "header": "Conv. Value", "format": "currency"},
            {"name": "cpa", "header": "CPA", "format": "currency"},
            {"name": "roas", "header": "ROAS", "format": "ratio"},
        ]

    def _get_search_terms_columns(self) -> List[Dict[str, Any]]:
        """Get column configuration for search terms sheet."""
        return [
            {"name": "account", "header": "Account", "format": "text"},
            {"name": "campaign_name", "header": "Campaign", "format": "text"},
            {"name": "ad_group_name", "header": "Ad Group", "format": "text"},
            {"name": "search_term", "header": "Search Term", "format": "text"},
            {"name": "matched_keyword", "header": "Matched Keyword", "format": "text"},
            {"name": "match_type", "header": "Match Type", "format": "text"},
            {"name": "status", "header": "Status", "format": "text"},
            {"name": "impressions", "header": "Impressions", "format": "number"},
            {"name": "clicks", "header": "Clicks", "format": "number"},
            {"name": "ctr", "header": "CTR (%)", "format": "decimal"},
            {"name": "cost", "header": "Cost", "format": "currency"},
            {"name": "cpc", "header": "CPC", "format": "currency"},
            {"name": "conversions", "header": "Conversions", "format": "decimal"},
            {"name": "conversion_value", "header": "Conv. Value", "format": "currency"},
            {"name": "cpa", "header": "CPA", "format": "currency"},
            {"name": "roas", "header": "ROAS", "format": "ratio"},
        ]
