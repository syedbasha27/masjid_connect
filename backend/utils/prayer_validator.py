"""
Prayer time validation and window detection.
"""
from datetime import datetime, timedelta
from typing import Optional, Dict, Tuple


PRAYER_NAMES = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]


def parse_time_string(time_str: str) -> datetime:
    """
    Parse time string in HH:MM format to datetime object.
    """
    hours, minutes = map(int, time_str.split(":"))
    return datetime.now().replace(hour=hours, minute=minutes, second=0, microsecond=0)


def is_within_window(
    current_time: datetime,
    prayer_time: datetime,
    window_minutes: int = 30
) -> bool:
    """
    Check if current_time falls within prayer window.
    Window = prayer_time ± window_minutes
    """
    start = prayer_time - timedelta(minutes=window_minutes)
    end = prayer_time + timedelta(minutes=window_minutes)
    
    return start <= current_time <= end


def detect_active_salah(
    current_time: datetime,
    prayer_times: Dict[str, str]
) -> Optional[str]:
    """
    Detect which Fard salah is currently active.
    
    prayer_times format:
    {
        "Fajr": "04:30",
        "Dhuhr": "12:15",
        "Asr": "15:45",
        "Maghrib": "18:20",
        "Isha": "19:45"
    }
    
    Returns salah name if active, None otherwise.
    Priority: Fajr → Dhuhr → Asr → Maghrib → Isha
    """
    # Parse all prayer times for today
    prayer_datetimes = {}
    today = current_time.date()
    
    for salah_name, time_str in prayer_times.items():
        if salah_name in PRAYER_NAMES:
            hours, minutes = map(int, time_str.split(":"))
            prayer_dt = datetime.combine(today, datetime.strptime(time_str, "%H:%M").time())
            prayer_datetimes[salah_name] = prayer_dt
    
    # Check each prayer in order of priority (Fajr first)
    for salah_name in PRAYER_NAMES:
        if salah_name in prayer_datetimes:
            prayer_time = prayer_datetimes[salah_name]
            if is_within_window(current_time, prayer_time, window_minutes=30):
                return salah_name
    
    return None


def get_next_prayer_time(
    current_time: datetime,
    prayer_times: Dict[str, str]
) -> Tuple[Optional[str], Optional[str]]:
    """
    Get the next prayer after current time.
    Returns (salah_name, time_string) or (None, None)
    """
    today = current_time.date()
    
    for salah_name in PRAYER_NAMES:
        if salah_name in prayer_times:
            hours, minutes = map(int, prayer_times[salah_name].split(":"))
            prayer_dt = datetime.combine(today, datetime.strptime(prayer_times[salah_name], "%H:%M").time())
            
            if prayer_dt > current_time:
                return salah_name, prayer_times[salah_name]
    
    return None, None
