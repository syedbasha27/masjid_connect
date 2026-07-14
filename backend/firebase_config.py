"""
Firebase configuration and initialization.
"""
from __future__ import annotations

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

DEMO_MODE = os.getenv("DEMO_MODE", "true").lower() in {"1", "true", "yes", "on"}


class InMemoryDocumentSnapshot:
    def __init__(self, document_id: str, data: dict | None, reference: InMemoryDocumentReference | None = None):
        self.id = document_id
        self._data = data
        self.reference = reference

    @property
    def exists(self) -> bool:
        return self._data is not None

    def to_dict(self):
        return dict(self._data or {})


class InMemoryDocumentReference:
    def __init__(self, collection_name: str, document_id: str, database: InMemoryFirestore):
        self.collection_name = collection_name
        self.document_id = document_id
        self._database = database

    @property
    def id(self) -> str:
        return self.document_id

    def get(self):
        collection = self._database._collections.setdefault(self.collection_name, {})
        return InMemoryDocumentSnapshot(self.document_id, collection.get(self.document_id), self)

    def set(self, data: dict):
        collection = self._database._collections.setdefault(self.collection_name, {})
        collection[self.document_id] = dict(data)

    def update(self, data: dict):
        collection = self._database._collections.setdefault(self.collection_name, {})
        existing = dict(collection.get(self.document_id, {}))
        for key, value in data.items():
            existing[key] = self._resolve_value(existing.get(key), value)
        collection[self.document_id] = existing

    @staticmethod
    def _resolve_value(current_value, new_value):
        value_type_name = type(new_value).__name__
        if "Increment" in value_type_name:
            increment_amount = getattr(new_value, "value", None)
            if increment_amount is None:
                increment_amount = getattr(new_value, "amount", 1)  # Fallback
            return (current_value or 0) + increment_amount
        return new_value


class InMemoryQuery:
    def __init__(self, collection: InMemoryCollectionReference, items: list[tuple[str, dict]]):
        self._collection = collection
        self._items = items
        self._filters: list[tuple[str, str, object]] = []
        self._order_field: str | None = None
        self._order_descending = False
        self._limit: int | None = None

    def where(self, field: str, op: str, value):
        self._filters.append((field, op, value))
        return self

    def order_by(self, field: str, direction: str = "ASCENDING"):
        self._order_field = field
        self._order_descending = direction.upper() == "DESCENDING"
        return self

    def limit(self, count: int):
        self._limit = count
        return self

    def stream(self):
        items = list(self._items)

        for field, op, value in self._filters:
            def matches(data_dict):
                raw_val = data_dict.get(field)
                if isinstance(raw_val, str) and isinstance(value, datetime):
                    try:
                        raw_val = datetime.fromisoformat(raw_val.replace('Z', '+00:00'))
                    except ValueError:
                        pass

                if isinstance(raw_val, datetime) and isinstance(value, datetime):
                    v1 = raw_val.astimezone(timezone.utc).replace(tzinfo=None) if raw_val.tzinfo else raw_val
                    v2 = value.astimezone(timezone.utc).replace(tzinfo=None) if value.tzinfo else value
                else:
                    v1 = raw_val
                    v2 = value

                if v1 is None:
                    return False

                try:
                    if op == "==":
                        return v1 == v2
                    elif op == "<":
                        return v1 < v2
                    elif op == "<=":
                        return v1 <= v2
                    elif op == ">":
                        return v1 > v2
                    elif op == ">=":
                        return v1 >= v2
                except TypeError:
                    return False
                return False

            items = [(doc_id, data) for doc_id, data in items if matches(data)]

        if self._order_field:
            def sort_key(item):
                val = item[1].get(self._order_field)
                if val is None:
                    return "" if self._order_descending else "zzzzzzzz"
                return val
            items.sort(key=sort_key, reverse=self._order_descending)

        if self._limit is not None:
            items = items[: self._limit]

        for document_id, data in items:
            ref = self._collection.document(document_id)
            yield InMemoryDocumentSnapshot(document_id, data, ref)


class InMemoryCollectionReference:
    def __init__(self, collection_name: str, database: InMemoryFirestore):
        self.collection_name = collection_name
        self._database = database

    def document(self, document_id: str):
        return InMemoryDocumentReference(self.collection_name, document_id, self._database)

    def add(self, data: dict):
        document_id = uuid.uuid4().hex
        ref = self.document(document_id)
        ref.set(data)
        return None, ref

    def stream(self):
        collection = self._database._collections.setdefault(self.collection_name, {})
        for document_id, data in collection.items():
            yield InMemoryDocumentSnapshot(document_id, data, self.document(document_id))

    def where(self, field: str, op: str, value):
        collection = self._database._collections.setdefault(self.collection_name, {})
        return InMemoryQuery(self, list(collection.items())).where(field, op, value)

    def order_by(self, field: str, direction: str = "ASCENDING"):
        collection = self._database._collections.setdefault(self.collection_name, {})
        return InMemoryQuery(self, list(collection.items())).order_by(field, direction)

    def limit(self, count: int):
        collection = self._database._collections.setdefault(self.collection_name, {})
        return InMemoryQuery(self, list(collection.items())).limit(count)


class InMemoryFirestore:
    def __init__(self):
        self._collections: dict[str, dict[str, dict]] = {}

    def collection(self, collection_name: str):
        return InMemoryCollectionReference(collection_name, self)


class InMemoryStorageBucket:
    def blob(self, path: str):
        return self

    def upload_from_string(self, *args, **kwargs):
        return None

    def make_public(self):
        return None

    @property
    def public_url(self):
        return ""


class InMemoryAuth:
    def __getattr__(self, name):
        raise RuntimeError("Firebase auth is not available in demo mode")


def _seed_demo_data(database: InMemoryFirestore) -> None:
    now = datetime.now(timezone.utc)
    demo_masjid_id = "MSJ-1001-DEMO"

    database.collection("masjids").document(demo_masjid_id).set({
        "masjidId": demo_masjid_id,
        "name": "Masjid Al-Noor Demo",
        "country": "United States",
        "city": "New York",
        "area": "Manhattan",
        "coordinates": {"lat": 40.758, "lng": -73.9855},
        "qrCodeUrl": "https://example.com/demo-qr.png",
        "qrCodeData": "{\"masjidId\": \"MSJ-1001-DEMO\", \"name\": \"Masjid Al-Noor Demo\", \"city\": \"New York\", \"version\": \"v1\"}",
        "registeredBy": "demo-user-1",
        "memberCount": 18,
        "createdAt": now,
    })

    database.collection("users").document("demo-user-1").set({
        "uid": "demo-user-1",
        "fullName": "Ahmed Demo",
        "email": "demo@masjidconnect.local",
        "masjidId": demo_masjid_id,
        "masjidName": "Masjid Al-Noor Demo",
        "photoUrl": "",
        "lifetimePrayerCount": 127,
        "bestWeekCount": 28,
        "currentStreak": 4,
        "perfectWeeks": 2,
        "badges": ["first_scan", "fajr_champion"],
        "joinedAt": now - timedelta(days=21),
        "fcmToken": None,
    })

    database.collection("prayerTimeCache").document(f"{demo_masjid_id}_{now.strftime('%Y-%m-%d')}").set({
        "masjidId": demo_masjid_id,
        "date": now.strftime("%Y-%m-%d"),
        "fajr": "05:10",
        "dhuhr": "12:30",
        "asr": "15:45",
        "maghrib": "18:15",
        "isha": "19:45",
        "fetchedAt": now,
    })

    database.collection("weeklyCampaigns").document(f"{demo_masjid_id}_2026-W24").set({
        "campaignId": f"{demo_masjid_id}_2026-W24",
        "masjidId": demo_masjid_id,
        "weekCycleId": "2026-W24",
        "startDate": now - timedelta(days=3),
        "endDate": now + timedelta(days=4),
        "isActive": True,
        "rankings": [
            {"userId": "demo-user-2", "fullName": "Omar Example", "count": 16, "rank": 1},
            {"userId": "demo-user-1", "fullName": "Ahmed Demo", "count": 12, "rank": 2},
            {"userId": "demo-user-3", "fullName": "Fatima Sample", "count": 9, "rank": 3},
        ],
        "topThree": [],
        "totalParticipants": 6,
        "finalizedAt": None,
    })

    database.collection("masjidRooms").document("demo-message-1").set({
        "masjidId": demo_masjid_id,
        "senderId": "demo-user-2",
        "senderName": "Omar Example",
        "senderPhoto": "",
        "type": "text",
        "content": "Assalamu alaikum everyone. Welcome to the demo room.",
        "duration": None,
        "isPinned": True,
        "timestamp": now - timedelta(minutes=20),
    })

    database.collection("masjidRooms").document("demo-message-2").set({
        "masjidId": demo_masjid_id,
        "senderId": "demo-user-3",
        "senderName": "Fatima Sample",
        "senderPhoto": "",
        "type": "voice",
        "content": "https://example.com/demo-voice.mp3",
        "duration": 12,
        "isPinned": False,
        "timestamp": now - timedelta(minutes=10),
    })


def init_firebase():
    """
    Initialize Firebase app.
    Only connects to real Firebase if DEMO_MODE is False.
    """
    if DEMO_MODE:
        logger.info("Initializing Firebase in DEMO MODE...")
        return None

    logger.info("Initializing Firebase in PRODUCTION MODE...")
    from firebase_admin import credentials, initialize_app

    project_id = os.getenv("FIREBASE_PROJECT_ID")
    private_key = os.getenv("FIREBASE_PRIVATE_KEY")
    client_email = os.getenv("FIREBASE_CLIENT_EMAIL")
    storage_bucket = os.getenv("FIREBASE_STORAGE_BUCKET")

    if not (project_id and private_key and client_email and storage_bucket):
        raise RuntimeError("Firebase credentials are not configured in environment variables")

    firebase_credentials = {
        "type": "service_account",
        "project_id": project_id,
        "private_key_id": os.getenv("FIREBASE_PRIVATE_KEY_ID", ""),
        "private_key": private_key.replace("\\n", "\n"),
        "client_email": client_email,
        "client_id": os.getenv("FIREBASE_CLIENT_ID", ""),
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token",
        "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
        "client_x509_cert_url": os.getenv("FIREBASE_CLIENT_X509_CERT_URL", ""),
    }

    cred = credentials.Certificate(firebase_credentials)
    return initialize_app(cred, {
        "storageBucket": storage_bucket,
        "databaseURL": f"https://{project_id}.firebaseio.com",
    })


firebase_app = init_firebase()

if DEMO_MODE:
    db = InMemoryFirestore()
    _seed_demo_data(db)
    storage_client = InMemoryStorageBucket()
    auth_client = InMemoryAuth()
else:
    from firebase_admin import auth, firestore, storage

    db = firestore.client()
    storage_client = storage.bucket()
    auth_client = auth

