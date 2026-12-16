from django.http import Http404

from core.audit import audit
from core.files import serve_private
from core.permissions import has_perm


def staff_file(request, kind, pk):
    """Authorized download of private files for staff (contracts, attachments, original photos)."""
    u = request.user
    if kind == "contract":
        from casting.models import ContractVersion

        if not has_perm(u, "contracts_manage"):
            raise Http404
        v = ContractVersion.objects.filter(pk=pk).first()
        if not v:
            raise Http404
        audit(u, "contract:staff_download", v.contract, request=request)
        return serve_private(v.file.storage, v.file.name, inline=False, download_name=f"contract-v{v.version}{v.file.name[v.file.name.rfind('.'):]}")
    if kind == "attachment":
        from core.models import PrivateFile

        f = PrivateFile.objects.filter(pk=pk).first()
        if not f:
            raise Http404
        return serve_private(f.file.storage, f.file.name, download_name=f"attachment{f.file.name[f.file.name.rfind('.'):]}")
    if kind in ("media", "media_original"):
        from talent.models import ProfileMedia

        m = ProfileMedia.objects.filter(pk=pk).first()
        if not m:
            raise Http404
        if kind == "media_original":
            if not has_perm(u, "models_private_read"):
                raise Http404
            audit(u, "media:view_original", m.model, request=request)
            return serve_private(m.original.storage, m.original.name)
        if not has_perm(u, "models_review"):
            raise Http404
        return serve_private(m.private_derivative.storage, m.private_derivative.name)
    raise Http404
