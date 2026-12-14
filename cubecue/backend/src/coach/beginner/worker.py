"""Process boundary for bounded layer-by-layer search."""

import json
import sys

from coach.beginner.planner import build_candidate
from coach.cube import CubeState

if __name__ == "__main__":
    state = CubeState.from_dict(json.load(sys.stdin)["state"])
    print(json.dumps(build_candidate(state)))
