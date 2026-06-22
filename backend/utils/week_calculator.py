"""
Week calculator for Friday-to-Friday campaign weeks.
"""
from datetime import datetime, timedelta
from typing import Tuple


def get_week_cycle_id(date: datetime = None) -> str:
    """
    Get the week cycle ID for a given date.
    Format: YYYY-WXX (ISO week format)
    Example: 2025-W03
    """
    if date is None:
        date = datetime.utcnow()
    
    return date.strftime("%G-W%V")


def get_friday_to_friday_range(date: datetime = None) -> Tuple[datetime, datetime]:
    """
    Get the start (Friday 00:00) and end (Thursday 23:59:59) of the campaign week.
    """
    if date is None:
        date = datetime.utcnow()
    
    # Find the most recent Friday (day_of_week = 4, where Monday = 0)
    days_until_friday = (date.weekday() - 4) % 7
    if days_until_friday == 0 and date.hour >= 0:
        # If today is Friday, use this Friday
        friday_start = date.replace(hour=0, minute=0, second=0, microsecond=0)
    else:
        # Go back to the previous Friday
        friday_start = date - timedelta(days=days_until_friday)
        friday_start = friday_start.replace(hour=0, minute=0, second=0, microsecond=0)
    
    # Thursday 23:59:59 of the same week
    thursday_end = friday_start + timedelta(days=6, hours=23, minutes=59, seconds=59)
    
    return friday_start, thursday_end


def is_same_campaign_week(date1: datetime, date2: datetime) -> bool:
    """
    Check if two dates fall within the same Friday-to-Friday campaign week.
    """
    friday1, thursday1 = get_friday_to_friday_range(date1)
    friday2, thursday2 = get_friday_to_friday_range(date2)
    
    return friday1 == friday2


def get_day_key(date: datetime = None) -> str:
    """
    Get a day key for salah logs.
    Format: YYYY-MM-DD
    Example: 2025-01-17
    """
    if date is None:
        date = datetime.utcnow()
    
    return date.strftime("%Y-%m-%d")
