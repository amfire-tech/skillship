"""
File:    backend/apps/leads/chat_urls.py
Purpose: Route for /api/v1/whatsapp-chats/<source>/ (incoming WhatsApp chats).
Owner:   Navanish
"""

from __future__ import annotations

from django.urls import path

from .chat_webhook import WhatsAppChatWebhookView

app_name = "whatsapp_chats"

urlpatterns = [path("<slug:source>/", WhatsAppChatWebhookView.as_view(), name="incoming")]
