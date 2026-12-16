from django.db import models
from django.utils.text import slugify


class Location(models.Model):
    STATE = "state"
    CITY = "city"
    AREA = "area"
    TYPES = [(STATE, "State / UT"), (CITY, "City"), (AREA, "Area / locality")]

    kind = models.CharField(max_length=6, choices=TYPES, db_index=True)
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, unique=True)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.PROTECT, related_name="children")
    is_union_territory = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["kind", "sort_order", "name"]
        constraints = [models.UniqueConstraint(fields=["parent", "name"], name="unique_location_name_per_parent")]

    def __str__(self):
        if self.kind == self.STATE:
            return self.name
        return f"{self.name}, {self.parent.name}" if self.parent_id else self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name if self.kind == self.STATE else f"{self.name}-{self.parent.name if self.parent_id else ''}")
            slug, i = base, 2
            while Location.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug, i = f"{base}-{i}", i + 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def state(self):
        node = self
        while node.parent_id and node.kind != self.STATE:
            node = node.parent
        return node if node.kind == self.STATE else None

    @property
    def city(self):
        if self.kind == self.CITY:
            return self
        if self.kind == self.AREA:
            return self.parent
        return None


class Language(models.Model):
    name = models.CharField(max_length=60, unique=True)
    code = models.SlugField(max_length=10, unique=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=100)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name


class WorkCategory(models.Model):
    name = models.CharField(max_length=60, unique=True)
    slug = models.SlugField(max_length=70, unique=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=100)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "work categories"

    def __str__(self):
        return self.name
