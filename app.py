"""Compatibility entry point; backend implementation lives in ``backend``."""
from backend.app import app, main


if __name__ == "__main__":
    main()
