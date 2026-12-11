"""Isolate even module-level application creation before test collection imports."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory

_original_database = os.environ.get("CUBECUE_DB_PATH")
_test_data = TemporaryDirectory(prefix="cubecue-tests-")
os.environ["CUBECUE_DB_PATH"] = str(Path(_test_data.name) / "default.sqlite3")


def pytest_unconfigure(config):
    """Restore the caller's configuration and remove only our owned test directory."""
    try:
        if _original_database is None:
            os.environ.pop("CUBECUE_DB_PATH", None)
        else:
            os.environ["CUBECUE_DB_PATH"] = _original_database
    finally:
        _test_data.cleanup()
