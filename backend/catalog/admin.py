from django.contrib import admin

from catalog.models import Language, Location, WorkCategory
from core.staff_site import staff_site


@admin.register(Location, site=staff_site)
class LocationAdmin(admin.ModelAdmin):
    list_display = ("name", "kind", "parent", "is_active", "sort_order")
    list_filter = ("kind", "is_active", "is_union_territory")
    search_fields = ("name", "parent__name")
    autocomplete_fields = ("parent",)
    list_editable = ("is_active", "sort_order")


@admin.register(Language, site=staff_site)
class LanguageAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "is_active", "sort_order")
    list_editable = ("is_active", "sort_order")
    search_fields = ("name",)


@admin.register(WorkCategory, site=staff_site)
class WorkCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active", "sort_order")
    list_editable = ("is_active", "sort_order")
    prepopulated_fields = {"slug": ("name",)}
    search_fields = ("name",)
