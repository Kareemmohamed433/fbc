from flask import Blueprint, request, jsonify
from datetime import datetime
from app.config.extensions import db
from app.core.permissions import admin_required
from app.core.exceptions import ValidationError, NotFoundError
from app.models.support_ticket import SupportTicket, TicketMessage
from app.models.notification import Notification
from app.models.audit_log import AuditLog

admin_tickets_bp = Blueprint('admin_tickets', __name__)

@admin_tickets_bp.route('/', methods=['GET'])
@admin_required
def list_tickets(current_user):
    status = request.args.get('status', '').strip()
    category = request.args.get('category', '').strip()
    priority = request.args.get('priority', '').strip()

    query = SupportTicket.query
    if status:
        query = query.filter_by(status=status)
    if category:
        query = query.filter_by(category=category)
    if priority:
        query = query.filter_by(priority=priority)

    tickets = query.order_by(SupportTicket.updated_at.desc()).all()
    return jsonify({
        'tickets': [t.to_dict() for t in tickets]
    })

@admin_tickets_bp.route('/<ticket_id>', methods=['GET'])
@admin_required
def get_ticket(current_user, ticket_id):
    ticket = SupportTicket.query.get(ticket_id)
    if not ticket:
        raise NotFoundError("Support ticket not found")

    return jsonify({
        'ticket': ticket.to_dict(include_messages=True)
    })

@admin_tickets_bp.route('/<ticket_id>/reply', methods=['POST'])
@admin_required
def reply_ticket(current_user, ticket_id):
    ticket = SupportTicket.query.get(ticket_id)
    if not ticket:
        raise NotFoundError("Support ticket not found")

    data = request.get_json() or {}
    message_text = data.get('message', '').strip()
    new_status = data.get('status', 'waiting_client')

    if not message_text:
        raise ValidationError("Reply message text is required")

    reply = TicketMessage(
        ticket_id=ticket.id,
        sender_user_id=current_user.id,
        is_staff=True,
        message=message_text
    )
    db.session.add(reply)

    ticket.status = new_status
    ticket.updated_at = datetime.utcnow()
    db.session.commit()

    # Notify customer in-app
    notif = Notification(
        user_id=ticket.customer_id,
        title=f"رد جديد على تذكرة الدعم ({ticket.ticket_number})",
        message=f"قام فريق F.B.C بالرد على استفسارك: '{ticket.subject}'",
        type='general',
        link_url='/support'
    )
    db.session.add(notif)
    db.session.commit()

    return jsonify({
        'message': "Reply sent successfully",
        'reply': reply.to_dict(),
        'ticketStatus': ticket.status
    })

@admin_tickets_bp.route('/<ticket_id>/status', methods=['PUT'])
@admin_required
def update_ticket_status(current_user, ticket_id):
    ticket = SupportTicket.query.get(ticket_id)
    if not ticket:
        raise NotFoundError("Support ticket not found")

    data = request.get_json() or {}
    if 'status' in data:
        ticket.status = data['status']
    if 'assignedToUserId' in data:
        ticket.assigned_to_user_id = data['assignedToUserId']

    ticket.updated_at = datetime.utcnow()
    db.session.commit()

    return jsonify({
        'message': "Ticket updated successfully",
        'ticket': ticket.to_dict()
    })
