"""
Entry point — run: python -m backend.main
"""
import uvicorn
from .api.server import app


def main():
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")


if __name__ == "__main__":
    main()
