"""Resolve user-supplied paths without following a symlink or junction through '..'."""
from pathlib import Path


def direct_path(value):
    absolute = Path(value).absolute()
    cursor = Path(absolute.anchor)
    for part in absolute.parts[1:]:
        if part == "..":
            if not cursor.is_dir():
                raise ValueError("Missing parent directory")
            cursor = cursor.parent
        else:
            cursor = cursor / part
            if cursor.is_symlink() or cursor.resolve() != cursor:
                raise ValueError("Indirect path component")
    return cursor
