"""
File:    backend/apps/leads/tap_urls.py
Purpose: Routes for /api/v1/whatsapp-taps/ (taps on the landing page's
         "Chat on WhatsApp" buttons).
Owner:   Navanish
"""

from __future__ import annotations

from rest_framework.routers import DefaultRouter

from .views import WhatsAppTapViewSet

app_name = "whatsapp_taps"

router = DefaultRouter()
router.register(r"", WhatsAppTapViewSet, basename="whatsapp-tap")

urlpatterns = router.urls
