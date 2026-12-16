import mimetypes
import os

from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse


def serve_private(storage, name, download_name=None, inline=True):
    """Serve a private file after the caller has done the authorization check."""
    if not name:
        raise Http404
    path = storage.path(name)
    if not os.path.exists(path):
        raise Http404
    ctype = mimetypes.guess_type(path)[0] or "application/octet-stream"
    disp = "inline" if inline else "attachment"
    fname = download_name or os.path.basename(path)
    if settings.USE_X_ACCEL:
        rel = os.path.relpath(path, str(settings.PRIVATE_MEDIA_ROOT))
        resp = HttpResponse(content_type=ctype)
        resp["X-Accel-Redirect"] = settings.X_ACCEL_PRIVATE_PREFIX + rel
    else:
        resp = FileResponse(open(path, "rb"), content_type=ctype)
    resp["Content-Disposition"] = f'{disp}; filename="{fname}"'
    resp["Cache-Control"] = "private, no-store"
    resp["X-Robots-Tag"] = "noindex"
    resp["X-Content-Type-Options"] = "nosniff"
    return resp
