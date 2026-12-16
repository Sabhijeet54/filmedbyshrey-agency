from django.core.cache import cache
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Language, Location, WorkCategory


class CatalogView(APIView):
    """Master data for forms and filters (cached)."""

    def get(self, request):
        data = cache.get("catalog_v1")
        if data is None:
            states = list(Location.objects.filter(kind="state", is_active=True).order_by("name").values("id", "name", "slug", "is_union_territory"))
            cities = list(Location.objects.filter(kind="city", is_active=True).order_by("sort_order", "name").values("id", "name", "slug", "parent_id"))
            areas = list(Location.objects.filter(kind="area", is_active=True).order_by("name").values("id", "name", "slug", "parent_id"))
            data = {
                "states": states,
                "cities": cities,
                "areas": areas,
                "languages": list(Language.objects.filter(is_active=True).values("id", "name", "code")),
                "categories": list(WorkCategory.objects.filter(is_active=True).values("id", "name", "slug")),
            }
            cache.set("catalog_v1", data, 300)
        return Response(data)
