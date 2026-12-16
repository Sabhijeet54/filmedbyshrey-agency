from django.conf import settings
from django.urls import include, path, re_path
from django.views.static import serve

from core.staff_site import staff_site

urlpatterns = [
    path("staff/", staff_site.urls),
    path("api/v1/", include("config.api_urls")),
]

if settings.DEBUG:  # in production nginx serves approved public media directly
    urlpatterns += [re_path(r"^media/public/(?P<path>.*)$", serve, {"document_root": settings.PUBLIC_MEDIA_ROOT})]
