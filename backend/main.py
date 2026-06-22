"""
FastAPI main application.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging

from config import settings
from scheduler import start_scheduler
from routers import masjid, auth, salah, rankings, room, prayer_times
from firebase_config import DEMO_MODE


# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# Create FastAPI app
app = FastAPI(
    title="MasjidConnect API",
    description="Islamic Salah Tracker & Community App",
    version="1.0.0"
)


# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Include routers
app.include_router(masjid.router)
app.include_router(auth.router)
app.include_router(salah.router)
app.include_router(rankings.router)
app.include_router(room.router)
app.include_router(prayer_times.router)


# Health check
@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "MasjidConnect API",
        "version": "1.0.0",
        "status": "online",
        "mode": "demo" if DEMO_MODE else "production"
    }


# Error handlers
@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    """Handle general exceptions."""
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )


# Startup event
@app.on_event("startup")
async def startup_event():
    """Run on app startup."""
    logger.info("MasjidConnect API starting up...")

    if not DEMO_MODE:
        # Start the scheduler only when a real backend is configured
        scheduler = start_scheduler()
        app.scheduler = scheduler
    
    logger.info("App startup complete")


# Shutdown event
@app.on_event("shutdown")
async def shutdown_event():
    """Run on app shutdown."""
    logger.info("MasjidConnect API shutting down...")
    
    if hasattr(app, 'scheduler'):
        app.scheduler.shutdown()
    
    logger.info("App shutdown complete")


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )
