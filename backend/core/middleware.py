class NoIndexPrivateMiddleware:
    """Private/API/staff responses must never be indexed by search engines."""

    PREFIXES = ("/api/", "/staff/", "/files/")

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith(self.PREFIXES):
            response["X-Robots-Tag"] = "noindex, nofollow"
            if request.path.startswith("/api/") and request.method == "GET" and "Cache-Control" not in response:
                # Responses vary by viewer; never let shared caches/CDNs store them.
                response["Cache-Control"] = "private, no-store"
        return response
