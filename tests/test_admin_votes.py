import pytest

import text_server


@pytest.fixture
def client():
    text_server.mqtt.reset_mock()
    return text_server.app.test_client()


def test_add_song_votes_publishes(client):
    r = client.get("/addSongVotes?id=12&count=50")
    assert r.status_code == 302
    text_server.mqtt.publishAdminSongVotes.assert_called_once_with(12, 50)


def test_add_snowman_votes_allows_id_zero(client):
    client.get("/addSnowmanVotes?id=0&count=1")
    text_server.mqtt.publishAdminSnowmanVotes.assert_called_once_with(0, 1)


def test_count_is_capped(client):
    client.get("/addSongVotes?id=3&count=5000")
    text_server.mqtt.publishAdminSongVotes.assert_called_once_with(3, 100)


@pytest.mark.parametrize("query", [
    "",
    "id=&count=50",
    "id=abc&count=50",
    "id=3&count=0",
    "id=3&count=-5",
    "id=-1&count=5",
])
def test_invalid_args_publish_nothing(client, query):
    r = client.get("/addSongVotes?" + query)
    assert r.status_code == 302
    client.get("/addSnowmanVotes?" + query)
    text_server.mqtt.publishAdminSongVotes.assert_not_called()
    text_server.mqtt.publishAdminSnowmanVotes.assert_not_called()
