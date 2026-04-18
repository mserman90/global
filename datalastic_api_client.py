"""Datalastic API client for vessel and port data."""

import httpx
import time
from typing import Any, Dict, List, Optional, Union
from enum import Enum

from .cache import APICache, get_cache_ttl


class IdentifierType(str, Enum):
    """Types of vessel identifiers."""
    UUID = "uuid"
    MMSI = "mmsi"
    IMO = "imo"


class PortType(str, Enum):
    """Types of ports."""
    PORT = "Port"
    ANCHORAGE = "Anchorage"
    MARINA = "Marina"
    OFFSHORE_TERMINAL = "Offshore Terminal"
    SHELTER = "Shelter"
    DEMOLITION_YARD = "Demolition Yard"
    CANAL = "Canal"
    FISHING_HARBOUR = "Fishing Harbour"


class DatalasticAPIError(Exception):
    """Base exception for Datalastic API errors."""
    pass


class AuthenticationError(DatalasticAPIError):
    """Raised when API key is invalid or missing."""
    pass


class RateLimitError(DatalasticAPIError):
    """Raised when API rate limit is exceeded."""
    pass


class NotFoundError(DatalasticAPIError):
    """Raised when requested resource is not found."""
    pass


class DatalasticClient:
    """Client for interacting with the Datalastic API."""

    BASE_URL = "https://api.datalastic.com/api/v0"

    def __init__(
        self,
        api_key: str,
        timeout: int = 30,
        enable_cache: bool = True
    ):
        """
        Initialize the Datalastic API client.

        Args:
            api_key: Datalastic API key
            timeout: Request timeout in seconds
            enable_cache: Enable response caching (default: True)
        """
        if not api_key:
            raise AuthenticationError("API key is required")

        self.api_key = api_key
        self.timeout = timeout
        self.client = httpx.AsyncClient(timeout=timeout)

        # Caching
        self.cache = APICache() if enable_cache else None

        # Rate limit tracking
        self._request_count = 0
        self._rate_limit_reset_time = time.time() + 3600  # Reset hourly
        self._last_request_time = 0

    async def close(self):
        """Close the HTTP client."""
        await self.client.aclose()

    def get_cache_stats(self) -> Optional[Dict[str, Any]]:
        """
        Get cache statistics.

        Returns:
            Cache stats or None if caching is disabled
        """
        if self.cache:
            return self.cache.get_stats()
        return None

    def clear_cache(self) -> None:
        """Clear all cached entries."""
        if self.cache:
            self.cache.clear()

    def get_rate_limit_info(self) -> Dict[str, Any]:
        """
        Get current rate limit information.

        Returns:
            Dictionary with rate limit stats
        """
        current_time = time.time()
        time_until_reset = max(0, self._rate_limit_reset_time - current_time)

        return {
            "requests_this_hour": self._request_count,
            "time_until_reset_seconds": round(time_until_reset, 1),
            "last_request_time": self._last_request_time,
        }

    def _track_request(self) -> None:
        """Track API request for rate limiting."""
        current_time = time.time()

        # Reset counter if hour has passed
        if current_time >= self._rate_limit_reset_time:
            self._request_count = 0
            self._rate_limit_reset_time = current_time + 3600

        self._request_count += 1
        self._last_request_time = current_time

    async def _make_request(
        self,
        endpoint: str,
        params: Optional[Dict[str, Any]] = None,
        use_cache: bool = True
    ) -> Dict[str, Any]:
        """
        Make a request to the Datalastic API with caching support.

        Args:
            endpoint: API endpoint (e.g., 'vessel', 'port_find')
            params: Query parameters
            use_cache: Whether to use cached responses (default: True)

        Returns:
            API response as dictionary

        Raises:
            AuthenticationError: Invalid API key
            RateLimitError: Rate limit exceeded
            NotFoundError: Resource not found
            DatalasticAPIError: Other API errors
        """
        if params is None:
            params = {}

        # Check cache first (exclude api-key from cache params)
        cache_params = {k: v for k, v in params.items() if k != "api-key"}
        if use_cache and self.cache:
            cached_data = self.cache.get(endpoint, cache_params)
            if cached_data is not None:
                return cached_data

        # Track the request
        self._track_request()

        url = f"{self.BASE_URL}/{endpoint}"

        # Add API key to params
        params["api-key"] = self.api_key

        try:
            response = await self.client.get(url, params=params)

            # Handle different HTTP status codes
            if response.status_code == 401 or response.status_code == 403:
                raise AuthenticationError(
                    "Invalid API key. Please check your Datalastic API key."
                )
            elif response.status_code == 429:
                raise RateLimitError(
                    "API rate limit exceeded. Please wait before making more requests."
                )
            elif response.status_code == 404:
                raise NotFoundError("Requested resource not found")
            elif response.status_code >= 400:
                raise DatalasticAPIError(
                    f"API request failed with status {response.status_code}: {response.text}"
                )

            response.raise_for_status()
            data = response.json()

            # Cache successful response
            if use_cache and self.cache:
                ttl = get_cache_ttl(endpoint)
                self.cache.set(endpoint, cache_params, data, ttl)

            return data

        except httpx.TimeoutException:
            raise DatalasticAPIError(
                f"Request timed out after {self.timeout} seconds"
            )
        except httpx.RequestError as e:
            raise DatalasticAPIError(f"Network error: {str(e)}")

    async def get_vessel_location(
        self,
        identifier_type: IdentifierType,
        identifier_value: str,
        detailed: bool = False
    ) -> Dict[str, Any]:
        """
        Get vessel location and status, augmented with vessel properties.

        Args:
            identifier_type: Type of identifier (uuid, mmsi, imo)
            identifier_value: Identifier value
            detailed: If True, use vessel_pro endpoint for enhanced data

        Returns:
            Vessel location data including position, speed, course, destination,
            and vessel properties like name, type, and MMSI.
        """
        endpoint = "vessel_pro" if detailed else "vessel"
        params = {identifier_type.value: identifier_value}
        
        location_data = await self._make_request(endpoint, params)
        
        # Merge vessel properties if they are missing or if we want to ensure they are available
        data_obj = location_data.get("data", {})
        
        # Handle cases where data might be a list or a single dictionary
        targets = data_obj if isinstance(data_obj, list) else [data_obj] if data_obj else []
        
        for target in targets:
            if isinstance(target, dict):
                # If crucial properties are missing, fetch augmented information
                if not all(k in target for k in ("name", "type", "mmsi")):
                    try:
                        info_data = await self.get_vessel_info(identifier_type, identifier_value)
                        info_obj = info_data.get("data", {})
                        
                        # Info obj could also be a list or a dict
                        info_item = info_obj[0] if isinstance(info_obj, list) and info_obj else info_obj
                        if isinstance(info_item, dict):
                            for key in ("name", "type", "mmsi", "imo", "callsign"):
                                if key in info_item and key not in target:
                                    target[key] = info_item[key]
                    except Exception as e:
                        # Continue even if info lookup fails
                        pass

        # Ensure modified targets reflect in the location_data (lists are mutable, dicts handle correctly)
        if isinstance(data_obj, dict) and data_obj and not isinstance(location_data.get("data"), list):
            location_data["data"] = targets[0]
            
        return location_data

    async def get_vessel_info(
        self,
        identifier_type: IdentifierType,
        identifier_value: str
    ) -> Dict[str, Any]:
        """
        Get detailed vessel specifications.

        Args:
            identifier_type: Type of identifier (uuid, mmsi, imo)
            identifier_value: Identifier value

        Returns:
            Vessel specifications including dimensions, tonnage, year built, etc.
        """
        params = {identifier_type.value: identifier_value}
        return await self._make_request("vessel_info", params)

    async def find_vessels_in_area(
        self,
        latitude: float,
        longitude: float,
        radius_nautical_miles: float
    ) -> Dict[str, Any]:
        """
        Find all vessels within a radius of coordinates.

        Args:
            latitude: Center point latitude
            longitude: Center point longitude
            radius_nautical_miles: Search radius in nautical miles (max 50)

        Returns:
            List of vessels in the specified area
        """
        if radius_nautical_miles > 50:
            raise ValueError("Radius cannot exceed 50 nautical miles")

        params = {
            "lat": latitude,
            "lon": longitude,
            "radius": radius_nautical_miles
        }
        return await self._make_request("vessel_inradius", params)

    async def track_multiple_vessels(
        self,
        vessels: List[Dict[str, str]]
    ) -> Dict[str, Any]:
        """
        Get status of multiple vessels at once (up to 100).

        Args:
            vessels: List of vessel identifiers, each with 'type' and 'value'
                    Example: [{"type": "mmsi", "value": "566093000"}, ...]

        Returns:
            Bulk vessel data
        """
        if len(vessels) > 100:
            raise ValueError("Cannot track more than 100 vessels at once")

        # For vessel_bulk, we need to format the request appropriately
        # The exact format may need adjustment based on API docs
        # This is a placeholder implementation
        params = {}
        for i, vessel in enumerate(vessels):
            params[f"{vessel['type']}_{i}"] = vessel['value']

        return await self._make_request("vessel_bulk", params)

    async def search_ports(
        self,
        name: Optional[str] = None,
        fuzzy: bool = False,
        port_type: Optional[PortType] = None,
        country_iso: Optional[str] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        radius_nautical_miles: Optional[float] = None,
        port_unlocode: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Search for ports by various criteria.

        Args:
            name: Port name to search for
            fuzzy: Enable fuzzy name matching (False=exact, True=similar)
            port_type: Type of port to filter by
            country_iso: Two-letter country code
            latitude: Center point latitude for geographic search
            longitude: Center point longitude for geographic search
            radius_nautical_miles: Search radius in nautical miles
            port_unlocode: UN/LOCODE identifier

        Returns:
            Port information including name, location, timezone, country
        """
        params = {}

        if name:
            params["name"] = name
            params["fuzzy"] = 1 if fuzzy else 0

        if port_type:
            params["port_type"] = port_type.value

        if country_iso:
            if len(country_iso) != 2:
                raise ValueError("country_iso must be a 2-letter code")
            params["country_iso"] = country_iso

        if latitude is not None and longitude is not None:
            params["lat"] = latitude
            params["lon"] = longitude
            if radius_nautical_miles:
                params["radius"] = radius_nautical_miles

        if port_unlocode:
            params["port_unlocode"] = port_unlocode

        return await self._make_request("port_find", params)

    async def get_vessel_history(
        self,
        identifier_type: IdentifierType,
        identifier_value: str,
        days: Optional[int] = None,
        from_date: Optional[str] = None,
        to_date: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Get historical position data for a vessel.

        Args:
            identifier_type: Type of identifier (uuid, mmsi, imo)
            identifier_value: Identifier value
            days: Number of days of history (e.g., days=5 for last 5 days)
            from_date: Start date in YYYY-MM-DD format
            to_date: End date in YYYY-MM-DD format

        Returns:
            Historical vessel positions with timestamps, coordinates, speed, course, etc.

        Note:
            - Use either 'days' OR 'from_date'/'to_date', not both
            - Historical data available since August 10, 2021
        """
        params = {identifier_type.value: identifier_value}

        if days is not None:
            if days < 1:
                raise ValueError("days must be at least 1")
            params["days"] = days
        elif from_date or to_date:
            if from_date:
                params["from"] = from_date
            if to_date:
                params["to"] = to_date
        else:
            raise ValueError(
                "Must specify either 'days' or 'from_date'/'to_date'"
            )

        return await self._make_request("vessel_history", params)
