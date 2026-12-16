"""Safe image handling: validate real type/size/dimensions, strip metadata, make derivatives.

Originals stay private. Client-visible copies are re-encoded (dropping EXIF/GPS) and are
only copied to public storage after a staff member approves them.
"""
import io
import uuid

from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

from core.storage import public_storage

Image.MAX_IMAGE_PIXELS = 60_000_000  # decompression-bomb guard
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MIN_SIDE = 500
MAX_SIDE = 12000
LARGE = 1600
THUMB = 640


class MediaError(ValueError):
    pass


def inspect_upload(f, max_mb):
    if f.size > max_mb * 1024 * 1024:
        raise MediaError(f"Each photo must be {max_mb} MB or smaller.")
    try:
        f.seek(0)
        probe = Image.open(f)
        probe.verify()  # structural check
        f.seek(0)
        img = Image.open(f)
        fmt = img.format
        img.load()
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError):
        raise MediaError("That file isn't a valid JPEG, PNG or WebP image.")
    if fmt not in ALLOWED_FORMATS:
        raise MediaError("Please upload a JPEG, PNG or WebP image.")
    img = ImageOps.exif_transpose(img)
    w, h = img.size
    if min(w, h) < MIN_SIDE:
        raise MediaError(f"Photos must be at least {MIN_SIDE}px on the shortest side.")
    if max(w, h) > MAX_SIDE:
        raise MediaError("Photo dimensions are too large.")
    f.seek(0)
    return img, fmt


def _encode(img, longest, quality):
    im = img.copy()
    if im.mode not in ("RGB", "L"):
        bg = Image.new("RGB", im.size, (255, 255, 255))
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            bg.paste(im, mask=im.split()[-1])
            im = bg
        else:
            im = im.convert("RGB")
    im.thumbnail((longest, longest), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=4)  # no exif/icc passed => metadata stripped
    return ContentFile(buf.getvalue()), im.size


def make_derivatives(media, img):
    large, size = _encode(img, LARGE, 82)
    thumb, _ = _encode(img, THUMB, 78)
    media.private_derivative.save(f"{uuid.uuid4().hex}.webp", large, save=False)
    media.private_thumb.save(f"{uuid.uuid4().hex}.webp", thumb, save=False)
    media.width, media.height = size


def publish(media):
    """Copy approved private derivatives to public storage under new random names."""
    unpublish(media)
    with media.private_derivative.open("rb") as fh:
        media.public_image.save(f"{uuid.uuid4().hex}.webp", ContentFile(fh.read()), save=False)
    with media.private_thumb.open("rb") as fh:
        media.public_thumb.save(f"{uuid.uuid4().hex}.webp", ContentFile(fh.read()), save=False)


def unpublish(media):
    for field in (media.public_image, media.public_thumb):
        if field and field.name:
            try:
                public_storage().delete(field.name)
            except Exception:
                pass
            field.name = ""


def delete_all_files(media):
    unpublish(media)
    for field in (media.original, media.private_derivative, media.private_thumb):
        if field and field.name:
            try:
                field.storage.delete(field.name)
            except Exception:
                pass
