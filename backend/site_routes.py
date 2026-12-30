"""Public website endpoints: download counter and feedback box."""
import time
from datetime import datetime, timezone

from flask import Blueprint, request

from firebase_config import get_db_ref
from utils.helpers import error_response, success_response

site_bp = Blueprint("site", __name__)

_last_feedback = {}  # ip -> time of last message (resets on restart)


@site_bp.route("/api/site/downloads", methods=["GET", "POST"])
def downloads():
    try:
        ref = get_db_ref("site/download_count")
        if request.method == "POST":
            count = ref.transaction(lambda n: (n or 0) + 1)
        else:
            count = ref.get() or 0
        return success_response({"count": count})
    except Exception as e:
        print(f"Download counter failed: {e}")
        return error_response("Counter unavailable.", 500)


@site_bp.route("/api/site/feedback", methods=["POST"])
def feedback():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error_response("Request body is required.")

    message = str(data.get("message", "")).strip()
    rating = data.get("rating")
    if not 3 <= len(message) <= 1000:
        return error_response("Write between 3 and 1000 characters.")
    if rating not in (None, 1, 2, 3, 4, 5):
        return error_response("Rating must be 1 to 5.")

    ip = request.headers.get("X-Forwarded-For", request.remote_addr or "").split(",")[0]
    if time.time() - _last_feedback.get(ip, 0) < 60:
        return error_response("Please wait a minute before sending again.", 429)

    try:
        get_db_ref("site/feedback").push({
            "message": message,
            "rating": rating,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    except Exception as e:
        print(f"Feedback save failed: {e}")
        return error_response("Could not save your message. Try again.", 500)

    _last_feedback[ip] = time.time()
    return success_response({"saved": True}, 201)
