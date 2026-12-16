import uuid

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models

from core.models import TimeStamped


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email, password, **extra):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra.update(is_staff=True, is_superuser=True, role=User.ROLE_SUPERADMIN, email_verified=True)
        return self._create_user(email, password, **extra)


class User(AbstractUser):
    ROLE_MODEL = "model"
    ROLE_CLIENT = "client"
    ROLE_STAFF = "staff"
    ROLE_ADMIN = "admin"
    ROLE_SUPERADMIN = "superadmin"
    ROLES = [
        (ROLE_MODEL, "Model / talent"),
        (ROLE_CLIENT, "Business / brand / client"),
        (ROLE_STAFF, "Customer support / casting manager"),
        (ROLE_ADMIN, "Admin"),
        (ROLE_SUPERADMIN, "Super admin / owner"),
    ]
    PUBLIC_SIGNUP_ROLES = (ROLE_MODEL, ROLE_CLIENT)

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = None
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True, db_index=True)
    role = models.CharField(max_length=12, choices=ROLES, default=ROLE_MODEL, db_index=True)
    email_verified = models.BooleanField(default=False)
    phone_verified = models.BooleanField(default=False)
    consent_at = models.DateTimeField(null=True, blank=True)
    deletion_requested_at = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = UserManager()

    class Meta:
        ordering = ["email"]

    def __str__(self):
        return self.email

    @property
    def is_model(self):
        return self.role == self.ROLE_MODEL

    @property
    def is_client(self):
        return self.role == self.ROLE_CLIENT

    @property
    def organization(self):
        m = getattr(self, "_org_cache", None)
        if m is None:
            mem = self.memberships.select_related("organization").first()
            m = mem.organization if mem else False
            self._org_cache = m
        return m or None


class Organization(TimeStamped):
    TYPES = [
        ("brand", "Brand / company"),
        ("ad_agency", "Advertising agency"),
        ("production", "Production house"),
        ("casting", "Casting team"),
        ("independent", "Independent client"),
    ]
    STATUS = [("active", "Active"), ("suspended", "Suspended")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=160)
    org_type = models.CharField(max_length=20, choices=TYPES, default="brand")
    contact_person = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    city = models.ForeignKey("catalog.Location", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    website = models.URLField(blank=True)
    industry = models.CharField(max_length=120, blank=True)
    gst_number = models.CharField(max_length=20, blank=True)
    status = models.CharField(max_length=12, choices=STATUS, default="active", db_index=True)
    verified = models.BooleanField(default=False, help_text="Company details checked by agency")

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class OrganizationMember(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="members")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="memberships")
    is_owner = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user"], name="one_org_per_user")]

    def __str__(self):
        return f"{self.user} @ {self.organization}"
