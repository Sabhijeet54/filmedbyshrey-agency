from django.core.cache import cache
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from catalog.models import Language, Location, WorkCategory


@receiver([post_save, post_delete], sender=Location)
@receiver([post_save, post_delete], sender=Language)
@receiver([post_save, post_delete], sender=WorkCategory)
def bust_catalog(**kwargs):
    cache.delete("catalog_v1")
