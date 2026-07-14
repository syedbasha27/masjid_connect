import os
import sys
from datetime import datetime, timezone, timedelta

# Force demo mode
os.environ["DEMO_MODE"] = "true"

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from firebase_config import db, DEMO_MODE
    from utils.prayer_validator import detect_active_salah, get_next_prayer_time
    from utils.week_calculator import get_week_cycle_id
    
    print(f"DEMO_MODE: {DEMO_MODE}")
    assert DEMO_MODE == True, "DEMO_MODE must be True"
    
    # 1. Test Mock Firestore - basic read/write
    print("Testing Mock Firestore read/write...")
    doc_ref = db.collection("test_col").document("doc1")
    assert doc_ref.id == "doc1", "Document reference id must be doc1"
    
    doc_ref.set({"name": "Test Document", "value": 10})
    snap = doc_ref.get()
    assert snap.exists == True, "Snapshot must exist"
    assert snap.id == "doc1", "Snapshot id must be doc1"
    assert snap.reference == doc_ref, "Snapshot reference must match doc_ref"
    assert snap.to_dict()["name"] == "Test Document", "Snapshot data mismatch"
    
    # 2. Test Increment
    print("Testing Increment operations...")
    from firebase_admin import firestore
    doc_ref.update({"value": firestore.Increment(5)})
    snap = doc_ref.get()
    assert snap.to_dict()["value"] == 15, f"Increment failed: {snap.to_dict()['value']}"
    
    # 3. Test Query and multiple filters
    print("Testing complex query filters (including datetime)...")
    now = datetime.now(timezone.utc)
    db.collection("events").document("e1").set({"time": now, "type": "salah"})
    db.collection("events").document("e2").set({"time": now - timedelta(days=2), "type": "salah"})
    db.collection("events").document("e3").set({"time": now + timedelta(days=2), "type": "other"})
    
    # Query with multiple filters
    results = list(db.collection("events")
                   .where("type", "==", "salah")
                   .where("time", "<=", now)
                   .stream())
    
    assert len(results) == 2, f"Expected 2 events, got {len(results)}"
    
    # 4. Test robust prayer time parsing
    print("Testing robust prayer validation...")
    prayer_times = {
        "Fajr": "05:10 (EST)",
        "Dhuhr": "12:30",
        "Asr": "15:45",
        "Maghrib": "18:15",
        "Isha": "19:45"
    }
    
    # Fajr time: 05:10. Check if scan at 05:20 detects Fajr
    scan_time = datetime.now().replace(hour=5, minute=20, second=0, microsecond=0)
    active_salah = detect_active_salah(scan_time, prayer_times)
    assert active_salah == "Fajr", f"Expected Fajr, got {active_salah}"
    
    # Out of window
    scan_time_out = datetime.now().replace(hour=6, minute=0, second=0, microsecond=0)
    active_salah_out = detect_active_salah(scan_time_out, prayer_times)
    assert active_salah_out is None, f"Expected None, got {active_salah_out}"
    
    print("\n\u2705 ALL DEMO VERIFICATION CHECKS PASSED PERFECTLY!")

except Exception as e:
    import traceback
    traceback.print_exc()
    print("\n\u274c VERIFICATION FAILED!")
    sys.exit(1)
