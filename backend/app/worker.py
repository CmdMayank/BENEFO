"""
BENEFO Dedicated Ingestion Worker
Production entrypoint for automated government scheme ingestion scheduling.

Production command:
    python -m app.worker
or:
    python backend/app/worker.py
"""

import argparse
import asyncio
import logging
import signal
import sys
from pathlib import Path

# Add app directory to sys.path if running as script
current_dir = Path(__file__).resolve().parent
parent_dir = current_dir.parent
if str(parent_dir) not in sys.path:
    sys.path.insert(0, str(parent_dir))

from app.core.scheduler import IngestionScheduler

logger = logging.getLogger("benefo.worker")


def main():
    parser = argparse.ArgumentParser(description="BENEFO Background Ingestion Worker")
    parser.add_argument("--interval-seconds", type=int, default=None, help="Execution interval in seconds (defaults to INGESTION_INTERVAL_HOURS)")
    parser.add_argument("--max-runs", type=int, default=None, help="Maximum number of runs before exiting (for testing)")
    parser.add_argument("--live-fetch", action="store_true", help="Enable live HTTP fetching of official sources")
    parser.add_argument("--no-discovery", action="store_true", help="Disable dynamic scheme discovery")

    args = parser.parse_args()

    scheduler = IngestionScheduler()

    # Graceful shutdown handler
    def handle_signal(sig, frame):
        logger.info("Received termination signal %s. Shutting down worker...", sig)
        scheduler.stop()

    try:
        signal.signal(signal.SIGINT, handle_signal)
        signal.signal(signal.SIGTERM, handle_signal)
    except (ValueError, AttributeError):
        pass  # Windows may restrict certain signals in subthreads

    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        loop.run_until_complete(
            scheduler.run_scheduler_loop(
                interval_seconds=args.interval_seconds,
                max_runs=args.max_runs,
                live_fetch=args.live_fetch,
                include_discovery=not args.no_discovery
            )
        )
    finally:
        loop.close()


if __name__ == "__main__":
    main()
