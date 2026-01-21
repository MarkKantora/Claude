"""
Google Ads API client wrapper.

Handles authentication and provides a clean interface for making API calls.
"""

import logging
from typing import Any, Dict, List, Optional

from google.ads.googleads.client import GoogleAdsClient as GAClient
from google.ads.googleads.errors import GoogleAdsException
from google.api_core.exceptions import GoogleAPIError

logger = logging.getLogger("google_ads_reporter")


class GoogleAdsClient:
    """
    Wrapper for the Google Ads API client.

    Handles authentication and provides methods for common operations.
    """

    def __init__(self, config: Dict[str, Any]):
        """
        Initialize the Google Ads client.

        Args:
            config: Configuration dictionary containing credentials
        """
        self.config = config
        self.ga_config = config["google_ads"]
        self._client = None
        self._service = None

    def connect(self) -> None:
        """
        Establish connection to Google Ads API.

        Raises:
            GoogleAdsException: If authentication fails
        """
        logger.info("Connecting to Google Ads API...")

        # Build credentials dictionary for the client
        credentials = {
            "developer_token": self.ga_config["developer_token"],
            "client_id": self.ga_config["client_id"],
            "client_secret": self.ga_config["client_secret"],
            "refresh_token": self.ga_config["refresh_token"],
            "use_proto_plus": True,
        }

        # Add login_customer_id if specified (for MCC accounts)
        if self.ga_config.get("login_customer_id"):
            credentials["login_customer_id"] = str(
                self.ga_config["login_customer_id"]
            ).replace("-", "")

        try:
            self._client = GAClient.load_from_dict(credentials)
            logger.info("Successfully connected to Google Ads API")
        except Exception as e:
            logger.error(f"Failed to connect to Google Ads API: {e}")
            raise

    @property
    def client(self) -> GAClient:
        """Get the underlying Google Ads client."""
        if self._client is None:
            self.connect()
        return self._client

    def get_service(self, service_name: str = "GoogleAdsService"):
        """
        Get a Google Ads service.

        Args:
            service_name: Name of the service to get

        Returns:
            The requested service
        """
        return self.client.get_service(service_name)

    def execute_query(
        self,
        customer_id: str,
        query: str,
        page_size: int = 10000
    ) -> List[Any]:
        """
        Execute a GAQL query and return all results.

        Args:
            customer_id: The customer ID to query
            query: The GAQL query string
            page_size: Maximum results per page

        Returns:
            List of row results from the query

        Raises:
            GoogleAdsException: If the query fails
        """
        customer_id = str(customer_id).replace("-", "")
        service = self.get_service("GoogleAdsService")

        results = []
        advanced_config = self.config.get("advanced", {})
        max_retries = advanced_config.get("max_retries", 3)
        retry_delay = advanced_config.get("retry_delay", 5)

        for attempt in range(max_retries):
            try:
                # Use search_stream for better performance with large datasets
                stream = service.search_stream(
                    customer_id=customer_id,
                    query=query
                )

                for batch in stream:
                    for row in batch.results:
                        results.append(row)

                logger.debug(
                    f"Query returned {len(results)} rows for customer {customer_id}"
                )
                return results

            except GoogleAdsException as ex:
                logger.error(f"Google Ads API error (attempt {attempt + 1}/{max_retries}):")
                logger.error(f"  Request ID: {ex.request_id}")
                for error in ex.failure.errors:
                    logger.error(f"  Error: {error.message}")
                    if error.location:
                        for field_path_element in error.location.field_path_elements:
                            logger.error(f"    Field: {field_path_element.field_name}")

                if attempt < max_retries - 1:
                    import time
                    logger.info(f"Retrying in {retry_delay} seconds...")
                    time.sleep(retry_delay)
                else:
                    raise

            except GoogleAPIError as e:
                logger.error(f"Google API error: {e}")
                if attempt < max_retries - 1:
                    import time
                    logger.info(f"Retrying in {retry_delay} seconds...")
                    time.sleep(retry_delay)
                else:
                    raise

        return results

    def get_accessible_accounts(self, manager_id: Optional[str] = None) -> List[Dict[str, str]]:
        """
        Get list of accessible customer accounts.

        Args:
            manager_id: Optional manager account ID to query from

        Returns:
            List of dictionaries with customer_id and descriptive_name
        """
        if manager_id is None:
            manager_id = self.ga_config.get("login_customer_id")

        if not manager_id:
            logger.warning("No manager account ID specified, cannot list accounts")
            return []

        manager_id = str(manager_id).replace("-", "")

        query = """
            SELECT
                customer_client.id,
                customer_client.descriptive_name,
                customer_client.manager,
                customer_client.status
            FROM customer_client
            WHERE customer_client.status = 'ENABLED'
        """

        try:
            results = self.execute_query(manager_id, query)
            accounts = []

            for row in results:
                # Skip manager accounts unless they're also advertiser accounts
                if not row.customer_client.manager:
                    accounts.append({
                        "customer_id": str(row.customer_client.id),
                        "descriptive_name": row.customer_client.descriptive_name
                    })

            logger.info(f"Found {len(accounts)} accessible accounts")
            return accounts

        except GoogleAdsException as e:
            logger.error(f"Failed to get accessible accounts: {e}")
            return []

    def validate_account_access(self, customer_id: str) -> bool:
        """
        Validate that we have access to a specific account.

        Args:
            customer_id: The customer ID to validate

        Returns:
            True if access is valid, False otherwise
        """
        customer_id = str(customer_id).replace("-", "")

        query = """
            SELECT customer.id, customer.descriptive_name
            FROM customer
            LIMIT 1
        """

        try:
            results = self.execute_query(customer_id, query)
            if results:
                logger.info(
                    f"Validated access to account {customer_id}: "
                    f"{results[0].customer.descriptive_name}"
                )
                return True
            return False

        except GoogleAdsException:
            logger.warning(f"Cannot access account {customer_id}")
            return False

    def get_account_info(self, customer_id: str) -> Optional[Dict[str, Any]]:
        """
        Get basic information about an account.

        Args:
            customer_id: The customer ID

        Returns:
            Dictionary with account information or None if not accessible
        """
        customer_id = str(customer_id).replace("-", "")

        query = """
            SELECT
                customer.id,
                customer.descriptive_name,
                customer.currency_code,
                customer.time_zone
            FROM customer
        """

        try:
            results = self.execute_query(customer_id, query)
            if results:
                row = results[0]
                return {
                    "customer_id": str(row.customer.id),
                    "name": row.customer.descriptive_name,
                    "currency": row.customer.currency_code,
                    "timezone": row.customer.time_zone
                }
            return None

        except GoogleAdsException:
            return None
