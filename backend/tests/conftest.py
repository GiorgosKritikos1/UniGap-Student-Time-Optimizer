import pytest
from fastapi.testclient import TestClient

from backend.main import app


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as session:
        yield session


@pytest.fixture(scope="session")
def models(client):
    return client.app.state.service
