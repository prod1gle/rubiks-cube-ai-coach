"""Run installed local quality checks serially; never install or change dependencies."""

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "cubecue" / "backend"


def main():
    npm = shutil.which("npm")
    node = shutil.which("node")
    python = BACKEND / ".venv" / "bin" / "python"
    ruff = BACKEND / ".venv" / "bin" / "ruff"
    if not npm or not node:
        print("Node 22.17+ (22.x) and npm are required. Follow README setup.", file=sys.stderr)
        return 2
    if (
        not (ROOT / "cubecue" / "node_modules").is_dir()
        or not python.is_file()
        or not ruff.is_file()
    ):
        print(
            "Dependencies are missing. Run the README locked installs: "
            "npm --prefix cubecue ci; "
            ".tools/bin/uv sync --locked --project cubecue/backend --python python3.12.",
            file=sys.stderr,
        )
        return 2
    version = subprocess.check_output([node, "--version"], text=True).strip()
    npm_version = subprocess.check_output([npm, "--version"], text=True).strip()
    parts = tuple(int(part) for part in version.removeprefix("v").split("."))
    backend_version = subprocess.check_output(
        [str(python), "-c", "import sys; print('.'.join(map(str, sys.version_info[:3])))"],
        text=True,
    ).strip()
    if parts[0] != 22 or parts < (22, 17, 0) or not backend_version.startswith("3.12."):
        print(
            f"Unsupported runtime: Node {version}, Python {backend_version}. "
            "Use Node 22.17+ (22.x) and Python 3.12.",
            file=sys.stderr,
        )
        return 2
    print(
        f"Repository: {ROOT}\nNode: {node} {version}\nnpm: {npm} {npm_version}\n"
        f"Backend Python: {python} {backend_version}",
        flush=True,
    )
    commands = [
        [npm, "--prefix", "cubecue", "run", "lint"],
        [npm, "--prefix", "cubecue", "test", "--", "--maxWorkers=1"],
        [npm, "--prefix", "cubecue", "run", "build"],
        [str(ruff), "check", "cubecue/backend"],
        [str(ruff), "check", "--config", "cubecue/backend/pyproject.toml", "scripts/check.py"],
        [str(python), "-m", "pytest", "cubecue/backend/tests"],
    ]
    for command in commands:
        print(f"\nRunning: {subprocess.list2cmdline(command)}", flush=True)
        result = subprocess.run(command, cwd=ROOT, check=False)
        if result.returncode:
            print(
                f"Check failed with exit {result.returncode}; remaining checks were not run.",
                file=sys.stderr,
            )
            return result.returncode if result.returncode > 0 else 1
    print("\nAll configured checks passed. Browser/device/human release gates remain separate.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, subprocess.CalledProcessError, ValueError) as error:
        print(f"Could not run checks: {error}. Follow README setup.", file=sys.stderr)
        raise SystemExit(2) from error
