# ==============================================================================
# BENEFO Backend Container Image
# Python 3.12.10 with Tesseract OCR (eng + hin) & PyMuPDF Support
# ==============================================================================

FROM python:3.12.10-slim AS base

# Prevent Python from writing .pyc files and enable unbuffered output
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DEBIAN_FRONTEND=noninteractive \
    PORT=8000

# Install system dependencies including Tesseract OCR with English and Hindi language packs
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-eng \
    tesseract-ocr-hin \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Create a non-privileged user for security
RUN groupadd -g 10001 benefo && \
    useradd -u 10001 -g benefo -s /bin/bash -m benefo

# Copy dependency specifications and install Python packages
COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy application source code
COPY . /app

# Set correct ownership for non-privileged execution
RUN chown -R benefo:benefo /app

USER benefo

EXPOSE 8000

# Container healthcheck against FastAPI live endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:${PORT}/api/v1/health/live || exit 1

# Start FastAPI application with uvicorn
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
