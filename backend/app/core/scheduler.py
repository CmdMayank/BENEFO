"""
BENEFO Operational Ingestion Scheduler
Provides automated background scheduling, database-backed concurrency locking,
lease recovery for interrupted runs, graceful shutdown, and failure logging.
Default interval: 12 hours (configurable via INGESTION_INTERVAL_HOURS).
"""

import asyncio
import logging
import signal
import sys
import uuid
from datetime import datetime, timezone
from typing import Optional

from app.core.config import get_settings
from app.core.db import get_db_connection
from app.core.ingestion import run_full_ingestion

logger = logging.getLogger("benefo.scheduler")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")


class IngestionScheduler:
    def __init__(self):
        self.settings = get_settings()
        self._stop_event = asyncio.Event()
        self._is_running = False

    def stop(self):
        """Signals graceful shutdown."""
        logger.info("Scheduler received stop signal, initiating graceful shutdown...")
        self._stop_event.set()

    async def recover_stale_leases(self):
        """Cleans up and recovers any crashed or timed-out ingestion runs."""
        try:
            with get_db_connection(role="benefo_worker") as conn:
                with conn.cursor() as cur:
                    cur.execute("""
                        UPDATE benefo.ingestion_runs
                        SET state = 'failed', stage = 'lease_expired', finished_at = now()
                        WHERE state = 'running' AND lease_until <= now();
                    """)
                    if cur.rowcount > 0:
                        logger.info("Recovered %d stale ingestion leases", cur.rowcount)
                conn.commit()
        except Exception as e:
            logger.warning("Error recovering stale leases: %s", e)

    async def run_single_iteration(self, live_fetch: bool = False, include_discovery: bool = True) -> dict:
        """Executes a single coordinated ingestion run with lease recovery."""
        await self.recover_stale_leases()
        logger.info("Triggering scheduled ingestion cycle (live_fetch=%s, include_discovery=%s)...", live_fetch, include_discovery)
        result = await run_full_ingestion(live_fetch=live_fetch, include_discovery=include_discovery)
        logger.info("Ingestion cycle finished: %s", result.get("status") or result.get("success"))
        return result

    async def run_scheduler_loop(
        self,
        interval_seconds: Optional[int] = None,
        max_runs: Optional[int] = None,
        live_fetch: bool = False,
        include_discovery: bool = True
    ):
        """
        Runs the continuous operational scheduler loop.
        - interval_seconds: If omitted, uses settings.INGESTION_INTERVAL_HOURS * 3600 (12h default).
        - max_runs: Optional bound on iterations (useful for testing short-interval cycles).
        """
        self._is_running = True
        interval = interval_seconds if interval_seconds is not None else (self.settings.INGESTION_INTERVAL_HOURS * 3600)
        logger.info("Starting BENEFO Ingestion Scheduler. Interval: %d seconds (%0.1f hours)", interval, interval / 3600)

        runs_completed = 0
        while not self._stop_event.is_set():
            try:
                res = await self.run_single_iteration(live_fetch=live_fetch, include_discovery=include_discovery)
                runs_completed += 1
            except Exception as e:
                logger.error("Error during scheduled ingestion run: %s", e, exc_info=True)

            if max_runs is not None and runs_completed >= max_runs:
                logger.info("Reached maximum scheduled runs (%d). Exiting loop.", max_runs)
                break

            # Sleep in small increments to respond quickly to stop_event
            elapsed = 0
            while elapsed < interval and not self._stop_event.is_set():
                sleep_chunk = min(1.0, interval - elapsed)
                await asyncio.sleep(sleep_chunk)
                elapsed += sleep_chunk

        self._is_running = False
        logger.info("BENEFO Ingestion Scheduler stopped cleanly. Total runs: %d", runs_completed)
        return runs_completed
