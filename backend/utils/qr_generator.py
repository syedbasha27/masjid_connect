"""
QR Code generation for masjids.
"""
import json
from io import BytesIO
import qrcode
from qrcode.image.pure import PyPNGImage


def generate_qr_png(masjid_id: str, name: str, city: str) -> BytesIO:
    """
    Generate a QR code PNG for a masjid.
    Returns a BytesIO object containing the PNG data.
    """
    # QR data payload
    qr_data = {
        "masjidId": masjid_id,
        "name": name,
        "city": city,
        "version": "v1"
    }
    
    qr_json = json.dumps(qr_data, separators=(',', ':'))
    
    # Generate QR code
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(qr_json)
    qr.make(fit=True)
    
    # Create image
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to PNG bytes
    png_bytes = BytesIO()
    img.save(png_bytes, format="PNG")
    png_bytes.seek(0)
    
    return png_bytes


def encode_qr_data(masjid_id: str, name: str, city: str) -> str:
    """
    Encode QR data as JSON string.
    """
    qr_data = {
        "masjidId": masjid_id,
        "name": name,
        "city": city,
        "version": "v1"
    }
    return json.dumps(qr_data, separators=(',', ':'))


def decode_qr_data(qr_json: str) -> dict:
    """
    Decode QR JSON data.
    """
    return json.loads(qr_json)
