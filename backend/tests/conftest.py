from __future__ import annotations

import os
from pathlib import Path
import shutil
import tempfile


_test_data_dir = Path(tempfile.mkdtemp(prefix="agripulse-pytest-"))
_test_database = _test_data_dir / "test.sqlite3"
os.environ["AGRIPULSE_DB_PATH"] = str(_test_database)


def pytest_sessionfinish(session, exitstatus):
    del session, exitstatus
    shutil.rmtree(_test_data_dir, ignore_errors=True)
