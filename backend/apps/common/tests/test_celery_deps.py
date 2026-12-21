"""
File:    backend/apps/common/tests/test_celery_deps.py
Purpose: Guard the celery worker against a kombu / redis-py version mismatch.
Owner:   Navanish

kombu checks the redis-py version only when it opens a channel, so a bad pair
passes every other test and only shows up as a worker that exits on startup.
"""

from types import SimpleNamespace

from kombu.transport import redis as kombu_redis


def test_kombu_redis_transport_accepts_installed_redis_py():
    # Raises kombu.exceptions.VersionMismatch if the pinned versions disagree.
    client_cls = kombu_redis.Channel._get_client(SimpleNamespace(global_keyprefix=""))
    assert client_cls is not None
