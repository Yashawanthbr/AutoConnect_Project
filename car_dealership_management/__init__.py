"""Project package setup."""

try:
    import pymysql
except ImportError:  # pragma: no cover - optional dependency
    pymysql = None

if pymysql is not None:
    pymysql.version_info = (2, 2, 1, "final", 0)
    pymysql.install_as_MySQLdb()
