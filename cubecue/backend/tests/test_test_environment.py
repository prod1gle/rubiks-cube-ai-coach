"""Exercise real pytest collection/import without touching an inherited database."""

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest


@pytest.mark.parametrize("inherited", [False, True])
def test_collection_isolates_default_app_and_restores_caller_environment(tmp_path, inherited):
    suite = tmp_path / "probe"
    suite.mkdir()
    shutil.copyfile(Path(__file__).with_name("conftest.py"), suite / "conftest.py")
    # Keep even a broken-conftest fallback inside owned data, never the checkout.
    copied_source = suite / "coach"
    shutil.copytree(
        Path(__file__).parents[1] / "src" / "coach",
        copied_source,
        ignore=shutil.ignore_patterns("__pycache__", ".data"),
    )
    sentinel = tmp_path / "user.sqlite3"
    # Invalid SQLite bytes make an accidental app import against this path fail.
    sentinel.write_bytes(b"User data must never be opened or migrated by tests.")
    report = tmp_path / "report.json"
    restored = tmp_path / "restored.json"
    (suite / "test_probe.py").write_text(
        """import json
import os
from pathlib import Path
from fastapi.testclient import TestClient
import coach

# Check package resolution before main can initialize any default database.
assert Path(coach.__file__).resolve().is_relative_to(
    Path(os.environ["CUBECUE_TEST_SOURCE"]).resolve()
)
import coach.main as main_module
from coach.main import app, create_app

# coach.main constructs app at collection time, before any test fixture can run.
assert Path(main_module.__file__).resolve().is_relative_to(
    Path(os.environ["CUBECUE_TEST_SOURCE"]).resolve()
)
assert app.state.database.path == Path(os.environ["CUBECUE_DB_PATH"])
assert app.state.database.path != Path(os.environ["CUBECUE_TEST_SENTINEL"])

def test_default_factory_and_explicit_override():
    default_path = app.state.database.path
    default = create_app()
    explicit_path = Path(os.environ["CUBECUE_TEST_REPORT"]).parent / "explicit.sqlite3"
    explicit = create_app(explicit_path)
    assert default.state.database.path == default_path
    assert explicit.state.database.path == explicit_path
    with TestClient(default) as client:
        assert client.get("/api/health").status_code == 200
    assert default_path.is_file() and explicit_path.is_file()
    paths = {"owned": str(default_path.parent), "explicit": str(explicit_path)}
    Path(os.environ["CUBECUE_TEST_REPORT"]).write_text(json.dumps(paths))
"""
    )
    # A separate plugin observes the environment after the real cleanup hook.
    (suite / "cleanup_probe.py").write_text(
        """import json
import os
from pathlib import Path
import pytest

@pytest.hookimpl(trylast=True)
def pytest_unconfigure(config):
    restored = {"database": os.environ.get("CUBECUE_DB_PATH")}
    Path(os.environ["CUBECUE_TEST_RESTORED"]).write_text(json.dumps(restored))
"""
    )
    environment = os.environ | {
        "CUBECUE_TEST_SENTINEL": str(sentinel),
        "CUBECUE_TEST_REPORT": str(report),
        "CUBECUE_TEST_RESTORED": str(restored),
        "CUBECUE_TEST_SOURCE": str(copied_source),
        "PYTHONPATH": str(suite),
    }
    if inherited:
        environment["CUBECUE_DB_PATH"] = str(sentinel)
    else:
        environment.pop("CUBECUE_DB_PATH", None)
    result = subprocess.run(
        [sys.executable, "-m", "pytest", "-q", "-p", "cleanup_probe", str(suite)],
        cwd=tmp_path,
        env=environment,
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    assert result.returncode == 0, result.stdout + result.stderr
    assert sentinel.read_bytes() == b"User data must never be opened or migrated by tests."
    paths = json.loads(report.read_text())
    assert not Path(paths["owned"]).exists()
    assert Path(paths["explicit"]).is_file()  # Cleanup must not remove explicit caller paths.
    assert json.loads(restored.read_text())["database"] == (str(sentinel) if inherited else None)
